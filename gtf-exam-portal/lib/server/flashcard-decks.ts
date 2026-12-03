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
  PFLEGE_STATION_HANDOVER_DECK,
  STUDIENKOLLEG_SCIENTIFIC_DECK,
} from "@/lib/flashcard-decks-data";
import { C1_HOCHSCHULE_EXECUTIVE_DECK } from "@/lib/content-expansion/c1-curriculum";
import { getCoreLabById } from "@/lib/curriculum-labs";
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

function normalizeServerTrilingualCard(card: FlashcardDeckItem): FlashcardDeckItem {
  const englishMain = (card.english || card.backText || card.german || "").trim();
  const rawHindi = (card.hindi || "").trim();
  const startsWithRoman = /^[A-Za-z0-9'"(/\-]/.test(rawHindi);
  const formattedHindi = rawHindi
    ? startsWithRoman
      ? rawHindi
      : `Hindi Note: ${englishMain} (${rawHindi})`
    : `Meaning: ${englishMain} (अर्थ देखें)`;

  const exampleDe = (card.exampleDe || "").trim();
  const exampleTranslation =
    (card.exampleTranslation || "").trim() ||
    (exampleDe ? `Example context for "${card.german}": ${englishMain}` : "");

  return {
    ...card,
    english: englishMain,
    backText: card.backText || englishMain,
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
    if (!lab) {
      return {
        title: deckTitle,
        cards: buildServerTrilingualDeck(coreConfig.deck, flashcardKey, deckTitle),
      };
    }

    const labCards: FlashcardDeckItem[] = (lab.questions || []).slice(0, 12).map((q, idx) => {
      const answerStr = Array.isArray(q.answer) ? q.answer[0] : q.answer || "";
      const chosenOption =
        q.type === "mcq" && Array.isArray(q.options)
          ? q.options.find((o) => o.id === answerStr)?.text || answerStr
          : answerStr;
      const germanTerm = chosenOption || q.label || lab.title;
      const englishMeaning = q.prompt || lab.subtitle;
      const rawExpl = (q.explanation || "").trim();
      const hinglishLine = /^[A-Za-z0-9'"(/\-]/.test(rawExpl)
        ? rawExpl
        : `Lab ${lab.level.toUpperCase()} Concept: ${englishMeaning} (${rawExpl || lab.title})`;
      return {
        id: `${lab.id}-vc-${idx + 1}`,
        german: germanTerm,
        category: q.label || lab.topics[0] || "Wortschatz",
        english: englishMeaning,
        hindi: hinglishLine,
        exampleDe: q.prompt || lab.title,
        exampleTranslation: chosenOption
          ? `Key term / Answer: ${chosenOption} — ${lab.subtitle}`
          : lab.subtitle,
        grammarTip:
          rawExpl || `Exam focus for ${lab.level.toUpperCase()} (${lab.topics[0] || "Wortschatz"}).`,
      };
    });

    return {
      title: deckTitle,
      cards: buildServerTrilingualDeck([...labCards, ...coreConfig.deck], flashcardKey, deckTitle),
    };
  }

  return null;
}
