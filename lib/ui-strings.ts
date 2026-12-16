// Every word a visitor reads from the site's own code, by key. The page passes
// uiStringsFor(language) to its client tools; a client component never reads
// lib/site-config for its words. This site publishes one language (en), so the
// primary dictionary is the whole product copy of the tool surface.

export type SupportedLanguage = "en";

export type UiStrings = {
  chrome: {
    skipLink: string;
    brand: string;
    nav: string;
    menuOpen: string;
    menuClose: string;
    signIn: string;
    footerTagline: string;
    copyright: string;
    poweredBy: string;
  };
  tool: {
    ariaLabel: string;
    heading: string;
    pasteLabel: string;
    pastePlaceholder: string;
    pasteHint: (max: number) => string;
    fileLabel: string;
    chooseFile: string;
    fileHint: string;
    sampleText: string;
    wordCount: (count: number, max: number) => string;
    notReadyLabel: string;
    readyLabel: string;
    workingHeading: string;
    stage: (stage: string, detail: string) => string;
    clearing: string;
    resultLabel: string;
    overallLabel: string;
    verdict: (kind: "human" | "mixed" | "ai") => string;
    thresholdLine: (threshold: number) => string;
    scaleHuman: string;
    scaleAi: string;
    sentenceHeading: string;
    flaggedOnly: string;
    showAll: string;
    chipAi: string;
    chipHuman: string;
    engineLine: (engine: string, model: string, device: string) => string;
    copyReport: string;
    copied: string;
    checkAnother: string;
    closeResult: string;
    noteNonEnglish: string;
    noteShort: string;
    noFlagged: string;
    error: (code: string, max: number) => string;
    retry: string;
    freeLimit: (max: number) => string;
  };
  pricing: {
    monthly: string;
    annual: string;
    save: string;
    billedAnnually: (amount: number) => string;
    currentPlan: string;
    contactSales: string;
    askAbout: (name: string) => string;
    runFree: string;
    comingSoon: string;
    salesPaused: string;
    limitsAsOf: (date: string) => string;
    checkout: (name: string) => string;
    perMonth: string;
    oneTime: string;
    compareHeading: string;
    included: string;
    faqHeading: string;
    planNames: { free: string; pro: string; studio: string };
    planPrice: {
      free: string;
      proMonth: string;
      proYear: string;
      studioMonth: string;
      studioYear: string;
    };
  };
  contact: {
    formTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submit: string;
    sending: string;
    sent: string;
    failed: string;
    replyNote: string;
    topicsTitle: string;
    topicBody: string;
  };
  legal: {
    updated: (date: string) => string;
    backToChecker: string;
  };
};

