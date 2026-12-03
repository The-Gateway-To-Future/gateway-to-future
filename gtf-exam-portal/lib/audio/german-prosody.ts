/**
 * Gateway To Future (GTF) — Anti-Robot German Prosody & Natural Audio Engine
 *
 * Shared client + server helpers for human-sounding German speech synthesis and
 * Hören playback pacing across CEFR A1–C1:
 *  1. Level-calibrated natural speaking rates (`A1: 0.88`, `A2: 0.92`, `B1: 0.97`, `B2: 1.0`, `C1: 1.04`).
 *  2. Google Cloud TTS Neural2 SSML generator (`<speak>` + micro-pauses at sentence/clause/speaker breaks).
 *  3. Browser `SpeechSynthesis` natural German voice ranker + sentence-boundary chained playback
 *     with breath pauses so multi-sentence German never runs together robotically.
 */

export type ProsodyCefrLevel = "a1" | "a2" | "b1" | "b2" | "c1";

export interface LevelProsodyProfile {
  level: ProsodyCefrLevel;
  speakingRate: number;
  sentenceBreakMs: number;
  clauseBreakMs: number;
  paceLabel: string;
}

export const GERMAN_PROSODY_PROFILES: Record<ProsodyCefrLevel, LevelProsodyProfile> = {
  a1: {
    level: "a1",
    speakingRate: 0.88,
    sentenceBreakMs: 360,
    clauseBreakMs: 170,
    paceLabel: "A1 Klar & Ruhig (0.88×)",
  },
  a2: {
    level: "a2",
    speakingRate: 0.92,
    sentenceBreakMs: 320,
    clauseBreakMs: 150,
    paceLabel: "A2 Deutlich (0.92×)",
  },
  b1: {
    level: "b1",
    speakingRate: 0.97,
    sentenceBreakMs: 260,
    clauseBreakMs: 130,
    paceLabel: "B1 Natürlich (0.97×)",
  },
  b2: {
    level: "b2",
    speakingRate: 1.0,
    sentenceBreakMs: 230,
    clauseBreakMs: 115,
    paceLabel: "B2 Fließend (1.00×)",
  },
  c1: {
    level: "c1",
    speakingRate: 1.04,
    sentenceBreakMs: 200,
    clauseBreakMs: 100,
    paceLabel: "C1 Muttersprachlich (1.04×)",
  },
};

export function resolveProsodyLevel(rawLevel?: string | null): ProsodyCefrLevel {
  const clean = (rawLevel || "").trim().toLowerCase();
  if (clean.startsWith("a1")) return "a1";
  if (clean.startsWith("a2")) return "a2";
  if (clean.startsWith("c1") || clean.includes("oberstufe") || clean.includes("hochschule")) {
    return "c1";
  }
  if (
    clean.startsWith("b2") ||
    clean.includes("pflege") ||
    clean.includes("medizin") ||
    clean.includes("_kurs") ||
    clean.includes("studienkolleg")
  ) {
    return "b2";
  }
  return "b1";
}

export function getNaturalProsodyProfile(rawLevel?: string | null): LevelProsodyProfile {
  return GERMAN_PROSODY_PROFILES[resolveProsodyLevel(rawLevel)];
}

export function getNaturalSpeakingRateForLevel(rawLevel?: string | null): number {
  return getNaturalProsodyProfile(rawLevel).speakingRate;
}

/**
 * Conservative speaking rates for Google Cloud `de-DE-Journey-*` voices.
 * Journey voices accept ONLY plain-text input (no SSML `<speak>` / `<break>` / `<prosody>`),
 * so pacing is carried by punctuation plus these safe CEFR rates.
 */
export function getJourneySafeSpeakingRate(rawLevel?: string | null): number {
  const lvl = resolveProsodyLevel(rawLevel);
  if (lvl === "a1" || lvl === "a2") return 0.92;
  if (lvl === "c1") return 1.04;
  return 1.0;
}

/**
 * Plain-text pacing for SSML-incapable voices (Journey) and other plain engines:
 * strips any markup and expresses pauses through natural German punctuation
 * ("…" at hard breaks, "," / "—" at clause breaks) instead of `<break>` tags.
 */
