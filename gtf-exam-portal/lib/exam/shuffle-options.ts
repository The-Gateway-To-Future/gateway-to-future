/**
 * Gateway To Future (GTF) — Deterministic Zero-Bias MCQ Option Shuffler
 *
 * Eliminates "A, A, A" authoring bias across Lesen, Sprachbausteine (select-mode),
 * Hören, Digital Workbooks, Grammar Labs, Mistake-DNA Drills, Flashcard Quizzes,
 * Diagnostic Spot-Checks, and Studienkolleg MCQs while keeping server-side and
 * client-side grading + explanations 100% synchronized.
 *
 * Key Guarantees:
 *  1. 100% Deterministic for a given `(scopeSeed, questionId)` sequence — identical
 *     output on `/api/drive/fetch-test` and `/api/exam/score` (zero client/server drift).
 *  2. Even A/B/C(/D) Distribution — uses per-cardinality shuffled round-robin bags.
 *  3. Hard Anti-Streak Guard — strictly prevents 3+ consecutive identical answer letters.
 *  4. Preserves 2-option binary questions (`Richtig` / `Falsch`, `Ja` / `Nein`) in natural order,
 *     and never mutates shared `wordbank` Sprachbausteine pools.
 */

import type {
  ExamTest,
  FlashcardDeckItem,
  Option,
  Question,
  SprachbausteinGap,
  Workbook,
  WorkbookQuestion,
} from "@/lib/types";

const LOWER_SLOTS = ["a", "b", "c", "d", "e", "f"] as const;
const UPPER_SLOTS = ["A", "B", "C", "D", "E", "F"] as const;

export function hashShuffleSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffleArray<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function normalizeRawOption(raw: Option | string, fallbackIdx: number): Option {
  if (typeof raw === "string") {
    return {
      id: LOWER_SLOTS[fallbackIdx] || String.fromCharCode(97 + fallbackIdx),
      text: raw,
    };
  }
  return {
    id: String(raw.id || LOWER_SLOTS[fallbackIdx] || String.fromCharCode(97 + fallbackIdx)),
    text: String(raw.text ?? ""),
  };
}

function stripBakedChoicePrefixIfUniform(options: Option[]): Option[] {
  const prefixRe = /^[A-Fa-f][).]\s+/;
  if (options.length >= 3 && options.every((o) => prefixRe.test(o.text.trim()))) {
    return options.map((o) => ({
      ...o,
      text: o.text.trim().replace(prefixRe, ""),
    }));
  }
  return options;
}

/**
 * Stateful per-sequence dealer that guarantees uniform A/B/C/D answer distribution
 * and zero 3+ consecutive identical correct letters across an exercise sequence.
 */
export class BalancedSlotDealer {
  private readonly masterRng: () => number;
  private readonly bags = new Map<number, number[]>();
  private prev1: string | null = null;
  private prev2: string | null = null;

  constructor(scopeSeed: string) {
    this.masterRng = createSeededRng(hashShuffleSeed(`gtf-dealer::${scopeSeed}`));
  }

  recordFixedAnswerLetter(letter: string | null | undefined): void {
    const norm = (letter || "").trim().toLowerCase();
    if (!norm) return;
    this.prev2 = this.prev1;
    this.prev1 = norm;
  }

  nextTargetIndex(optionCount: number): number {
    if (optionCount < 2) return 0;

    let bag = this.bags.get(optionCount);
    if (!bag || bag.length === 0) {
      const fresh = Array.from({ length: optionCount }, (_, idx) => idx);
      bag = seededShuffleArray(fresh, this.masterRng);
      this.bags.set(optionCount, bag);
    }

    const forbiddenLetter =
      this.prev1 !== null && this.prev1 === this.prev2 ? this.prev1 : null;

    let chosenBagPos = 0;
    if (forbiddenLetter !== null) {
      const safePos = bag.findIndex(
        (slotIdx) => (LOWER_SLOTS[slotIdx] || String(slotIdx)) !== forbiddenLetter,
      );
      if (safePos !== -1) {
        chosenBagPos = safePos;
      } else {
        // Bag only had the forbidden slot left -> consume it and step +1 mod optionCount
        const popped = bag.splice(0, 1)[0] ?? 0;
        const forcedIdx = (popped + 1) % optionCount;
        const forcedLetter = LOWER_SLOTS[forcedIdx] || String(forcedIdx);
        this.prev2 = this.prev1;
        this.prev1 = forcedLetter;
        return forcedIdx;
      }
    }

    const [targetIdx] = bag.splice(chosenBagPos, 1);
    const chosenLetter = LOWER_SLOTS[targetIdx] || String(targetIdx);
    this.prev2 = this.prev1;
    this.prev1 = chosenLetter;
    return targetIdx;
  }
}