const en: UiStrings = {
  chrome: {
    skipLink: "Skip to the checker",
    brand: "AI Checker",
    nav: "Site",
    menuOpen: "Open the menu",
    menuClose: "Close the menu",
    signIn: "Sign in",
    footerTagline:
      "A free AI checker that runs entirely in your browser. Paste a draft, get an overall score and a line-by-line view of the sentences it flags.",
    copyright: "© {year} AI Checker. All rights reserved.",
    poweredBy: "Site made with ShipSite",
  },
  tool: {
    ariaLabel: "AI writing checker",
    heading: "Check a text",
    pasteLabel: "Text to check",
    pastePlaceholder: "Paste an essay, a report, a long email, an entire chapter…",
    pasteHint: (max) => `Plain text, up to ${max.toLocaleString()} characters. Nothing you paste is uploaded.`,
    fileLabel: "Or send a file instead",
    chooseFile: "Choose a file",
    fileHint: ".txt and .md only",
    sampleText: "Try the sample text",
    wordCount: (count, max) => `${count.toLocaleString()} of ${max.toLocaleString()} characters`,
    notReadyLabel: "Paste some text first",
    readyLabel: "Check this text",
    workingHeading: "Checking your text",
    stage: (stage, detail) =>
      stage === "download"
        ? `Getting the detector ${detail ? `— ${detail}` : ""}`
        : stage === "load"
          ? "Warming up the detector in this tab"
          : "Scoring your sentences, one at a time",
    clearing: "Clearing the checker",
    resultLabel: "Result",
    overallLabel: "Overall AI probability",
    verdict: (kind) =>
      kind === "ai"
        ? "Mostly AI-likely"
        : kind === "mixed"
          ? "Uncertain — it lands on the line"
          : "Mostly human-likely",
    thresholdLine: (threshold) =>
      `Flagged at ${threshold}: a sentence at or above that threshold reads as AI-likely, and the overall score is the word-weighted average across your text.`,
    scaleHuman: "Human-likely",
    scaleAi: "AI-likely",
    sentenceHeading: "Sentence by sentence",
    flaggedOnly: "Show flagged only",
    showAll: "Show every sentence",
    chipAi: "AI likely",
    chipHuman: "Human",
    engineLine: (engine, model, device) =>
      `Ran in this browser · ${engine} · ${model} · ${device === "webgpu" ? "WebGPU" : "WASM"}`,
    copyReport: "Copy the report",
    copied: "Copied to the clipboard",
    checkAnother: "Check another text",
    closeResult: "Close the result",
    noteNonEnglish:
      "This detector reads English. Your text is mostly not, so read these scores as a rough guide rather than a verdict.",
    noteShort:
      "Under 20 words there is not enough prose to score, so the checker asks for more text.",
    noFlagged: "No sentence reached the threshold, so nothing is flagged.",
    error: (code, max) => {
      switch (code) {
        case "empty":
          return "Add some text first — there is nothing to check yet.";
        case "too-short":
          return "Add a few more sentences — that is not enough prose to score.";
        case "too-long":
          return `The free checker takes ${max.toLocaleString()} characters at most. Trim the text, or split it into parts.`;
        case "unsupported-type":
          return "Only .txt and .md files are supported";
        case "file-read":
          return "I could not read that file. Save it as plain text and try again.";
        case "load-failed":
          return "The detector could not load in this browser. Check your connection and try again.";
        default:
          return "The check did not finish. Try again, or paste the text directly.";
      }
    },
    retry: "Try again",
    freeLimit: (max) => `The free checker caps a text at ${max.toLocaleString()} characters.`,
  },
  pricing: {
    monthly: "Monthly",
    annual: "Annual",
    save: "Save 17%",
    billedAnnually: (amount) => `Billed annually at $${amount} a year`,
    currentPlan: "Current plan",
    contactSales: "Contact sales",
    askAbout: (name) => `Ask about ${name}`,
    runFree: "Run a free check",
    comingSoon: "Coming soon",
    salesPaused:
      "Purchase opens when the site goes on sale. Until then, run a free check — it runs in your browser with no sign-up.",
    limitsAsOf: (date) => `Limits as of ${date}`,
    checkout: (name) => `Get ${name}`,
    perMonth: "/month",
    oneTime: "one-time",
    compareHeading: "Compare the plans",
    included: "Included",
    faqHeading: "Pricing questions",
    planNames: { free: "Free", pro: "Pro", studio: "Studio" },
    planPrice: {
      free: "$0",
      proMonth: "$9.99",
      proYear: "$8.25",
      studioMonth: "$19.99",
      studioYear: "$16.58",
    },
  },
  contact: {
    formTitle: "Send us a message",
    nameLabel: "Your name",
    namePlaceholder: "How we should sign the reply",
    emailLabel: "Email for the reply",
    emailPlaceholder: "you@example.com",
    messageLabel: "Your message",
    messagePlaceholder:
      "Tell us what you pasted, what the checker answered, and what you expected instead.",
    submit: "Send the message",
    sending: "Sending…",
    sent: "Your message is stored. We reply to the email you gave, usually within one working day.",
    failed: "It did not go through. Check your connection and send it again.",
    replyNote:
      "Every message lands in a monitored inbox. Tell us what you pasted and what the checker answered, and we reply to the email you give.",
    topicsTitle: "What to send with it",
    topicBody:
      "A broken check is easiest to fix with the words involved: paste the passage, say which browser you used, and note whether the result looked wrong or the tool simply would not run.",
  },
  legal: {
    updated: (date) => `Last updated ${date}`,
    backToChecker: "Run the checker",
  },
};

export function uiStringsFor(language: SupportedLanguage = "en"): UiStrings {
  void language;
  return en;
}

/** A short, realistic English passage: long enough to score (270 words) and
 * deliberately mixed in register, so the sample run shows both chips. */
export const SAMPLE_TEXT = [
  "I asked the printer on the third floor whether she knew why the feed tray was jamming again, and she said it had been doing that since somebody taped a label over the sensor. Nobody could say who, and the labels are identical, which is the whole problem. She held one up to the window and the glass behind it went grey.",
  "",
  "In conclusion, modern workflows have become increasingly prevalent across various teams, offering significant benefits that warrant further exploration and thoughtful consideration. Stakeholders are encouraged to leverage actionable insights while maintaining alignment with strategic objectives, thereby fostering sustainable growth and measurable outcomes in an ever-evolving landscape.",
  "",
  "We ordered the spare part on a Tuesday and it arrived the following Thursday, wrapped in the wrong kind of foam. I called the depot three times before a man who did not use a name answered, and by then I had stopped expecting much. The machine has not jammed since, which feels less like a fix and more like a truce.",
  "",
  "To maximise operational efficiency, it is recommended that all members of the team conduct a comprehensive review of existing processes and implement best practices on a continuous basis. This approach not only enhances productivity but also ensures long-term value creation for every stakeholder involved.",
].join("\n");