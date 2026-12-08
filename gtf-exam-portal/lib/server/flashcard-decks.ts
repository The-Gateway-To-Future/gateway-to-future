/**
 * Gateway To Future (GTF) — Server-Only Flashcard Deck Resolver
 *
 * Keeps the 585 KB `lib/flashcard-decks-data.ts` and 207 KB `lib/curriculum-labs.ts`
 * strictly on the server, returning only the 25–30 cards needed for the active topic.
 */

import {
  A1_GREETINGS_BASICS_DECK,
  A2_OFFICE_VOCABULARY_DECK,
  B1_JOB_INTERVIEW_PHRASES_DECK,
  B2_ACADEMIC_CONNECTORS_DECK,
  CEFR_LEVEL_FLASHCARD_POOLS,
  GRAMMAR_PILLAR_FLASHCARD_DECKS,
  PFLEGE_STATION_HANDOVER_DECK,
  STUDIENKOLLEG_SCIENTIFIC_DECK,
} from "@/lib/flashcard-decks-data";
import {
  C1_GRAMMAR_PILLARS,
  C1_HOCHSCHULE_EXECUTIVE_DECK,
} from "@/lib/content-expansion/c1-curriculum";
import { getCoreLabById } from "@/lib/curriculum-labs";
import { LESSON_ENGLISH_CATALOG } from "@/lib/lesson-english-catalog";
import type { FlashcardDeckItem } from "@/lib/types";

export const SERVER_TRACK_FLASHCARD_DECKS: Record<
  string,
  { title: string; deck: FlashcardDeckItem[] }
> = {
  a1: {
    title: "A1 Greetings, Housing & Berlin Basics",
    deck: A1_GREETINGS_BASICS_DECK,
  },
  a2: {
    title: "A2 Office, Everyday & Perfekt Vocabulary",
    deck: A2_OFFICE_VOCABULARY_DECK,
  },
  b1: {
    title: "B1 Job Interview, Connectors & Grammar Phrases",
    deck: B1_JOB_INTERVIEW_PHRASES_DECK,
  },
  b2: {
    title: "B2 Academic Connectors, Nominal Style & § 81a",
    deck: B2_ACADEMIC_CONNECTORS_DECK,
  },
  c1: {
    title: "C1 Hochschule, Nominalisierung & Wissenschaftssprache",
    deck: C1_HOCHSCHULE_EXECUTIVE_DECK,
  },
  pflege: {
    title: "Pflege Station Handover (ISBAR) & Clinical Terms",
    deck: PFLEGE_STATION_HANDOVER_DECK,
  },
  fachsprache_medizin: {
    title: "Fachsprache Medizin & Nursing Ward Handover",
    deck: PFLEGE_STATION_HANDOVER_DECK,
  },
  studienkolleg: {
    title: "Studienkolleg Scientific & Aufnahmeprüfung Terms",
    deck: STUDIENKOLLEG_SCIENTIFIC_DECK,
  },
};

function detectTrackPoolKey(title: string, trackHint?: string): string {
  const hint = (trackHint || title || "").toLowerCase();
  if (
    hint.includes("pflege") ||
    hint.includes("medizin") ||
    hint.includes("klinik") ||
    hint.includes("fachsprache")
  ) {
    return "pflege";
  }
  if (hint.includes("studienkolleg") || hint.includes("stk") || hint.includes("aufnahme")) {
    return "studienkolleg";
  }
  if (hint.includes("c1") || hint.includes("oberstufe") || hint.includes("hochschule")) {
    return "c1";
  }
  if (hint.includes("b2") || hint.includes("nominal") || hint.includes("passiversatz")) {
    return "b2";
  }
  if (hint.includes("b1") || hint.includes("konjunktiv") || hint.includes("relativ")) {
    return "b1";
  }
  if (hint.includes("a2") || hint.includes("perfekt") || hint.includes("wechsel")) {
    return "a2";
  }
  return "a1";
}

