// The home page: the AI checker itself, first on the screen, with the copy the
// plan approved set below it. Every word the tool writes comes from
// lib/ui-strings by key; the section copy comes from the content prop.

"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { ToolFrame } from "@/components/Layout";
import { CopySections } from "@/lib/copy-sections";
import {
  ACCEPT_ATTRIBUTE,
  AiCheckError,
  FREE_MAX_CHARS,
  isSupportedFile,
  runAiCheck,
  type AiCheckResult,
  type ProgressStage,
} from "@/lib/ai-check-engine";
import { SAMPLE_TEXT, uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type State = "idle" | "working" | "result" | "error";
type Progress = { stage: ProgressStage; percent: number | null; detail: string };

function AiCheckTool({ strings, title, lede }: { strings: UiStrings; title: ReactNode; lede: ReactNode }) {
  const t = strings.tool;
  const [text, setText] = useState("");
  const [state, setState] = useState<State>("idle");
  const [code, setCode] = useState("empty");
  const [progress, setProgress] = useState<Progress>({ stage: "load", percent: null, detail: "" });
  const [result, setResult] = useState<AiCheckResult | null>(null);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const ready = text.trim().length > 0 && state !== "working";

  const focusInput = () => {
    areaRef.current?.focus();
    areaRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const run = useCallback(async () => {
    if (!text.trim()) {
      focusInput();
      return;
    }
    setState("working");
    setCopied(false);
    setProgress({ stage: "load", percent: null, detail: "" });
    try {
      const done = await runAiCheck(text, (p) =>
        setProgress({ stage: p.stage, percent: p.percent, detail: p.detail }),
      );
      setResult(done);
      setState("result");
      requestAnimationFrame(() => {
        document.querySelector("[data-tool-output]")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    } catch (err) {
      setResult(null);
      setCode(err instanceof AiCheckError ? err.code : "run-failed");
      setState("error");
    }
  }, [text]);

  const clear = () => {
    setText("");
    setResult(null);
    setState("idle");
    setCopied(false);
    setFlaggedOnly(false);
    focusInput();
  };

  const onFile = (file: File) => {
    if (!isSupportedFile(file.name, file.type)) {
      setResult(null);
      setCode("unsupported-type");
      setState("error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setText(String(reader.result ?? ""));
      setResult(null);
      setState("idle");
    };
    reader.onerror = () => {
      setResult(null);
      setCode("file-read");
      setState("error");
    };
    reader.readAsText(file);
  };

  const onUnsupported = () => {
    setResult(null);
    setCode("unsupported-type");
    setState("error");
  };

  const report = () => {
    if (!result) return "";
    const lines = [
      `${t.overallLabel}: ${result.overall} out of 100`,
      `${t.verdict(result.verdictKind)}`,
      t.thresholdLine(result.threshold),
      "",
      `${t.sentenceHeading}:`,
      ...result.sentences.map(
        (s) => `${s.score}/100 ${s.isAi ? t.chipAi : t.chipHuman} — ${s.text}`,
      ),
      "",
      t.engineLine(result.engine, result.model, result.device),
    ];
    return lines.join("\n");
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (permissions); the report stays on screen.
    }
  };

  const sentences = result
    ? flaggedOnly
      ? result.sentences.filter((s) => s.isAi)
      : result.sentences
    : [];

  return (
    <section
      className="site-container checker-hero"
      data-capability="ai-check"
      data-operation="ai-check"
      data-state={state}
      data-error={state === "error" ? code : undefined}
    >
      <h1 className="checker-h1">{title}</h1>
      <ToolFrame
        id="checker-tool"
      label={t.ariaLabel}
      state={state}
      error={state === "error" ? code : undefined}
      className="checker-panel"
    >
      <div className="checker-head">
        <p className="checker-kicker">{t.heading}</p>
        <p className="checker-count" aria-live="polite">
          {t.wordCount(chars, FREE_MAX_CHARS)}
        </p>
      </div>

      <div className="checker-field">
        <label className="ss-field-label" htmlFor="checker-text">
          {t.pasteLabel}
        </label>
        <textarea
          id="checker-text"
          ref={areaRef}
          className="paste-area checker-textarea"
          data-tool-input="text"
          placeholder={t.pastePlaceholder}
          value={text}
          rows={6}
          onChange={(e) => setText(e.target.value)}
          aria-describedby="checker-hint"
        />
        <p className="tool-hint" id="checker-hint">
          {t.pasteHint(FREE_MAX_CHARS)} {t.fileHint}
        </p>
        <label className="upload-btn checker-file" htmlFor="checker-file">
          {t.chooseFile}
        </label>
        <input
          id="checker-file"
          className="checker-file-input"
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          data-tool-input="file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
      </div>

      <div className="checker-actions">
        <button
          type="button"
          className="ss-primary checker-start"
          aria-disabled={!ready}
          data-tool-action="run"
          onClick={run}
        >
          {state === "working" ? t.workingHeading : ready ? t.readyLabel : t.notReadyLabel}
        </button>
        <button type="button" className="link-quiet" onClick={() => setText(SAMPLE_TEXT)}>
          {t.sampleText}
        </button>
        {text && <button type="button" className="link-quiet" onClick={clear}>{t.clearing}</button>}
      </div>

      {state === "working" && (
        <div
          className="checker-working"
          role="progressbar"
          aria-label={t.workingHeading}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent ?? 0}
        >
          <div className="progress-bar">
            <span style={{ width: `${Math.max(6, progress.percent ?? 6)}%` }} />
          </div>
          <p className="tool-hint checker-stage">
            {t.stage(progress.stage, "")}
            {progress.percent !== null &&
              ` ${progress.percent}% of ${Math.max(1, result?.sentences.length ?? 1)} sentences`}
          </p>
        </div>
      )}

      {state === "error" && (
        <div className="checker-error" role="alert" data-tool-error="true">
          <p>{t.error(code, FREE_MAX_CHARS)}</p>
          <button type="button" className="ss-secondary" onClick={run}>
            {t.retry}
          </button>
        </div>
      )}

      {state === "result" && result && (
        <section className="checker-result" data-tool-output aria-live="polite" aria-label={t.resultLabel}>
          <div className="checker-score">
            <span className="score-label">{t.overallLabel}</span>
            <span className="score-num">{result.overall}</span>
            <span className="score-of">/ 100</span>
            <p className="verdict">{t.verdict(result.verdictKind)}</p>
            <div className="checker-scale" aria-hidden="true">
              <div className="checker-scale-track">
                <span style={{ width: `${result.overall}%` }} />
                <i style={{ left: `${result.threshold}%` }} />
              </div>
              <div className="checker-scale-labels">
                <span>{t.scaleHuman}</span>
                <span>{t.scaleAi}</span>
              </div>
            </div>
            <p className="threshold-note">{t.thresholdLine(result.threshold)}</p>
            {result.languageNote === "non-english" && (
              <p className="checker-note">{t.noteNonEnglish}</p>
            )}
            <p className="engine-line">
              {t.engineLine(result.engine, result.model, result.device)}
            </p>
          </div>

          <div className="checker-sentences">
            <div className="checker-sent-head">
              <h3>{t.sentenceHeading}</h3>
              <button
                type="button"
                className="link-quiet"
                onClick={() => setFlaggedOnly((v) => !v)}
              >
                {flaggedOnly ? t.showAll : t.flaggedOnly}
              </button>
            </div>
            {sentences.length === 0 && (
              <p className="tool-hint">{t.noFlagged}</p>
            )}
            <ul className="checker-sent-list">
              {sentences.map((s, i) => (
                <li key={i} className={`sentence${s.isAi ? " flag" : ""}`}>
                  <span className="s-chip">{s.score}{s.isAi ? ` · ${t.chipAi}` : ` · ${t.chipHuman}`}</span>
                  <span className="sentence-text">{s.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="checker-result-actions">
            <button type="button" className="ss-secondary" onClick={copyReport}>
              {copied ? t.copied : t.copyReport}
            </button>
            <button type="button" className="ss-secondary" onClick={clear}>
              {t.checkAnother}
            </button>
          </div>
        </section>
      )}
      </ToolFrame>
      <p className="checker-lede">{lede}</p>
    </section>
  );
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const sections = content.sections ?? [];

  return (
    <div className="site-page">
      <SiteHeader config={config} />

      <main id="main" className="site-main">
        <AiCheckTool strings={strings} title={content.h1} lede={renderCopy(content.heroText)} />

        <div className="checker-copy">
          <CopySections sections={sections} faq={content.faq} />
        </div>

        <div className="ss-section ss-wide">
          <div className="ss-body site-closing">
            <h2>{strings.tool.heading}</h2>
            <p>{strings.tool.freeLimit(FREE_MAX_CHARS)}</p>
            <div className="site-closing-actions">
              <a href="#checker-tool" className="ss-primary">
                {strings.tool.readyLabel}
              </a>
              <a href="/pricing/" className="ss-secondary">
                {content.ctas[1]?.label ?? "Compare plans"}
              </a>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter config={config} />
    </div>
  );
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
