// The AI Checker's detector: Transformers.js + ONNX Runtime, running entirely
// in the visitor's browser. WebGPU when the browser offers it, the WASM engine
// otherwise. The pasted text never leaves the page.
//
// Model: onnx-community/answerdotai-ModernBERT-base-ai-detector-ONNX, the
// quantised 8-bit graph (model_quantized.onnx, about 150 MB). It downloads on
// the visitor's first check and the browser keeps it in its HTTP cache, so a
// second check the same day costs nothing. Nothing here is fetched from the
// site's own host: a 150 MB model would not fit in the source tree, so it is
// fetched at run time from Hugging Face's CDN (the Worker answers the
// huggingface.co hosts with a measurement referrer so the CDN serves it).

export const DETECTOR_MODEL =
  "onnx-community/answerdotai-ModernBERT-base-ai-detector-ONNX";

/** A score at or above this leans AI-written; below it leans human. */
export const THRESHOLD = 50;

/** How far on either side of the threshold the verdict stays "mixed". */
const UNCERTAIN_BAND = 10;

/** Free tier: a single check, up to this many characters of prose. */
export const FREE_MAX_CHARS = 20000;

/** A check needs at least this much prose (characters) to mean anything. */
export const MIN_CHARS = 20;

/** Only plain-text kinds the tool can read. Anything else is refused by name. */
export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".markdown"] as const;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type ProgressStage = "download" | "load" | "score";

export interface AiCheckProgress {
  stage: ProgressStage;
  /** 0-100, or null while the work has no measurable size. */
  percent: number | null;
  /** What is happening now, in plain words. */
  detail: string;
}

export interface SentenceScore {
  text: string;
  /** 0-100, the probability the detector puts on AI writing for this sentence. */
  score: number;
  isAi: boolean;
}

export interface AiCheckResult {
  /** 0-100, word-weighted over every scored sentence. */
  overall: number;
  verdictKind: "human" | "mixed" | "ai";
  threshold: number;
  sentences: SentenceScore[];
  words: number;
  device: "webgpu" | "wasm";
  engine: string;
  model: string;
  elapsedMs: number;
  languageNote: "non-english" | "short" | null;
}

export type AiCheckErrorCode =
  | "empty"
  | "too-short"
  | "too-long"
  | "unsupported-type"
  | "file-too-large"
  | "model-load-failed"
  | "run-failed";

/** Every failure the tool can explain to a visitor, with the code the UI keys on. */
export class AiCheckError extends Error {
  code: AiCheckErrorCode;

  constructor(code: AiCheckErrorCode, message: string) {
    super(message);
    this.name = "AiCheckError";
    this.code = code;
  }
}

// --------------------------------------------------------------------------
// Input handling

/** The file kinds a .txt/.md upload arrives as. */
export const ACCEPT_ATTRIBUTE = ".txt,.md,.markdown,text/plain";

/** Whether one chosen file is a kind this tool can read. */
export function isSupportedFile(name: string, type: string): boolean {
  const lower = name.toLowerCase();
  if (SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) return true;
  return type === "text/plain";
}