const GERMAN_EXAM_PROMPT_PATTERN =
  /^(Ergänzen Sie|Wählen Sie|Welche |Was sagt|Was bedeutet|Wie lautet|Markieren Sie|Lesen Sie|Hören Sie|Der männliche|Die Rechnung|Die Verkäuferin|Eine Anzeige)\b/i;

export function isGenuineEnglishMeaning(
  english?: string | null,
  german?: string | null,
): boolean {
  const cleanEn = (english || "").trim();
  if (!cleanEn) return false;
  if (german && cleanEn.toLowerCase() === german.trim().toLowerCase()) return false;
  if (GERMAN_EXAM_PROMPT_PATTERN.test(cleanEn)) return false;
  return true;
}

function getVerifiedLevelCardPool(levelKey: string): FlashcardDeckItem[] {
  const norm = (levelKey || "a1").toLowerCase().trim();
  const candidates: FlashcardDeckItem[] = [];

  if (norm === "c1") {
    candidates.push(
      ...C1_HOCHSCHULE_EXECUTIVE_DECK,
      ...C1_GRAMMAR_PILLARS.flatMap((pillar) => pillar.flashcards || []),
    );
  } else {
    const basePool = CEFR_LEVEL_FLASHCARD_POOLS[norm] || A1_GREETINGS_BASICS_DECK;
    candidates.push(...basePool);
    for (const [key, cards] of Object.entries(GRAMMAR_PILLAR_FLASHCARD_DECKS)) {
      if (key.startsWith(`${norm}-`) && Array.isArray(cards)) {
        candidates.push(...cards);
      }
    }
  }

  return candidates.filter((c) => isGenuineEnglishMeaning(c.english || c.backText, c.german));
}