function permuteCoreOptions(params: {
  itemId: string;
  scopeSeed: string;
  rawOptions: readonly (Option | string)[];
  rawAnswer: string;
  dealer: BalancedSlotDealer;
}): {
  options: Option[];
  newAnswerId: string;
  didShuffle: boolean;
  letterMap: Record<string, string>;
} {
  const { itemId, scopeSeed, rawOptions, rawAnswer, dealer } = params;
  const normalized = stripBakedChoicePrefixIfUniform(
    rawOptions.map((o, idx) => normalizeRawOption(o, idx)),
  );

  // Leave 2-option Richtig/Falsch or malformed items in natural order
  if (normalized.length < 3 || normalized.length > LOWER_SLOTS.length) {
    dealer.recordFixedAnswerLetter(rawAnswer);
    return { options: normalized, newAnswerId: rawAnswer, didShuffle: false, letterMap: {} };
  }

  const trimmedAns = (rawAnswer || "").trim();
  if (!trimmedAns) {
    return { options: normalized, newAnswerId: rawAnswer, didShuffle: false, letterMap: {} };
  }

  let correctOriginalIdx = normalized.findIndex(
    (o) => o.id === trimmedAns || o.id.toLowerCase() === trimmedAns.toLowerCase(),
  );
  if (correctOriginalIdx === -1) {
    correctOriginalIdx = normalized.findIndex(
      (o) => o.text.trim().toLowerCase() === trimmedAns.toLowerCase(),
    );
  }
  if (correctOriginalIdx === -1) {
    return { options: normalized, newAnswerId: rawAnswer, didShuffle: false, letterMap: {} };
  }

  const useUppercaseIds =
    /^[A-F]$/.test(normalized[0].id) &&
    normalized[0].id === normalized[0].id.toUpperCase();
  const slotPalette = useUppercaseIds ? UPPER_SLOTS : LOWER_SLOTS;

  const targetIdx = dealer.nextTargetIndex(normalized.length);
  const itemRng = createSeededRng(hashShuffleSeed(`${scopeSeed}::item::${itemId}`));

  const correctOption = normalized[correctOriginalIdx];
  const distractors = seededShuffleArray(
    normalized.filter((_, idx) => idx !== correctOriginalIdx),
    itemRng,
  );

  const reordered: Option[] = [];
  const letterMap: Record<string, string> = {};
  let distractorCursor = 0;
  for (let slot = 0; slot < normalized.length; slot++) {
    const picked =
      slot === targetIdx ? correctOption : distractors[distractorCursor++];
    const oldKey = picked.id.trim().toLowerCase();
    if (/^[a-f]$/.test(oldKey)) {
      letterMap[oldKey] = LOWER_SLOTS[slot];
    }
    reordered.push({
      id: slotPalette[slot],
      text: picked.text,
    });
  }

  return {
    options: reordered,
    newAnswerId: slotPalette[targetIdx],
    didShuffle: true,
    letterMap,
  };
}

const LETTER_PREFIX_SRC =
  "(?:Option(?:en)?|Antwort(?:option)?|L(?:ö|oe)sung|Answer|Choice|Auswahl|Variante|Distraktor)";
const WORD_CHAR = "A-Za-zÄÖÜäöüß0-9'’";