export function textToNaturalGermanPlainText(rawText: string): string {
  return normalizeGermanForSpeech(
    (rawText || "")
      .replace(/<[^>]{0,200}>/g, " ")
      .replace(/\s*;\s*/g, ", ")
      .replace(/\s+[-–]\s+/g, " — ")
      .replace(/(\r?\n){2,}/g, " … ")
      .replace(/\r?\n/g, ", "),
  );
}

/** True when the given Google Cloud TTS voice accepts SSML input. Journey/Chirp voices do not. */
export function voiceSupportsSsml(voiceName: string): boolean {
  return !/journey|chirp|casual|polyglot/i.test(voiceName || "");
}

/**
 * Cleans awkward orthographic tokens (fill-in-the-blank underscores, slashes, paragraph symbols)
 * before sending text to speech engines so TTS never reads "Unterstrich Unterstrich" aloud.
 */
export function normalizeGermanForSpeech(rawText: string): string {
  return (rawText || "")
    .replace(/_{2,}/g, " … ")
    .replace(/§\s*(\d+[a-z]?)/gi, "Paragraph $1")
    .replace(/\bz\.\s*B\./gi, "zum Beispiel")
    .replace(/\bd\.\s*h\./gi, "das heißt")
    .replace(/\bu\.\s*a\./gi, "unter anderem")
    .replace(/\bbzw\./gi, "beziehungsweise")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeXmlForSsml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Converts plain German text into natural SSML (`<speak>...</speak>`) for SSML-capable
 * Google Cloud Neural2/Wavenet voices with level-calibrated breath pauses.
 * NEVER send this to `de-DE-Journey-*` voices (they reject SSML with HTTP 400) — use
 * `textToNaturalGermanPlainText()` for those.
 *
 * Pause markers are inserted as private-use placeholders BEFORE XML escaping, so entity
 * semicolons (`&amp;`) can never be mistaken for clause boundaries.
 */
export function textToNaturalGermanSsml(
  rawText: string,
  rawLevel?: string | null,
): string {
  const profile = getNaturalProsodyProfile(rawLevel);
  const SENT = "\uE000";
  const CLAUSE = "\uE001";
  const normalized = normalizeGermanForSpeech((rawText || "").replace(/[\uE000\uE001]/g, ""));

  const marked = normalized
    .replace(/\s*[—–]\s*/g, ` ${CLAUSE} `)
    .replace(/([;:])\s+/g, `$1 ${CLAUSE} `)
    .replace(/\s*…\s*/g, ` ${SENT} `)
    .replace(/([.!?]+)(\s+)(?=[A-ZÄÖÜ„"'0-9])/g, `$1${SENT}$2`);

  const escaped = escapeXmlForSsml(marked)
    .split(SENT)
    .join(`<break time="${profile.sentenceBreakMs}ms"/>`)
    .split(CLAUSE)
    .join(`<break time="${profile.clauseBreakMs}ms"/>`)
    .replace(/\s{2,}/g, " ")
    .trim();

  return `<speak>${escaped}</speak>`;
}

/**
 * Strips pure dictionary/grammar annotations in parentheses on flashcard headwords
 * (e.g. `die Anmeldung (-en)` -> `die Anmeldung`, `weil (+ Verb am Ende)` -> `weil`)
 * while keeping real spoken German parentheticals like `das Gleis (Gleis vier)`.
 */
export function cleanFlashcardTermForSpeech(rawText: string): string {
  return normalizeGermanForSpeech(
    (rawText || "")
      .replace(/\(\s*(?:[-+¨]|Pl\.|Sg\.|m\.|f\.|n\.|ugs\.|formell|informell)[^)]*\)/gi, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * Splits multi-sentence German text into natural breath-group chunks for Web Speech API
 * fallback so sentences have organic micro-pauses instead of flat robotic run-on pacing.
 * Lookbehind-free so older iOS/iPadOS Safari (< 16.4) never fails to parse the JS bundle.
 */
export function splitGermanIntoSpeechChunks(rawText: string): string[] {
  const cleaned = normalizeGermanForSpeech(rawText);
  if (!cleaned) return [];

  const parts = cleaned
    .replace(/([.!?…]+)\s+(?=[A-ZÄÖÜ0-9„"'(])/g, "$1\n")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  return parts.length > 0 ? parts : [cleaned];
}

/**
 * Selects the most natural neural/enhanced German (`de-DE`) voice available in the browser.
 */
export function pickBestGermanBrowserVoice(
  voices: readonly SpeechSynthesisVoice[],
  preferredGender?: "female" | "male",
): SpeechSynthesisVoice | null {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const normLang = (l: string) => (l || "").replace("_", "-").toLowerCase();
  const deVoices = voices.filter((v) => normLang(v.lang).startsWith("de"));
  if (deVoices.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = (v.name || "").toLowerCase();
    const lang = normLang(v.lang);
    let score = 0;

    if (lang === "de-de") score += 40;
    else if (lang.startsWith("de-")) score += 25;

    // Prioritize neural / natural / enhanced voices over legacy robotic voices
    if (name.includes("natural") || name.includes("neural")) score += 50;
    if (name.includes("online")) score += 25;
    if (name.includes("google deutsch")) score += 35;
    if (
      name.includes("seraphina") ||
      name.includes("katja") ||
      name.includes("conrad") ||
      name.includes("amala") ||
      name.includes("florian") ||
      name.includes("petra") ||
      name.includes("anna") ||
      name.includes("helena") ||
      name.includes("markus") ||
      name.includes("martin")
    ) {
      score += 30;
    }
    if (name.includes("premium") || name.includes("enhanced")) score += 25;
    if (name.includes("compact") || name.includes("espeak")) score -= 30;

    if (preferredGender === "male") {
      if (
        name.includes("conrad") ||
        name.includes("florian") ||
        name.includes("killian") ||
        name.includes("markus") ||
        name.includes("martin") ||
        name.includes("stefan")
      ) {
        score += 18;
      }
    } else if (preferredGender === "female") {
      if (
        name.includes("katja") ||
        name.includes("seraphina") ||
        name.includes("amala") ||
        name.includes("anna") ||
        name.includes("helena") ||
        name.includes("petra")
      ) {
        score += 18;
      }
    }

    return score;
  };

  return [...deVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || deVoices[0];
}

export interface BrowserSpeechHandle {
  cancel: () => void;
}

/**
 * Prevents Safari/Chrome garbage collection from collecting active utterances mid-speech
 * (which otherwise suppresses `onend` and cuts off sentences prematurely).
 */
const activeBrowserUtterances = new Set<SpeechSynthesisUtterance>();
let browserSpeechPrimed = false;

export function isIosOrIpadSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/i.test(ua)) return true;
  // iPadOS 13+ desktop-class Safari reports MacIntel with multi-touch points
  return navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1;
}

/**
 * Call synchronously inside a user tap handler on iOS/iPadOS to resume WebKit's speech engine
 * without cancelling active speech.
 */
export function primeBrowserSpeechOnGesture(): void {
  if (
    browserSpeechPrimed ||
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance === "undefined"
  ) {
    return;
  }
  browserSpeechPrimed = true;
  try {
    const synth = window.speechSynthesis;
    synth.getVoices();
    synth.resume();
    if (!synth.speaking && !synth.pending) {
      const primer = new SpeechSynthesisUtterance(" ");
      primer.lang = "de-DE";
      primer.volume = 0;
      primer.rate = 2;
      activeBrowserUtterances.add(primer);
      primer.onend = () => activeBrowserUtterances.delete(primer);
      primer.onerror = () => activeBrowserUtterances.delete(primer);
      synth.speak(primer);
    }
  } catch {
    // ignore
  }
}

/**
 * Speaks German text via browser `SpeechSynthesis` with CEFR-level pacing, best neural
 * `de-DE` voice selection, and iOS/iPadOS Safari safe queuing (never calls `cancel()` + `speak()`
 * in the same tick when idle, and avoids async `setTimeout` chunk drops on iOS WebKit).
 */
export function speakNaturalGermanBrowser(params: {
  text: string;
  level?: string | null;
  preferredGender?: "female" | "male";
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason?: string) => void;
}): BrowserSpeechHandle | null {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance === "undefined"
  ) {
    return null;
  }

  const iosDevice = isIosOrIpadSafari();
  const cleanedFull = normalizeGermanForSpeech(params.text);
  if (!cleanedFull) return null;

  // On iOS/iPadOS WebKit, speak as a single utterance so sentence #2 is never blocked
  // by Safari's user-gesture check inside a `setTimeout` callback.
  const chunks = iosDevice ? [cleanedFull] : splitGermanIntoSpeechChunks(params.text);
  if (chunks.length === 0) return null;

  const synth = window.speechSynthesis;
  const profile = getNaturalProsodyProfile(params.level);
  let cancelled = false;
  let gapTimer: ReturnType<typeof setTimeout> | null = null;
  let startFallbackTimer: ReturnType<typeof setTimeout> | null = null;
  let cancelFlushTimer: ReturnType<typeof setTimeout> | null = null;
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (gapTimer) {
      clearTimeout(gapTimer);
      gapTimer = null;
    }
    if (startFallbackTimer) {
      clearTimeout(startFallbackTimer);
      startFallbackTimer = null;
    }
    if (cancelFlushTimer) {
      clearTimeout(cancelFlushTimer);
      cancelFlushTimer = null;
    }
    if (watchdogTimer) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
  };

  let hadActiveQueue = false;
  try {
    hadActiveQueue = Boolean(synth.speaking || synth.pending);
    if (hadActiveQueue) {
      synth.cancel();
    }
    synth.resume();
  } catch {
    // ignore
  }

  const bestVoice = (() => {
    try {
      return pickBestGermanBrowserVoice(synth.getVoices(), params.preferredGender);
    } catch {
      return null;
    }
  })();

  let startedOnce = false;
  const notifyStart = () => {
    if (!startedOnce && !cancelled) {
      startedOnce = true;
      params.onStart?.();
    }
  };

  const speakChunkAt = (idx: number) => {
    if (cancelled) return;
    if (idx >= chunks.length) {
      clearTimers();
      params.onEnd?.();
      return;
    }

    const chunkText = chunks[idx];
    const utterance = new SpeechSynthesisUtterance(chunkText);
    activeBrowserUtterances.add(utterance);
    utterance.lang = bestVoice?.lang || "de-DE";
    utterance.rate = profile.speakingRate;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    if (bestVoice) {
      utterance.voice = bestVoice;
    }

    const estimatedMs = Math.max(5000, chunkText.length * 115);
    if (watchdogTimer) clearTimeout(watchdogTimer);
    watchdogTimer = setTimeout(() => {
      activeBrowserUtterances.delete(utterance);
      if (cancelled) return;
      try {
        synth.cancel();
      } catch {
        // ignore
      }
      if (idx + 1 < chunks.length) {
        speakChunkAt(idx + 1);
      } else {
        params.onEnd?.();
      }
    }, estimatedMs);

    utterance.onstart = () => {
      notifyStart();
    };

    utterance.onend = () => {
      activeBrowserUtterances.delete(utterance);
      if (cancelled) return;
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (idx + 1 < chunks.length) {
        gapTimer = setTimeout(() => {
          speakChunkAt(idx + 1);
        }, profile.sentenceBreakMs);
      } else {
        clearTimers();
        params.onEnd?.();
      }
    };

    utterance.onerror = (ev) => {
      activeBrowserUtterances.delete(utterance);
      clearTimers();
      if (cancelled) return;
      if (ev.error !== "interrupted" && ev.error !== "canceled") {
        params.onError?.("Audio playback error on this device.");
      } else {
        params.onEnd?.();
      }
    };

    try {
      synth.resume();
      synth.speak(utterance);
      // Ensure visible playing indicator even on mobile WebKit builds that delay `onstart`
      if (idx === 0) {
        startFallbackTimer = setTimeout(notifyStart, 100);
      }
    } catch {
      activeBrowserUtterances.delete(utterance);
      clearTimers();
      params.onError?.("Browser speech synthesis failed.");
    }
  };

  // On iOS WebKit, calling synth.cancel() + synth.speak() in the same tick cancels the new utterance.
  if (iosDevice && hadActiveQueue) {
    cancelFlushTimer = setTimeout(() => speakChunkAt(0), 50);
  } else {
    speakChunkAt(0);
  }

  return {
    cancel: () => {
      cancelled = true;
      clearTimers();
      activeBrowserUtterances.clear();
      try {
        synth.cancel();
      } catch {
        // ignore
      }
    },
  };
}