function normalizeServerTrilingualCard(card: FlashcardDeckItem): FlashcardDeckItem {
  const candidateEn = (card.english || "").trim();
  const candidateBack = (card.backText || "").trim();
  const candidateExEn = (card.exampleTranslation || "").trim();
  const englishMain = isGenuineEnglishMeaning(candidateEn, card.german)
    ? candidateEn
    : isGenuineEnglishMeaning(candidateBack, card.german)
      ? candidateBack
      : isGenuineEnglishMeaning(candidateExEn, card.german)
        ? candidateExEn
        : "Core German expression — see example sentence and tip.";

  const rawHindi = (card.hindi || "").trim();
  const startsWithRoman = /^[A-Za-z0-9'"(/\-]/.test(rawHindi);
  const formattedHindi = rawHindi
    ? startsWithRoman
      ? rawHindi
      : `Hindi Note: ${englishMain} (${rawHindi})`
    : `Meaning: ${englishMain} (अर्थ देखें)`;

  const exampleDe = (card.exampleDe || "").trim();
  const exampleTranslation =
    candidateExEn || (exampleDe ? `Example context for "${card.german}": ${englishMain}` : "");

  return {
    ...card,
    english: englishMain,
    backText: isGenuineEnglishMeaning(candidateBack, card.german) ? candidateBack : englishMain,
    frontText: card.frontText || card.german,
    hindi: formattedHindi,
    exampleDe,
    exampleTranslation,
  };
}

export function buildServerTrilingualDeck(
  rawCards: FlashcardDeckItem[],
  trackHint?: string,
  titleHint?: string,
): FlashcardDeckItem[] {
  const result: FlashcardDeckItem[] = [];
  const seenIds = new Set<string>();
  const seenTerms = new Set<string>();

  const pushCard = (c: FlashcardDeckItem | null | undefined) => {
    if (!c || !c.id) return;
    const normTerm = (c.german || c.frontText || "").trim().toLowerCase().replace(/\s+/g, " ");
    if (seenIds.has(c.id) || (normTerm && seenTerms.has(normTerm))) return;
    seenIds.add(c.id);
    if (normTerm) seenTerms.add(normTerm);
    result.push(normalizeServerTrilingualCard(c));
  };

  for (const c of rawCards || []) {
    pushCard(c);
    if (result.length >= 30) break;
  }

  if (result.length < 25) {
    const poolKey = detectTrackPoolKey(titleHint || "", trackHint);
    const pool =
      poolKey === "c1"
        ? C1_HOCHSCHULE_EXECUTIVE_DECK
        : CEFR_LEVEL_FLASHCARD_POOLS[poolKey] || A1_GREETINGS_BASICS_DECK;
    for (const c of pool) {
      pushCard(c);
      if (result.length >= 30) break;
    }
  }

  return result;
}

export function resolveTopicFlashcardDeckServer(params: {
  levelKey: string;
  flashcardKey: string;
  moduleSlug: string;
  topicId: string;
  matchedTopicTitle?: string;
  factoryFlashcards?: FlashcardDeckItem[];
}): { title: string; cards: FlashcardDeckItem[] } | null {
  const { levelKey, flashcardKey, moduleSlug, topicId, matchedTopicTitle, factoryFlashcards } =
    params;

  const coreConfig =
    SERVER_TRACK_FLASHCARD_DECKS[flashcardKey] ||
    SERVER_TRACK_FLASHCARD_DECKS.a1;

  if (topicId === "core-deck") {
    return {
      title: coreConfig.title,
      cards: buildServerTrilingualDeck(coreConfig.deck, flashcardKey, coreConfig.title),
    };
  }

  if (topicId.startsWith("wb-fc-")) {
    if (!factoryFlashcards || factoryFlashcards.length === 0) {
      return null;
    }
    const deckTitle = matchedTopicTitle || "Workbook Vocabulary Deck";
    return {
      title: deckTitle,
      cards: buildServerTrilingualDeck(factoryFlashcards, flashcardKey, deckTitle),
    };
  }

  if (moduleSlug === "01-vocabulary" && topicId.startsWith("vocab-")) {
    const labSlug = topicId.slice("vocab-".length);
    const lab = getCoreLabById(labSlug, levelKey);
    const deckTitle = matchedTopicTitle || lab?.title || `${levelKey.toUpperCase()} Lab Vocabulary`;
    const verifiedPool = getVerifiedLevelCardPool(flashcardKey);

    if (!lab && verifiedPool.length === 0) {
      return {
        title: deckTitle,
        cards: buildServerTrilingualDeck(coreConfig.deck, flashcardKey, deckTitle),
      };
    }

    const validLabCards = (lab?.flashcards || []).filter((c) =>
      isGenuineEnglishMeaning(c.english || c.backText, c.german),
    );

    const catalogEntry = LESSON_ENGLISH_CATALOG[labSlug];
    const searchKeywords = Array.from(
      new Set(
        [lab?.title, ...(lab?.topics || []), catalogEntry?.title, catalogEntry?.subtitle]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .replace(/[^a-zäöüß0-9]+/gi, " ")
          .split(" ")
          .filter((w) => w.length >= 4),
      ),
    );

    // Deterministic rotation offset per topicId so sequential vocabulary lessons show distinct cards
    let topicSeed = 0;
    for (let i = 0; i < topicId.length; i++) {
      topicSeed += topicId.charCodeAt(i);
    }
    const poolLen = Math.max(1, verifiedPool.length);
    const rotatedPool = verifiedPool.map(
      (_, idx) => verifiedPool[(idx + (topicSeed % poolLen)) % poolLen],
    );

    const rankedPool = [...rotatedPool].sort((a, b) => {
      const textA = `${a.category} ${a.german} ${a.english} ${a.exampleDe}`.toLowerCase();
      const textB = `${b.category} ${b.german} ${b.english} ${b.exampleDe}`.toLowerCase();
      let scoreA = 0;
      let scoreB = 0;
      for (const kw of searchKeywords) {
        if (textA.includes(kw)) scoreA += 1;
        if (textB.includes(kw)) scoreB += 1;
      }
      return scoreB - scoreA;
    });

    return {
      title: deckTitle,
      cards: buildServerTrilingualDeck(
        [...validLabCards, ...rankedPool, ...coreConfig.deck],
        flashcardKey,
        deckTitle,
      ),
    };
  }

  return null;
}