/**
 * Explicit references ("Option b", "Lösung (c)", "Answer D") plus standalone "(b)".
 * Lookbehind-free so it parses on older iOS Safari / Android WebViews.
 * Groups: 1 prefix · 2 space · 3 "(" · 4 letter · 5 ")" · 6 lead char · 7 paren-only letter
 */
const PREFIXED_SRC =
  `\\b(${LETTER_PREFIX_SRC})(\\s*)(\\(?)([A-Fa-f])(\\)?)(?![${WORD_CHAR}])` +
  `|(^|[^${WORD_CHAR}])\\(([A-Fa-f])\\)(?![${WORD_CHAR}])`;

/**
 * Inside a "Distraktoren-Analyse" segment, bare lowercase list letters also count
 * (", c ist Perfekt, d hat …"). Groups 8 lead char · 9 bare letter.
 */
const SEGMENT_SRC = `${PREFIXED_SRC}|(^|[^${WORD_CHAR}(])([a-d])(?![${WORD_CHAR}\\-)])`;

const DISTRACTOR_SEGMENT_START_RE = /Distraktor(?:en)?[-\s]?Analyse|Falsche Optionen|Distractor analysis/i;
const SEGMENT_END_RE = /💡|📌|✅|\n\n|\s\|\s/;

function mapLetterPreserveCase(letter: string, letterMap: Record<string, string>): string {
  const mapped = letterMap[letter.toLowerCase()];
  if (!mapped) return letter;
  return letter === letter.toUpperCase() ? mapped.toUpperCase() : mapped;
}

function remapSegment(text: string, source: string, letterMap: Record<string, string>): string {
  const re = new RegExp(source, "g");
  return text.replace(re, (...args: unknown[]) => {
    const full = args[0] as string;
    const g = args as (string | undefined)[];
    const offset = args[args.length - 2] as number;
    const whole = args[args.length - 1] as string;

    const prefix = g[1];
    const prefixedLetter = g[4];
    if (prefix && prefixedLetter) {
      return `${prefix}${g[2] || ""}${g[3] || ""}${mapLetterPreserveCase(prefixedLetter, letterMap)}${g[5] || ""}`;
    }
    const parenLetter = g[7];
    if (parenLetter) {
      return `${g[6] || ""}(${mapLetterPreserveCase(parenLetter, letterMap)})`;
    }
    const bareLetter = g[9];
    if (bareLetter) {
      const lead = g[8] || "";
      const letterPos = offset + lead.length;
      const before = whole.slice(Math.max(0, letterPos - 4), letterPos);
      const after = whole.slice(letterPos + 1, letterPos + 5);
      // Never touch abbreviations such as "d. h." / "u. a." / "z. B." / "a. a. O."
      if (/^\.\s?[a-zäöü]\./i.test(after)) return full;
      if (/(^|[^A-Za-zÄÖÜäöüß])[A-Za-zÄÖÜäöüß]\.\s?$/.test(before)) return full;
      return `${lead}${mapLetterPreserveCase(bareLetter, letterMap)}`;
    }
    return full;
  });
}

/**
 * Rewrites stale option-letter references inside an explanation so they always point to the
 * option's NEW shuffled slot (e.g. "Option b ist Präteritum, c ist Perfekt" → "Option d …, a …").
 * Single-pass replacement guarantees no letter is remapped twice.
 */
export function remapExplanationLetters(
  text: string | undefined,
  letterMap: Record<string, string>,
): string | undefined {
  if (!text || typeof text !== "string") return text;
  if (!letterMap || Object.keys(letterMap).length === 0) return text;
  const isIdentity = Object.entries(letterMap).every(([from, to]) => from === to);
  if (isIdentity) return text;

  let out = "";
  let cursor = 0;
  while (cursor < text.length) {
    const rest = text.slice(cursor);
    const startMatch = DISTRACTOR_SEGMENT_START_RE.exec(rest);
    if (!startMatch) {
      out += remapSegment(rest, PREFIXED_SRC, letterMap);
      break;
    }
    const segStart = startMatch.index + startMatch[0].length;
    out += remapSegment(rest.slice(0, segStart), PREFIXED_SRC, letterMap);
    const afterStart = rest.slice(segStart);
    const endMatch = SEGMENT_END_RE.exec(afterStart);
    const segLen = endMatch ? endMatch.index : afterStart.length;
    out += remapSegment(afterStart.slice(0, segLen), SEGMENT_SRC, letterMap);
    cursor += segStart + segLen;
  }
  return out;
}