/** The file's own name, trimmed to one line for the file chip. */
export function fileChipLabel(name: string, bytes: number): string {
  const size = bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${name} · ${size}`;
}

// --------------------------------------------------------------------------
// Text shaping

/** Split prose into sentences, keeping the original text of each. */
export function splitSentences(text: string): string[] {
  const clean = text.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n");
  // Sentence ends, then a break, then the start of the next sentence.
  const parts = clean.split(/(?<=[.!?…])\s+(?=[A-Za-z0-9"'“‘(\[])/);
  return parts
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter((part) => part.length > 0);
}

export function countWords(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

/** Whether the text is mostly Latin letters — the language the model knows. */
export function isMostlyEnglish(text: string): boolean {
  const letters = text.match(/[^\s]/g) ?? [];
  if (letters.length === 0) return true;
  const latin = letters.filter((ch) => /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(ch)).length;
  return latin / letters.length >= 0.6;
}

// --------------------------------------------------------------------------
// The model

type Scored = { label: string; score: number };

/** The narrow slice of transformers.js this tool uses, so the import stays lazy. */
interface DetectorLike {
  (input: string, options?: { truncate?: boolean }): Promise<Scored[]>;
}

interface TransformerLib {
  pipeline: (
    task: string,
    model: string,
    options?: Record<string, unknown>,
  ) => Promise<DetectorLike>;
  env: { allowLocalModels?: boolean; useBrowserCache?: boolean };
}

let libraryPromise: Promise<TransformerLib> | null = null;
let detectorPromise: Promise<DetectorLike> | null = null;
/** Which output class means "written by AI", once the model has said so. */
let aiIndex: number | null = null;

/** transformers.js ships its WASM engine from a CDN pinned to its own version. */
function loadLibrary(): Promise<TransformerLib> {
  if (!libraryPromise) {
    libraryPromise = import("@huggingface/transformers").then((mod) => {
      const lib = mod as unknown as TransformerLib;
      lib.env.allowLocalModels = false;
      lib.env.useBrowserCache = true;
      return lib;
    });
  }
  return libraryPromise;
}

function reportProgress(onProgress?: (p: AiCheckProgress) => void, p?: Partial<AiCheckProgress>) {
  onProgress?.({ stage: "load", percent: null, detail: "", ...p } as AiCheckProgress);
}

/** Two short texts the detector can always tell apart, used once to learn which
 * of its two output classes is the AI one. The ported model config carries no
 * label names, so its classes come back as LABEL_0 and LABEL_1. */
const CALIBRATION = {
  ai: "In conclusion, artificial intelligence tools have become increasingly prevalent across various industries, offering significant benefits that warrant further exploration and thoughtful consideration.",
  human: "Honest to god, the lift was out of order so I took the stairs and arrived ten minutes late. She looked at me like I had done something wrong.",
};

async function resolveAiIndex(detector: DetectorLike): Promise<number> {
  const [ai, human] = await Promise.all([
    detector(CALIBRATION.ai, { truncate: true }),
    detector(CALIBRATION.human, { truncate: true }),
  ]);
  const labels = new Set([...ai.map((s) => s.label), ...human.map((s) => s.label)]);
  const index = (label: string) => [...labels].indexOf(label);
  const aiTop = [...ai].sort((a, b) => b.score - a.score)[0]?.label;
  const humanTop = [...human].sort((a, b) => b.score - a.score)[0]?.label;
  if (aiTop && aiTop !== humanTop) return index(aiTop);
  if (aiTop) return index(aiTop);
  return 0;
}

/** Load the detector once per page, WebGPU first and WASM behind it. */
export function loadDetector(
  onProgress?: (p: AiCheckProgress) => void,
): Promise<DetectorLike> {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const lib = await loadLibrary();
      const onProgressCb = (p: { status?: string; file?: string; progress?: number; loaded?: number; total?: number }) => {
        if (p.status !== "progress") return;
        const file = p.file ?? "";
        reportProgress(onProgress, {
          stage: file.includes("model") ? "download" : "load",
          percent: p.total ? Math.round(((p.loaded ?? 0) / p.total) * 100) : null,
          detail: file || "Loading",
        });
      };
      const options = (device: "webgpu" | "wasm"): Record<string, unknown> => ({
        device,
        dtype: "q8",
        progress_callback: onProgressCb,
        ...(device === "wasm" ? {} : {}),
      });

      const hasWebGPU =
        typeof navigator !== "undefined" && "gpu" in navigator;

      try {
        return await (hasWebGPU
          ? lib.pipeline("text-classification", DETECTOR_MODEL, options("webgpu"))
          : lib.pipeline("text-classification", DETECTOR_MODEL, options("wasm")));
      } catch {
        // WebGPU present but the quantised graph did not run: fall back to WASM.
        return await lib.pipeline("text-classification", DETECTOR_MODEL, options("wasm"));
      }
    })();
    detectorPromise.catch(() => {
      detectorPromise = null; // let a later press retry the load
    });
  }
  return detectorPromise;
}

function verdictFor(overall: number): "human" | "mixed" | "ai" {
  if (Math.abs(overall - THRESHOLD) <= UNCERTAIN_BAND) return "mixed";
  return overall >= THRESHOLD ? "ai" : "human";
}

/** Run one check. Throws AiCheckError with a code the UI maps to a message. */
export async function runAiCheck(
  text: string,
  onProgress?: (p: AiCheckProgress) => void,
): Promise<AiCheckResult> {
  const started = Date.now();
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (trimmed.length === 0) throw new AiCheckError("empty", "empty");

  const chars = trimmed.length;
  if (chars < MIN_CHARS) throw new AiCheckError("too-short", "too-short");
  if (chars > FREE_MAX_CHARS) throw new AiCheckError("too-long", "too-long");

  const words = countWords(trimmed);
  const english = isMostlyEnglish(trimmed);
  const sentences = splitSentences(trimmed);
  const scored = sentences;

  const detector = await loadDetector(onProgress);

  if (aiIndex === null) {
    aiIndex = await resolveAiIndex(detector);
  }

  reportProgress(onProgress, { stage: "score", percent: 0, detail: "" });

  const perSentence: SentenceScore[] = [];
  for (let i = 0; i < scored.length; i += 1) {
    let labels: Scored[];
    try {
      labels = await detector(scored[i], { truncate: true });
    } catch {
      if (perSentence.length === 0) throw new AiCheckError("run-failed", "run-failed");
      break;
    }
    const byLabel = new Map(labels.map((s) => [s.label, s.score]));
    const labelsList = [...byLabel.keys()];
    const idx = Math.max(0, Math.min(aiIndex, labelsList.length - 1));
    const aiScore = byLabel.get(labelsList[idx]) ?? 0;
    perSentence.push({
      text: scored[i],
      score: Math.round(Math.max(0, Math.min(1, aiScore)) * 100),
      isAi: aiScore >= THRESHOLD / 100,
    });
    reportProgress(onProgress, {
      stage: "score",
      percent: Math.round(((i + 1) / scored.length) * 100),
      detail: "",
    });
  }

  if (perSentence.length === 0) throw new AiCheckError("run-failed", "run-failed");

  // Word-weighted: a long paragraph counts more than a fragment.
  let totalWeight = 0;
  let weighted = 0;
  for (const s of perSentence) {
    const w = Math.max(1, countWords(s.text));
    totalWeight += w;
    weighted += s.score * w;
  }
  const overall = Math.round(weighted / totalWeight);

  const device =
    typeof navigator !== "undefined" && "gpu" in navigator ? "webgpu" : "wasm";

  return {
    overall,
    verdictKind: verdictFor(overall),
    threshold: THRESHOLD,
    sentences: perSentence,
    words,
    device,
    engine: "Transformers.js + ONNX Runtime",
    model: DETECTOR_MODEL,
    elapsedMs: Date.now() - started,
    languageNote: english ? null : "non-english",
  };
}