const EXPLANATION_FIELD_RE = /^(explanation|explanationDe|explanationHinglish|explanationEn|tipHinglish|solution|feedback)$/;

function remapExplanationFields<T extends object>(item: T, letterMap: Record<string, string>): T {
  const out: Record<string, unknown> = { ...(item as Record<string, unknown>) };
  for (const [k, v] of Object.entries(out)) {
    if (typeof v === "string" && EXPLANATION_FIELD_RE.test(k)) {
      out[k] = remapExplanationLetters(v, letterMap);
    }
  }
  return out as T;
}

/**
 * Generic sequence shuffler for client/shared drills using `{ id, options, correctId }`
 * (e.g. Mistake-DNA remediation drills, Diagnostic Snapshot spot-checks, Flashcard quizzes).
 */
export function shuffleCorrectIdSequence<
  T extends { id: string; options: Option[]; correctId: string },
>(items: readonly T[], scopeSeed: string): T[] {
  const dealer = new BalancedSlotDealer(scopeSeed);
  return items.map((item, idx) => {
    const { options, newAnswerId, didShuffle, letterMap } = permuteCoreOptions({
      itemId: item.id || `q-${idx}`,
      scopeSeed,
      rawOptions: item.options || [],
      rawAnswer: item.correctId,
      dealer,
    });
    if (!didShuffle) return item;
    return {
      ...remapExplanationFields(item, letterMap),
      options,
      correctId: newAnswerId,
    };
  });
}

/**
 * Generic sequence shuffler for exam `Question[]` arrays (preserves `richtig_falsch`
 * items untouched and shuffles 3/4-option `mcq` items).
 */
export function shuffleMcqQuestions(
  questions: readonly Question[],
  scopeSeed: string,
  dealerOverride?: BalancedSlotDealer,
): Question[] {
  const dealer = dealerOverride || new BalancedSlotDealer(scopeSeed);
  return questions.map((q, idx) => {
    if (q.type !== "mcq" || !q.answer || !Array.isArray(q.options) || q.options.length < 3) {
      dealer.recordFixedAnswerLetter(q.answer);
      return q;
    }
    const { options, newAnswerId, didShuffle, letterMap } = permuteCoreOptions({
      itemId: q.id || `mcq-${idx}`,
      scopeSeed,
      rawOptions: q.options,
      rawAnswer: q.answer,
      dealer,
    });
    if (!didShuffle) return q;
    return {
      ...remapExplanationFields(q, letterMap),
      options,
      answer: newAnswerId,
    };
  });
}

function shuffleSelectSprachbausteinGaps(
  gaps: readonly SprachbausteinGap[],
  scopeSeed: string,
  dealer: BalancedSlotDealer,
): SprachbausteinGap[] {
  return gaps.map((gap, idx) => {
    if (!gap.answer || !Array.isArray(gap.options) || gap.options.length < 3) {
      dealer.recordFixedAnswerLetter(gap.answer);
      return gap;
    }
    const { options, newAnswerId, didShuffle, letterMap } = permuteCoreOptions({
      itemId: gap.id || `gap-${idx}`,
      scopeSeed,
      rawOptions: gap.options,
      rawAnswer: gap.answer,
      dealer,
    });
    if (!didShuffle) return gap;
    return {
      ...remapExplanationFields(gap, letterMap),
      options,
      answer: newAnswerId,
    };
  });
}

/**
 * Deterministically shuffles all 3/4-option MCQs across an `ExamTest`
 * (Lesen reading teile, Lesen `mode === "select"` Sprachbausteine, and Hören teile)
 * while keeping `answer` keys 100% aligned for `/api/exam/score`.
 */
export function shuffleExamTestMcqs(test: ExamTest): ExamTest {
  if (!test || typeof test !== "object" || !test.sections) return test;

  const baseSeed = `exam::${test.id || test.level || "gtf"}`;
  const clone = structuredClone(test);

  if (Array.isArray(clone.sections.lesen?.teile)) {
    const lesenDealer = new BalancedSlotDealer(`${baseSeed}::lesen`);
    clone.sections.lesen.teile = clone.sections.lesen.teile.map((teil) => {
      if (teil.kind === "reading" && Array.isArray(teil.questions)) {
        return {
          ...teil,
          questions: shuffleMcqQuestions(
            teil.questions,
            `${baseSeed}::lesen::${teil.id}`,
            lesenDealer,
          ),
        };
      }
      if (
        teil.kind === "sprachbausteine" &&
        teil.mode === "select" &&
        Array.isArray(teil.gaps)
      ) {
        return {
          ...teil,
          gaps: shuffleSelectSprachbausteinGaps(
            teil.gaps,
            `${baseSeed}::sprach::${teil.id}`,
            lesenDealer,
          ),
        };
      }
      return teil;
    });
  }

  if (Array.isArray(clone.sections.hoeren?.teile)) {
    const hoerenDealer = new BalancedSlotDealer(`${baseSeed}::hoeren`);
    clone.sections.hoeren.teile = clone.sections.hoeren.teile.map((teil) => {
      if (!Array.isArray(teil.questions)) return teil;
      return {
        ...teil,
        questions: shuffleMcqQuestions(
          teil.questions,
          `${baseSeed}::hoeren::${teil.id}`,
          hoerenDealer,
        ),
      };
    });
  }

  return clone;
}

/**
 * Deterministically shuffles all `type === "mcq"` questions inside a `Workbook`
 * (including Core Labs, Reading Labs, Hören Labs, and Grammar Tests) so both
 * `GET /api/workbooks/[id]` and `POST /api/workbooks/[id]` agree 100%.
 */
export function shuffleWorkbookMcqs(wb: Workbook): Workbook {
  if (!wb || !Array.isArray(wb.questions) || wb.questions.length === 0) {
    return wb;
  }

  const scopeSeed = `wb::${wb.id}`;
  const dealer = new BalancedSlotDealer(scopeSeed);

  const nextQuestions: WorkbookQuestion[] = wb.questions.map((q, idx) => {
    if (q.type !== "mcq" || !Array.isArray(q.options) || q.options.length < 3) {
      return q;
    }

    const primaryAnswer = Array.isArray(q.answer) ? q.answer[0] || "" : q.answer || "";
    const { options, newAnswerId, didShuffle, letterMap } = permuteCoreOptions({
      itemId: q.id || `wbq-${idx}`,
      scopeSeed,
      rawOptions: q.options,
      rawAnswer: primaryAnswer,
      dealer,
    });

    if (!didShuffle) {
      return { ...q, options };
    }

    const remappedAnswer: string | string[] = Array.isArray(q.answer)
      ? [newAnswerId]
      : newAnswerId;

    return {
      ...remapExplanationFields(q, letterMap),
      options,
      answer: remappedAnswer,
    };
  });

  return {
    ...wb,
    questions: nextQuestions,
  };
}

/**
 * Recursively shuffles any MCQ arrays (`{ options, answer }`) inside raw modular
 * question bank JSON objects (e.g. `daf_a1.json`, `stk_t_kurs.json`) before client sanitization.
 */
export function shuffleQuestionBankObject(rawBank: unknown, bankSeed: string): unknown {
  const dealer = new BalancedSlotDealer(`qbank::${bankSeed}`);

  function walk(node: unknown, pathKey: string): unknown {
    if (Array.isArray(node)) {
      return node.map((child, idx) => walk(child, `${pathKey}[${idx}]`));
    }
    if (!node || typeof node !== "object") return node;

    const rec = node as Record<string, unknown>;
    if (
      Array.isArray(rec.options) &&
      rec.options.length >= 3 &&
      typeof rec.answer === "string"
    ) {
      const itemId = typeof rec.id === "string" ? rec.id : pathKey;
      const rawOpts = rec.options as (Option | string)[];
      const allStringOptions = rawOpts.every((o) => typeof o === "string");
      const rawAnswer = rec.answer as string;
      const answerWasText =
        allStringOptions &&
        rawOpts.some((o) => (o as string).trim().toLowerCase() === rawAnswer.trim().toLowerCase());
      const { options, newAnswerId, didShuffle, letterMap } = permuteCoreOptions({
        itemId,
        scopeSeed: `qbank::${bankSeed}`,
        rawOptions: rawOpts,
        rawAnswer,
        dealer,
      });
      if (didShuffle) {
        const correctText =
          options.find((o) => o.id.toLowerCase() === newAnswerId.toLowerCase())?.text || rawAnswer;
        return {
          ...remapExplanationFields(rec, letterMap),
          // Preserve the bank's original option shape (plain strings vs {id,text}) for client renderers.
          options: allStringOptions ? options.map((o) => o.text) : options,
          answer: answerWasText ? correctText : newAnswerId,
        };
      }
    }

    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rec)) {
      out[k] = walk(v, `${pathKey}.${k}`);
    }
    return out;
  }

  return walk(rawBank, "root");
}

export interface FlashcardQuizQuestion {
  id: string;
  cardId: string;
  germanPrompt: string;
  category: string;
  exampleDe?: string;
  grammarTip?: string;
  hindiCue?: string;
  options: Option[];
  correctId: string;
}

/**
 * Builds a zero-bias 4-option A/B/C/D Active-Recall Quiz from any trilingual Flashcard deck
 * (used across Vocabulary & Grammar Flashcard Pillars).
 */
export function buildFlashcardQuizQuestions(
  cards: readonly FlashcardDeckItem[],
  scopeSeed: string,
): FlashcardQuizQuestion[] {
  const valid = (cards || []).filter(
    (c) => c && c.id && (c.german || c.frontText) && (c.english || c.backText),
  );
  if (valid.length === 0) return [];

  const rng = createSeededRng(hashShuffleSeed(`fc-quiz-pool::${scopeSeed}`));

  const rawItems: FlashcardQuizQuestion[] = valid.map((card, idx) => {
    const correctText = (card.english || card.backText || "").trim();
    const distractorCandidates = valid.filter(
      (other) =>
        other.id !== card.id &&
        (other.english || other.backText || "").trim().toLowerCase() !==
          correctText.toLowerCase(),
    );
    const pickedDistractors = seededShuffleArray(distractorCandidates, rng)
      .slice(0, 3)
      .map((d) => (d.english || d.backText || "").trim());

    const fallbackDistractors = [
      "Formal official registration notice",
      "Subordinate clause connector (+ verb at end)",
      "Scheduled clinical or university appointment",
    ];
    while (pickedDistractors.length < 3) {
      const fb = fallbackDistractors[pickedDistractors.length] || `Alternative ${pickedDistractors.length + 1}`;
      if (fb.toLowerCase() !== correctText.toLowerCase()) {
        pickedDistractors.push(fb);
      } else {
        pickedDistractors.push("Official German municipal expression");
      }
    }

    const initialOptions: Option[] = [
      { id: "a", text: correctText },
      { id: "b", text: pickedDistractors[0] },
      { id: "c", text: pickedDistractors[1] },
      { id: "d", text: pickedDistractors[2] },
    ];

    return {
      id: `fcq-${card.id}-${idx}`,
      cardId: card.id,
      germanPrompt: (card.german || card.frontText || "").trim(),
      category: card.category || "Wortschatz",
      exampleDe: card.exampleDe,
      grammarTip: card.grammarTip,
      hindiCue: card.hindi,
      options: initialOptions,
      correctId: "a",
    };
  });

  return shuffleCorrectIdSequence(rawItems, `fc-quiz::${scopeSeed}`);
}
