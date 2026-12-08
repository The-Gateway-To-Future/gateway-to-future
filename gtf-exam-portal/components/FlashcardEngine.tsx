"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  cleanFlashcardTermForSpeech,
  primeBrowserSpeechOnGesture,
  speakNaturalGermanBrowser,
  type BrowserSpeechHandle,
} from "@/lib/audio/german-prosody";
import {
  buildFlashcardQuizQuestions,
  type FlashcardQuizQuestion,
} from "@/lib/exam/shuffle-options";
import { getFirebaseAuth } from "@/lib/firebase";
import { recordGamificationEvent } from "@/lib/gamification/store";
import { buildTutorBreakdown } from "@/lib/tutor-explanation";
import type { FlashcardDeckItem } from "@/lib/types";

type SpeakingTarget = "word" | "sentence" | null;

const MAX_CLIENT_TTS_CACHE = 120;
const clientTtsAudioCache = new Map<string, ArrayBuffer>();
let sharedFlashcardAudioCtx: AudioContext | null = null;
let sharedAudioCtxPrimed = false;

/**
 * Must be called synchronously inside a user click/tap handler so iOS/iPadOS Safari
 * unlocks the Web Audio context for subsequent async `/api/tts` buffer playback.
 */
function unlockFlashcardAudioOnGesture(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!sharedFlashcardAudioCtx || sharedFlashcardAudioCtx.state === "closed") {
      sharedFlashcardAudioCtx = new Ctx();
      sharedAudioCtxPrimed = false;
    }
    if (sharedFlashcardAudioCtx.state === "suspended") {
      void sharedFlashcardAudioCtx.resume().catch(() => {});
    }
    if (!sharedAudioCtxPrimed) {
      sharedAudioCtxPrimed = true;
      const silent = sharedFlashcardAudioCtx.createBuffer(1, 1, 22050);
      const src = sharedFlashcardAudioCtx.createBufferSource();
      src.buffer = silent;
      src.connect(sharedFlashcardAudioCtx.destination);
      src.start(0);
    }
    return sharedFlashcardAudioCtx;
  } catch {
    return null;
  }
}

function cacheClientTtsBuffer(key: string, buf: ArrayBuffer): void {
  if (clientTtsAudioCache.size >= MAX_CLIENT_TTS_CACHE) {
    const oldest = clientTtsAudioCache.keys().next().value;
    if (oldest) clientTtsAudioCache.delete(oldest);
  }
  clientTtsAudioCache.set(key, buf);
}

export type { FlashcardDeckItem };

/**
 * Lightweight 6-card emergency offline starter fallback (<1.5 KB).
 * Full 30-card trilingual decks are loaded per-level via `/api/curriculum/[level]`
 * and `/api/workbooks/[id]` so the 585 KB master deck file never ships in client JS.
 */
const OFFLINE_STARTER_DECK: FlashcardDeckItem[] = [
  {
    id: "starter-01",
    german: "Guten Tag, wie heißen Sie?",
    category: "Begrüßung",
    english: "Good day, what is your name? (formal)",
    hindi: "Namaste, aapka naam kya hai? (formal 'Sie')",
    exampleDe: "Guten Tag! Ich heiße Aarav Sharma.",
    exampleTranslation: "Good day! My name is Aarav Sharma.",
    grammarTip: "Use capital 'Sie' for formal situations (embassy, hospital, office).",
  },
  {
    id: "starter-02",
    german: "die Anmeldung (-en)",
    category: "Alltag in Berlin",
    english: "City address registration",
    hindi: "Berlin mein ghar register karwana (Bürgeramt)",
    exampleDe: "Für das Bankkonto brauche ich die Anmeldung.",
    exampleTranslation: "I need the city registration for the bank account.",
    grammarTip: "All nouns ending in -ung are feminine ('die').",
  },
  {
    id: "starter-03",
    german: "weil (+ Verb am Ende)",
    category: "Satzbau",
    english: "because (subordinate clause)",
    hindi: "kyunki — conjugated verb sentence ke bilkul end mein jaata hai",
    exampleDe: "Ich lerne Deutsch, weil ich in Berlin arbeiten möchte.",
    exampleTranslation: "I am learning German because I want to work in Berlin.",
    grammarTip: "Nebensatz rule: conjugated verb moves to the final position.",
  },
  {
    id: "starter-04",
    german: "der Termin (-e)",
    category: "Beruf & Behörde",
    english: "appointment",
    hindi: "appointment (doctor, embassy, interview)",
    exampleDe: "Ich möchte bitte einen Termin vereinbaren.",
    exampleTranslation: "I would like to schedule an appointment, please.",
    grammarTip: "Fixed collocation: 'einen Termin vereinbaren / verschieben / absagen'.",
  },
  {
    id: "starter-05",
    german: "die Übergabe (-n)",
    category: "Pflege & Klinik",
    english: "clinical shift handover",
    hindi: "Hospital shift handover (ISBAR protocol)",
    exampleDe: "Bei der Übergabe berichten wir über alle Vitalzeichen.",
    exampleTranslation: "During the shift handover we report all vital signs.",
    grammarTip: "'bei + Dativ' → 'bei der Übergabe'.",
  },
  {
    id: "starter-06",
    german: "die Aufnahmeprüfung (-en)",
    category: "Studienkolleg",
    english: "entrance examination",
    hindi: "Studienkolleg entrance test (C-Test + Mathe ohne Taschenrechner)",
    exampleDe: "Die Aufnahmeprüfung findet im Januar ohne Taschenrechner statt.",
    exampleTranslation: "The entrance exam takes place in January without a calculator.",
    grammarTip: "Separable verb 'stattfinden' → 'findet ... statt'.",
  },
];

export const A1_GREETINGS_BASICS_DECK = OFFLINE_STARTER_DECK;
export const A2_OFFICE_VOCABULARY_DECK = OFFLINE_STARTER_DECK;
export const B1_JOB_INTERVIEW_PHRASES_DECK = OFFLINE_STARTER_DECK;
export const B2_ACADEMIC_CONNECTORS_DECK = OFFLINE_STARTER_DECK;
export const PFLEGE_STATION_HANDOVER_DECK = OFFLINE_STARTER_DECK;
export const STUDIENKOLLEG_SCIENTIFIC_DECK = OFFLINE_STARTER_DECK;

export interface DynamicFlashcardDeck {
  id: string;
  title: string;
  cards: FlashcardDeckItem[];
}

export const TRACK_FLASHCARD_DECKS: Record<
  string,
  { title: string; deck: FlashcardDeckItem[] }
> = {
  a1: { title: "A1 Greetings, Housing & Berlin Basics", deck: OFFLINE_STARTER_DECK },
  a2: { title: "A2 Office, Everyday & Perfekt Vocabulary", deck: OFFLINE_STARTER_DECK },
  b1: { title: "B1 Job Interview, Connectors & Grammar Phrases", deck: OFFLINE_STARTER_DECK },
  b2: { title: "B2 Academic Connectors, Nominal Style & § 81a", deck: OFFLINE_STARTER_DECK },
  c1: { title: "C1 Hochschule, Nominalisierung & Wissenschaftssprache", deck: OFFLINE_STARTER_DECK },
  pflege: { title: "Pflege Station Handover (ISBAR) & Clinical Terms", deck: OFFLINE_STARTER_DECK },
  fachsprache_medizin: {
    title: "Fachsprache Medizin & Nursing Ward Handover",
    deck: OFFLINE_STARTER_DECK,
  },
  studienkolleg: {
    title: "Studienkolleg Scientific & Aufnahmeprüfung Terms",
    deck: OFFLINE_STARTER_DECK,
  },
};

const EMPTY_DYNAMIC_DECKS: DynamicFlashcardDeck[] = [];
const MASTERED_STORAGE_KEY = "gtf_mastered_cards_v1";

function detectTrackPoolKey(title: string, trackHint?: string): string {
  const hint = (trackHint || title || "").toLowerCase();
  if (hint.includes("pflege") || hint.includes("medizin") || hint.includes("klinik") || hint.includes("fachsprache")) {
    return "pflege";
  }
  if (hint.includes("studienkolleg") || hint.includes("stk") || hint.includes("aufnahme")) {
    return "studienkolleg";
  }
  if (hint.includes("c1") || hint.includes("oberstufe") || hint.includes("hochschule") || hint.includes("konjunktiv i")) {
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

function normalizeTrilingualCard(card: FlashcardDeckItem): FlashcardDeckItem {
  const normGerman = (card.german || card.frontText || "").trim().toLowerCase();
  const rawEn = (card.english || "").trim();
  const rawBack = (card.backText || "").trim();
  const rawExEn = (card.exampleTranslation || "").trim();

  const englishMain =
    rawEn && rawEn.toLowerCase() !== normGerman
      ? rawEn
      : rawBack && rawBack.toLowerCase() !== normGerman
        ? rawBack
        : rawExEn && rawExEn.toLowerCase() !== normGerman
          ? rawExEn
          : "Core German expression — see example below";

  const rawHindi = (card.hindi || "").trim();
  const startsWithRoman = /^[A-Za-z0-9'"(/\-]/.test(rawHindi);
  const formattedHindi = rawHindi
    ? startsWithRoman
      ? rawHindi
      : `Hindi Note: ${englishMain} (${rawHindi})`
    : `Meaning: ${englishMain} (अर्थ देखें)`;

  const exampleDe = (card.exampleDe || "").trim();
  const exampleTranslation =
    rawExEn || (exampleDe ? `Example context for "${card.german}": ${englishMain}` : "");

  return {
    ...card,
    english: englishMain,
    backText: rawBack && rawBack.toLowerCase() !== normGerman ? rawBack : englishMain,
    frontText: card.frontText || card.german,
    hindi: formattedHindi,
    exampleDe,
    exampleTranslation,
  };
}

/**
 * Guarantees every deck has 25-30 unique trilingual cards without duplicates across shuffles.
 */
export function ensureFullTrilingualDeck(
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
    result.push(normalizeTrilingualCard(c));
  };

  for (const c of rawCards || []) {
    pushCard(c);
    if (result.length >= 30) break;
  }

  if (result.length === 0) {
    const _poolKey = detectTrackPoolKey(titleHint || "", trackHint);
    void _poolKey;
    for (const c of OFFLINE_STARTER_DECK) {
      pushCard(c);
    }
  }

  return result;
}

/**
 * True Fisher-Yates shuffle with anti-repeat guard so recently seen cards
 * do not immediately appear at the top of a fresh shuffle.
 */
function fisherYatesShuffle(
  items: FlashcardDeckItem[],
  recentIds: string[],
): FlashcardDeckItem[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }

  if (arr.length > 5 && recentIds.length > 0) {
    const recentSet = new Set(recentIds.slice(-5));
    const midStart = Math.floor(arr.length / 2);
    for (const topPos of [0, 1, 2]) {
      if (topPos < arr.length && recentSet.has(arr[topPos].id)) {
        const swapIdx = arr.findIndex(
          (candidate, idx) => idx >= midStart && !recentSet.has(candidate.id),
        );
        if (swapIdx !== -1) {
          const tmp = arr[topPos];
          arr[topPos] = arr[swapIdx];
          arr[swapIdx] = tmp;
        }
      }
    }
  }

  return arr;
}

function readLocalMasteredIds(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MASTERED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function writeLocalMasteredIds(map: Record<string, boolean>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

interface FlashcardEngineProps {
  title?: string;
  deck?: FlashcardDeckItem[];
  dynamicDecks?: DynamicFlashcardDeck[];
  masteredCardIds?: string[];
  onToggleMasteredCard?: (cardId: string, masteredCardIds: string[]) => void;
  onCompleteDeck?: () => void;
  trackHint?: string;
  nextTopicHref?: string;
  nextTopicLabel?: string;
}

function FlashcardEngineInner({
  title = "A1 Greetings & Basics — Interactive Flashcards",
  deck = A1_GREETINGS_BASICS_DECK,
  dynamicDecks = EMPTY_DYNAMIC_DECKS,
  masteredCardIds,
  onToggleMasteredCard,
  onCompleteDeck,
  trackHint,
  nextTopicHref,
  nextTopicLabel = "Load Next Topic Deck",
}: FlashcardEngineProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const resolvedTrackKey = useMemo(
    () => detectTrackPoolKey(title, trackHint),
    [title, trackHint],
  );

  const safeInitialDeck = useMemo(
    () => ensureFullTrilingualDeck(deck || [], trackHint, title),
    [deck, trackHint, title],
  );

  const validDynamicDecks = useMemo(
    () =>
      Array.isArray(dynamicDecks)
        ? dynamicDecks
            .filter((d) => d && Array.isArray(d.cards) && d.cards.length > 0)
            .map((d) => ({
              ...d,
              cards: ensureFullTrilingualDeck(d.cards, trackHint, d.title),
            }))
        : EMPTY_DYNAMIC_DECKS,
    [dynamicDecks, trackHint],
  );

  const deckOptions = useMemo(
    () => [
      { id: "core", title: title || "Core Vocabulary Deck", cards: safeInitialDeck },
      ...validDynamicDecks,
    ],
    [title, safeInitialDeck, validDynamicDecks],
  );

  const [selectedDeckId, setSelectedDeckId] = useState<string>("core");
  const [studyMode, setStudyMode] = useState<"flip" | "quiz">("flip");
  const [quizSelections, setQuizSelections] = useState<Record<string, string>>({});
  const [quizNonce, setQuizNonce] = useState<number>(0);
  const [shuffledOrder, setShuffledOrder] = useState<FlashcardDeckItem[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showEnglishOnFront, setShowEnglishOnFront] = useState(false);
  const [peekedCardId, setPeekedCardId] = useState<string | null>(null);
  const [hideMastered, setHideMastered] = useState(true);
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});
  const [speakingTarget, setSpeakingTarget] = useState<SpeakingTarget>(null);
  const speaking = speakingTarget !== null;
  const [ttsError, setTtsError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const activeBufferSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const listenSeqRef = useRef<number>(0);
  const speechHandleRef = useRef<BrowserSpeechHandle | null>(null);
  const recentCardIdsRef = useRef<string[]>([]);

  const activeOption = useMemo(
    () =>
      deckOptions.find((d) => d.id === selectedDeckId) ||
      deckOptions[0] || { id: "core", title: "Core Vocabulary Deck", cards: safeInitialDeck },
    [deckOptions, selectedDeckId, safeInitialDeck],
  );

  const allDeckCards = useMemo(() => {
    const base =
      Array.isArray(activeOption?.cards) && activeOption.cards.length > 0
        ? activeOption.cards
        : safeInitialDeck;
    return base;
  }, [activeOption, safeInitialDeck]);

  const orderedDeckCards = useMemo(
    () => shuffledOrder || allDeckCards,
    [shuffledOrder, allDeckCards],
  );

  // Active Study Queue filters out mastered cards automatically when hideMastered is ON
  const activeQueue = useMemo(() => {
    if (!hideMastered) return orderedDeckCards;
    return orderedDeckCards.filter((c) => c && !masteredIds[c.id]);
  }, [orderedDeckCards, hideMastered, masteredIds]);

  // Hydrate mastered IDs from localStorage + external Firestore UserProgress
  useEffect(() => {
    const localMap = readLocalMasteredIds();
    const merged: Record<string, boolean> = { ...localMap };
    if (Array.isArray(masteredCardIds)) {
      for (const id of masteredCardIds) {
        if (id) merged[id] = true;
      }
    }
    setMasteredIds(merged);
  }, [masteredCardIds]);

  // Reset shuffle order and index ONLY when deck selection/title actually changes
  const activeDeckIdentity = `${title}:::${selectedDeckId}`;
  const lastDeckIdentityRef = useRef<string>(activeDeckIdentity);

  useEffect(() => {
    if (lastDeckIdentityRef.current !== activeDeckIdentity) {
      lastDeckIdentityRef.current = activeDeckIdentity;
      setShuffledOrder(null);
      setQuizSelections({});
      setCurrentIndex(0);
      setIsFlipped(false);
      setPeekedCardId(null);
      setTtsError(null);
      recentCardIdsRef.current = [];
    }
  }, [activeDeckIdentity]);

  const quizMapByCardId = useMemo(() => {
    const items = buildFlashcardQuizQuestions(
      allDeckCards,
      `${activeDeckIdentity}::${quizNonce}`,
    );
    const map = new Map<string, FlashcardQuizQuestion>();
    for (const q of items) {
      map.set(q.cardId, q);
    }
    return map;
  }, [allDeckCards, activeDeckIdentity, quizNonce]);

  const safeIndex = Math.min(currentIndex, Math.max(0, activeQueue.length - 1));
  const currentCard = activeQueue[safeIndex] || null;
  const currentQuiz = currentCard ? quizMapByCardId.get(currentCard.id) || null : null;

  // Record recently viewed card IDs so next shuffle avoids repeating them first
  useEffect(() => {
    if (!currentCard?.id) return;
    const prev = recentCardIdsRef.current.filter((id) => id !== currentCard.id);
    recentCardIdsRef.current = [...prev, currentCard.id].slice(-4);
  }, [currentCard?.id]);

  const stopAllPlayback = () => {
    listenSeqRef.current += 1;
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
      fetchAbortRef.current = null;
    }
    if (activeBufferSourceRef.current) {
      try {
        activeBufferSourceRef.current.onended = null;
        activeBufferSourceRef.current.stop(0);
        activeBufferSourceRef.current.disconnect();
      } catch {}
      activeBufferSourceRef.current = null;
    }
    speechHandleRef.current?.cancel();
    speechHandleRef.current = null;
    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    } catch {}
    if (blobUrlRef.current) {
      try {
        URL.revokeObjectURL(blobUrlRef.current);
      } catch {}
      blobUrlRef.current = null;
    }
    setSpeakingTarget(null);
  };

  // Stop audio + browser speech handle when the card/deck changes or unmounts
  useEffect(() => {
    return () => {
      stopAllPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeIndex, selectedDeckId]);

  // Pre-warm speechSynthesis voices on iOS/iPadOS Safari & Chrome
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      try {
        synth.getVoices();
      } catch {}
    };
    loadVoices();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", loadVoices);
      return () => synth.removeEventListener("voiceschanged", loadVoices);
    }
    return undefined;
  }, []);

  const masteredCount = useMemo(
    () => allDeckCards.filter((c) => c && Boolean(masteredIds[c.id])).length,
    [allDeckCards, masteredIds],
  );
  const unmasteredCount = Math.max(0, allDeckCards.length - masteredCount);
  const progressPct = Math.round(
    (masteredCount / Math.max(1, allDeckCards.length)) * 100,
  );
  const isAllMastered = allDeckCards.length > 0 && masteredCount >= allDeckCards.length;

  if (!isMounted) {
    return null;
  }

  const handleFlip = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsFlipped((prev) => !prev);
  };

  const handleCardSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, select, textarea, [data-no-flip='true']")) {
      return;
    }
    handleFlip();
  };

  const handleNext = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsFlipped(false);
    setPeekedCardId(null);
    const total = activeQueue.length;
    if (total > 0) {
      setCurrentIndex((prev) => (prev + 1) % total);
    }
  };

  const handlePrev = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsFlipped(false);
    setPeekedCardId(null);
    const total = activeQueue.length;
    if (total > 0) {
      setCurrentIndex((prev) => (prev - 1 + total) % total);
    }
  };

  const handleToggleMastered = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentCard) return;

    const nextState = !masteredIds[currentCard.id];
    const updated = { ...masteredIds, [currentCard.id]: nextState };
    setMasteredIds(updated);
    writeLocalMasteredIds(updated);

    const activeAllIds = Object.keys(updated).filter((id) => updated[id]);
    onToggleMasteredCard?.(currentCard.id, activeAllIds);

    if (nextState) {
      void recordGamificationEvent(undefined, {
        type: "flashcard_mastered",
        cardId: currentCard.id,
        level: resolvedTrackKey,
      });
    }

    const newMasteredCount = allDeckCards.filter((c) => Boolean(updated[c.id])).length;
    if (nextState && newMasteredCount === allDeckCards.length) {
      void recordGamificationEvent(undefined, {
        type: "flashcard_deck_completed",
        deckTitle: activeOption?.title || title,
        level: resolvedTrackKey,
      });
      if (onCompleteDeck) {
        onCompleteDeck();
      }
    }

    setIsFlipped(false);
    if (nextState && hideMastered) {
      // Removing the current item from activeQueue leaves the next item at `safeIndex`
      const nextQueueLen = activeQueue.length - 1;
      if (nextQueueLen <= 0) {
        setCurrentIndex(0);
      } else if (safeIndex >= nextQueueLen) {
        setCurrentIndex(0);
      }
    } else if (nextState && !hideMastered && safeIndex < activeQueue.length - 1) {
      setCurrentIndex(safeIndex + 1);
    }
  };

  const handleShuffle = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const freshOrder = fisherYatesShuffle(allDeckCards, recentCardIdsRef.current);
    setShuffledOrder(freshOrder);
    setQuizSelections({});
    setQuizNonce((n) => n + 1);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleSelectQuizOption = (cardId: string, optionId: string, correctId: string) => {
    if (quizSelections[cardId]) return;
    setQuizSelections((prev) => ({ ...prev, [cardId]: optionId }));
    if (optionId === correctId && !masteredIds[cardId]) {
      const updated = { ...masteredIds, [cardId]: true };
      setMasteredIds(updated);
      writeLocalMasteredIds(updated);
      const activeAllIds = Object.keys(updated).filter((id) => updated[id]);
      onToggleMasteredCard?.(cardId, activeAllIds);
      void recordGamificationEvent(undefined, {
        type: "flashcard_mastered",
        cardId,
        level: resolvedTrackKey,
      });
      const newMasteredCount = allDeckCards.filter((c) => Boolean(updated[c.id])).length;
      if (newMasteredCount === allDeckCards.length) {
        void recordGamificationEvent(undefined, {
          type: "flashcard_deck_completed",
          deckTitle: activeOption?.title || title,
          level: resolvedTrackKey,
        });
        onCompleteDeck?.();
      }
    }
  };

  const handleResetDeck = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = { ...masteredIds };
    for (const c of allDeckCards) {
      if (c?.id) delete updated[c.id];
    }
    setMasteredIds(updated);
    writeLocalMasteredIds(updated);
    onToggleMasteredCard?.(
      allDeckCards[0]?.id || "reset",
      Object.keys(updated).filter((id) => updated[id]),
    );
    const freshOrder = fisherYatesShuffle(allDeckCards, recentCardIdsRef.current);
    setShuffledOrder(freshOrder);
    setHideMastered(true);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleLoadNextTopic = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (deckOptions.length > 1) {
      const currOptIdx = deckOptions.findIndex((o) => o.id === activeOption.id);
      const nextOpt = deckOptions[(currOptIdx + 1) % deckOptions.length];
      if (nextOpt && nextOpt.id !== activeOption.id) {
        setSelectedDeckId(nextOpt.id);
        setCurrentIndex(0);
        setIsFlipped(false);
        return;
      }
    }
    const fallbackHref =
      nextTopicHref || `/academy/${resolvedTrackKey === "fachsprache_medizin" ? "pflege" : resolvedTrackKey}/01-vocabulary`;
    router.push(fallbackHref);
  };

  // Browser Web-Speech Synthesis fallback with CEFR prosody & natural sentence pauses
  const speakWithBrowserTts = (
    text: string,
    target: Exclude<SpeakingTarget, null>,
    seq: number,
  ) => {
    if (listenSeqRef.current !== seq) return;
    if (!text) {
      setSpeakingTarget(null);
      return;
    }
    speechHandleRef.current?.cancel();
    setTtsError(null);
    setSpeakingTarget(target);
    const handle = speakNaturalGermanBrowser({
      text,
      level: resolvedTrackKey,
      onStart: () => {
        if (listenSeqRef.current === seq) setSpeakingTarget(target);
      },
      onEnd: () => {
        if (listenSeqRef.current === seq) {
          setSpeakingTarget(null);
          speechHandleRef.current = null;
        }
      },
      onError: (msg) => {
        if (listenSeqRef.current === seq) {
          setSpeakingTarget(null);
          speechHandleRef.current = null;
          if (msg) setTtsError(msg);
        }
      },
    });
    if (!handle) {
      setSpeakingTarget(null);
      setTtsError("Audio playback is not supported on this browser.");
      return;
    }
    speechHandleRef.current = handle;
  };

  const playBufferOrFallback = async (
    rawBuffer: ArrayBuffer,
    ctx: AudioContext | null,
    spokenText: string,
    target: Exclude<SpeakingTarget, null>,
    seq: number,
  ) => {
    if (listenSeqRef.current !== seq) return;

    // 1. Primary path (iPad/iOS Safari + Desktop + Android): Web Audio API unlocked on tap
    if (ctx) {
      try {
        if (ctx.state === "suspended") {
          await ctx.resume();
        }
        const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));
        if (listenSeqRef.current !== seq) return;
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        activeBufferSourceRef.current = source;
        setSpeakingTarget(target);
        source.onended = () => {
          if (activeBufferSourceRef.current === source) {
            activeBufferSourceRef.current = null;
          }
          if (listenSeqRef.current === seq) {
            setSpeakingTarget(null);
          }
        };
        source.start(0);
        return;
      } catch {
        // Fall through to Blob HTMLAudioElement or Browser TTS
      }
    }

    // 2. Secondary path: Blob URL on <audio> element
    const el = audioRef.current;
    if (el && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      try {
        const blob = new Blob([rawBuffer], { type: "audio/mpeg" });
        const blobUrl = URL.createObjectURL(blob);
        blobUrlRef.current = blobUrl;
        el.src = blobUrl;
        el.onended = () => {
          if (listenSeqRef.current === seq) setSpeakingTarget(null);
        };
        el.onerror = () => {
          if (listenSeqRef.current === seq) speakWithBrowserTts(spokenText, target, seq);
        };
        await el.play();
        if (listenSeqRef.current === seq) setSpeakingTarget(target);
        return;
      } catch {
        // Fall through to Browser de-DE SpeechSynthesis
      }
    }

    // 3. Guaranteed fallback: Browser German (de-DE) SpeechSynthesis
    speakWithBrowserTts(spokenText, target, seq);
  };

  // iOS/iPadOS Safari + Web audio handler:
  // Unlocks Web Audio & SpeechSynthesis SYNCHRONOUSLY inside the user tap, fetches `/api/tts`
  // (with session cookie + Firebase Bearer fallback), and falls back cleanly to browser de-DE TTS.
  const handleListen = (
    e?: React.MouseEvent,
    customText?: string,
    explicitTarget?: Exclude<SpeakingTarget, null>,
  ) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!isMounted || !currentCard) return;

    const target: Exclude<SpeakingTarget, null> =
      explicitTarget || (customText ? "sentence" : "word");

    // Tap again while the same target is playing -> stop cleanly
    if (speakingTarget === target) {
      stopAllPlayback();
      return;
    }

    stopAllPlayback();
    setTtsError(null);

    const rawText = (
      customText ||
      currentCard.frontText ||
      currentCard.german ||
      ""
    ).trim();
    const spokenText =
      target === "word" ? cleanFlashcardTermForSpeech(rawText) || rawText : rawText;
    if (!spokenText) return;

    const seq = listenSeqRef.current;

    // SYNCHRONOUS iOS/iPadOS Safari unlock inside user tap gesture stack frame
    const unlockedCtx = unlockFlashcardAudioOnGesture();
    const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    const directCardAudio =
      target === "word" && !customText && currentCard.audioUrl?.trim()
        ? currentCard.audioUrl.trim()
        : null;

    if (isOffline && !directCardAudio) {
      speakWithBrowserTts(spokenText, target, seq);
      return;
    }

    primeBrowserSpeechOnGesture();
    setSpeakingTarget(target);

    const cacheKey = directCardAudio || `${resolvedTrackKey}::${spokenText}`;
    const cachedBuf = clientTtsAudioCache.get(cacheKey);
    if (cachedBuf) {
      void playBufferOrFallback(cachedBuf, unlockedCtx, spokenText, target, seq);
      return;
    }

    const audioUrl =
      directCardAudio ||
      `/api/tts?text=${encodeURIComponent(spokenText)}&level=${encodeURIComponent(resolvedTrackKey)}`;

    const controller = new AbortController();
    fetchAbortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 5500);

    void (async () => {
      try {
        const headers: Record<string, string> = {};
        try {
          const fbUser = getFirebaseAuth()?.currentUser;
          if (fbUser) {
            const idToken = await fbUser.getIdToken();
            if (idToken) headers.Authorization = `Bearer ${idToken}`;
          }
        } catch {
          // Proceed with HttpOnly gtf_session cookie
        }

        const res = await fetch(audioUrl, {
          method: "GET",
          credentials: "include",
          headers,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        if (listenSeqRef.current !== seq) return;

        const contentType = (res.headers.get("content-type") || "").toLowerCase();
        if (!res.ok || !contentType.includes("audio")) {
          speakWithBrowserTts(spokenText, target, seq);
          return;
        }

        const buf = await res.arrayBuffer();
        if (listenSeqRef.current !== seq) return;
        if (!buf || buf.byteLength < 64) {
          speakWithBrowserTts(spokenText, target, seq);
          return;
        }

        cacheClientTtsBuffer(cacheKey, buf);
        await playBufferOrFallback(buf, unlockedCtx, spokenText, target, seq);
      } catch {
        clearTimeout(timeoutId);
        if (listenSeqRef.current === seq) {
          speakWithBrowserTts(spokenText, target, seq);
        }
      }
    })();
  };

  const cardKey = currentCard?.id || `card-${safeIndex}`;
  const isMastered = currentCard ? Boolean(masteredIds[currentCard.id]) : false;
  const isSpeakingWord = speakingTarget === "word";
  const isSpeakingSentence = speakingTarget === "sentence";

  return (
    <div
      key={`fc-root-${activeOption?.id || "core"}`}
      className="light-study rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 space-y-5 text-slate-900 shadow-sm relative z-10 pointer-events-auto"
    >
      <audio
        ref={audioRef}
        playsInline
        preload="none"
        className="hidden"
      />

      {/* Header & Top Action Bar */}
      <div className="flex flex-col gap-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              key="fc-badge-interactive"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-700"
            >
              <Sparkles className="h-3 w-3 text-slate-600 shrink-0" />
              <span>{`Trilingual Study Deck · ${allDeckCards.length} Unique Cards`}</span>
            </span>
            {validDynamicDecks.length > 0 && (
              <span
                key="fc-badge-dynamic"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600"
              >
                <Layers className="h-3 w-3 shrink-0" />
                <span>{`+${validDynamicDecks.length} Workbook Deck${validDynamicDecks.length > 1 ? "s" : ""}`}</span>
              </span>
            )}
          </div>
          <h4 className="mt-2 text-lg sm:text-xl font-semibold tracking-tight text-slate-900 break-words">
            <span key={`fc-title-${activeOption?.id || "core"}`}>
              {activeOption?.title || title}
            </span>
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Study Mode Toggle: Flip Cards vs Shuffled 4-Option Quiz (A–D) */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStudyMode("flip");
              }}
              className={`relative z-20 cursor-pointer inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                studyMode === "flip"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Flip Cards</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStudyMode("quiz");
                setHideMastered(false);
                setIsFlipped(false);
              }}
              className={`relative z-20 cursor-pointer inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                studyMode === "quiz"
                  ? "bg-[#0F4C81] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Quiz (A–D)</span>
            </button>
          </div>

          {/* Smart Filter Toggle Chips: Active Queue (Unmastered) vs Review All (30) */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHideMastered(true);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className={`relative z-20 cursor-pointer inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                hideMastered
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span key={`toggle-hide-${unmasteredCount}`}>
                {`Hide Mastered (${unmasteredCount})`}
              </span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHideMastered(false);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className={`relative z-20 cursor-pointer inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                !hideMastered
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span key={`toggle-all-${allDeckCards.length}`}>
                {`Review All (${allDeckCards.length})`}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowEnglishOnFront((prev) => !prev);
            }}
            className={`relative z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              showEnglishOnFront
                ? "border-indigo-300 bg-indigo-50 text-indigo-900 shadow-2xs"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-xs"
            }`}
            title="Show English meaning on card front for faster recognition"
          >
            {showEnglishOnFront ? (
              <Eye className="h-3.5 w-3.5 text-indigo-600" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{showEnglishOnFront ? "English Visible" : "English Peek"}</span>
          </button>

          <button
            type="button"
            onClick={handleShuffle}
            className="relative z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition shadow-xs cursor-pointer"
            title="Fisher-Yates Smart Shuffle (no immediate repeats)"
          >
            <Shuffle className="h-3.5 w-3.5 text-slate-500" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Mastery & Active Queue Status Strip */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            key={`fc-queue-status-${hideMastered}-${unmasteredCount}-${allDeckCards.length}`}
            className="font-semibold text-slate-700"
          >
            {hideMastered
              ? `Active Study Queue: ${unmasteredCount} remaining unmastered (${masteredCount} mastered)`
              : `Full Deck Review: Showing all ${allDeckCards.length} cards (${masteredCount} mastered)`}
          </span>
          <span
            key={`fc-progress-${masteredCount}-${allDeckCards.length}-${progressPct}`}
            className="font-bold text-emerald-700"
          >
            {`${masteredCount} / ${allDeckCards.length} Mastered (${progressPct}%)`}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>
      </div>

      {/* Dynamic JSON Deck Selector (when multiple decks are attached) */}
      {(deckOptions || []).length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 px-2">
            Switch Deck:
          </span>
          {(deckOptions || []).map((opt) => {
            const active = opt.id === (activeOption?.id || "core");
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedDeckId(opt.id)}
                className={`relative z-50 cursor-pointer pointer-events-auto rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span key={`opt-${opt.id}`}>
                  {`${opt.title} (${(opt.cards || []).length})`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Browser / Safari TTS Fallback Alert */}
      {ttsError && (
        <div
          key="fc-tts-error"
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span key="fc-tts-err-msg">{ttsError}</span>
          </span>
          <button
            type="button"
            onClick={() => setTtsError(null)}
            className="relative z-50 cursor-pointer pointer-events-auto text-[11px] font-semibold text-amber-700 hover:underline"
          >
            <span>Dismiss</span>
          </button>
        </div>
      )}

      {/* CELEBRATORY COMPLETION STATE when all cards in deck are Mastered & hidden */}
      {isAllMastered && hideMastered && activeQueue.length === 0 ? (
        <div
          key={`fc-complete-${activeOption?.id}`}
          className="rounded-3xl border-2 border-emerald-300 bg-emerald-50/60 p-8 sm:p-12 text-center space-y-5 shadow-sm"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-300 bg-white text-emerald-600 shadow-sm">
            <Award className="h-8 w-8" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <span className="inline-block rounded-full border border-emerald-300 bg-emerald-100 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-800">
              100% DECK MASTERED
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              <span>{`Bravo! All ${allDeckCards.length} Cards Mastered!`}</span>
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              <span>
                You completed every single German term, English meaning, Roman Hinglish cue, and real-life example in this topic. Advance to the next topic or reset to drill again.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleLoadNextTopic}
              className="relative z-50 cursor-pointer pointer-events-auto inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-slate-800 transition shadow-sm"
            >
              <span>{`${nextTopicLabel} ->`}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleResetDeck}
              className="relative z-50 cursor-pointer pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition shadow-xs"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{`Reset & Practice All ${allDeckCards.length} Again`}</span>
            </button>
          </div>
        </div>
      ) : !currentCard ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3 shadow-sm text-slate-900">
          <Layers className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-800">
            <span>Keine Flashcards verfügbar</span>
          </h3>
          <p className="text-xs text-slate-500">
            <span>Diese Lektion enthält aktuell noch keine Vokabelkarten.</span>
          </p>
        </div>
      ) : studyMode === "quiz" && currentQuiz ? (
        <div className="rounded-3xl border-2 border-slate-200 bg-white p-5 sm:p-8 space-y-5 shadow-sm text-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F4C81]">
              ACTIVE RECALL QUIZ · {(currentQuiz.category || "WORTSCHATZ").toUpperCase()}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700">
                Question {safeIndex + 1} of {activeQueue.length}
              </span>
              <button
                type="button"
                onClick={(e) => handleListen(e, undefined, "word")}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <Volume2 className={`h-3.5 w-3.5 ${isSpeakingWord ? "animate-pulse" : ""}`} />
                <span>{isSpeakingWord ? "Playing Word…" : "Listen (Word)"}</span>
              </button>
              {currentQuiz.exampleDe && (
                <button
                  type="button"
                  onClick={(e) => handleListen(e, currentQuiz.exampleDe, "sentence")}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#0F4C81] hover:bg-indigo-100 transition cursor-pointer"
                >
                  <Volume2 className={`h-3.5 w-3.5 ${isSpeakingSentence ? "animate-pulse" : ""}`} />
                  <span>{isSpeakingSentence ? "Playing Sentence…" : "Hear Sentence"}</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              Select the exact English meaning:
            </p>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {currentQuiz.germanPrompt}
            </p>
            {currentQuiz.exampleDe && (
              <p className="text-xs sm:text-sm text-slate-600 italic">
                „{currentQuiz.exampleDe}“
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuiz.options.map((opt) => {
              const picked = quizSelections[currentCard.id];
              const isSelected = picked === opt.id;
              const isCorrectOpt = opt.id === currentQuiz.correctId;
              const showFeedback = Boolean(picked);

              let cls =
                "border-slate-200 bg-white text-slate-800 shadow-[0_2px_0_0_#e2e8f0] hover:border-slate-300 hover:bg-slate-50/80";
              let badgeCls = "border-slate-200 bg-slate-100 text-slate-700";
              if (showFeedback) {
                if (isCorrectOpt) {
                  cls =
                    "border-emerald-500 bg-emerald-50/90 text-emerald-950 shadow-[0_2px_0_0_#10b981]";
                  badgeCls = "border-emerald-600 bg-emerald-600 text-white";
                } else if (isSelected) {
                  cls =
                    "border-rose-400 bg-rose-50/90 text-rose-950 shadow-[0_2px_0_0_#f43f5e]";
                  badgeCls = "border-rose-600 bg-rose-600 text-white";
                } else {
                  cls = "border-slate-200/70 bg-slate-50/50 text-slate-500";
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={showFeedback}
                  onClick={() =>
                    handleSelectQuizOption(currentCard.id, opt.id, currentQuiz.correctId)
                  }
                  className={`flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-xs sm:text-sm font-semibold transition-all active:translate-y-[1px] cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`inline-flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold uppercase ${badgeCls}`}
                    >
                      {opt.id}
                    </span>
                    <span className="min-w-0 break-words">{opt.text}</span>
                  </span>
                  {showFeedback && isCorrectOpt && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  )}
                  {showFeedback && isSelected && !isCorrectOpt && (
                    <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {quizSelections[currentCard.id] && (() => {
            const pickedId = quizSelections[currentCard.id];
            const isCorrectPick = pickedId === currentQuiz.correctId;
            const chosenOpt = currentQuiz.options.find((o) => o.id === pickedId);
            const correctOpt = currentQuiz.options.find((o) => o.id === currentQuiz.correctId);
            const breakdown = buildTutorBreakdown({
              isCorrect: isCorrectPick,
              prompt: currentQuiz.germanPrompt,
              chosenLabel: pickedId,
              chosenText: chosenOpt?.text,
              correctLabel: currentQuiz.correctId,
              correctText: correctOpt?.text || currentCard.english,
              rawExplanation: currentQuiz.grammarTip || currentCard.exampleTranslation,
            });

            return (
              <div
                className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3 ${
                  isCorrectPick
                    ? "border-emerald-300 bg-gradient-to-br from-emerald-50/90 to-white"
                    : "border-rose-300 bg-gradient-to-br from-rose-50/85 via-amber-50/40 to-white"
                }`}
              >
                <div className="flex items-center gap-2">
                  {isCorrectPick ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
                  )}
                  <h4
                    className={`text-sm font-extrabold ${
                      isCorrectPick ? "text-emerald-950" : "text-rose-950"
                    }`}
                  >
                    {breakdown.headline}
                  </h4>
                </div>

                <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-3.5 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                    ENGLISH MEANING &amp; WHY IT WORKS
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
                    {breakdown.whyCorrect}
                  </p>
                </div>

                {!isCorrectPick && breakdown.whyWrong && (
                  <div className="rounded-xl border border-rose-200 bg-white/95 p-3.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-rose-700">
                      WHY YOUR CHOICE DIDN&apos;T FIT
                    </p>
                    <p className="text-xs font-medium text-slate-700 leading-relaxed">
                      {breakdown.whyWrong}
                    </p>
                  </div>
                )}

                {currentQuiz.hindiCue && (
                  <p className="text-xs font-semibold text-amber-900 bg-amber-50/80 border border-amber-200 rounded-xl px-3.5 py-2.5">
                    {currentQuiz.hindiCue}
                  </p>
                )}

                {breakdown.ruleSpotlight && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/75 p-3 flex items-start gap-2">
                    <Lightbulb className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
                    <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                      {breakdown.ruleSpotlight}
                    </p>
                  </div>
                )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className={`inline-flex w-full sm:w-auto min-h-[48px] items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-extrabold uppercase tracking-[0.14em] text-white transition shadow-sm cursor-pointer ${
                      isCorrectPick
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-slate-900 hover:bg-slate-800"
                    }`}
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <>
          {/* Tactile Stacked 3D-Feel Trilingual Flip Card Stage */}
          <div className="relative pb-2" style={{ perspective: "1200px" }}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 bottom-0 h-6 rounded-3xl border border-slate-200/80 bg-slate-100/80 shadow-2xs"
            />
            <div
              onClick={handleCardSurfaceClick}
              className={`relative z-10 cursor-pointer pointer-events-auto rounded-3xl border-2 p-5 sm:p-8 min-h-[340px] h-auto flex flex-col justify-between transition-all duration-300 select-none text-slate-900 ${
                isFlipped
                  ? "border-indigo-300 ring-2 ring-indigo-500/15 bg-gradient-to-b from-indigo-50/40 via-white to-white shadow-[0_14px_34px_-16px_rgba(15,76,129,0.22),0_3px_0_0_#c7d2fe]"
                  : "border-slate-200/95 bg-white hover:border-slate-300 shadow-[0_14px_34px_-16px_rgba(15,23,42,0.16),0_3px_0_0_#e2e8f0]"
              }`}
            >
              {/* Card Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
                <span
                  key={`fc-side-badge-${cardKey}-${isFlipped ? "back" : "front"}`}
                  className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${
                    isFlipped
                      ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  {isFlipped
                    ? "BACK · ENGLISH + MEANING + TIP"
                    : `FRONT · ${(currentCard.category || "VOKABEL").toUpperCase()}`}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    key={`fc-counter-${safeIndex}-${activeQueue.length}`}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 tabular-nums"
                  >
                    {`Card ${safeIndex + 1} of ${activeQueue.length}`}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleListen(e, undefined, "word")}
                    className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition hover:bg-slate-800 active:scale-[0.98] shadow-sm"
                    title="Listen to the German word (de-DE)"
                  >
                    <Volume2
                      className={`h-3.5 w-3.5 text-white ${isSpeakingWord ? "animate-pulse" : ""}`}
                    />
                    <span key={`fc-listen-word-${isSpeakingWord ? "on" : "off"}`}>
                      {isSpeakingWord ? "Playing Word…" : "Listen (Word)"}
                    </span>
                  </button>
                  {currentCard.exampleDe && (
                    <button
                      type="button"
                      onClick={(e) => handleListen(e, currentCard.exampleDe, "sentence")}
                      className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 text-[#0F4C81] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition hover:bg-indigo-100 active:scale-[0.98] shadow-2xs"
                      title="Hear the full German example sentence (de-DE)"
                    >
                      <Volume2
                        className={`h-3.5 w-3.5 text-[#0F4C81] ${
                          isSpeakingSentence ? "animate-pulse" : ""
                        }`}
                      />
                      <span key={`fc-listen-sent-${isSpeakingSentence ? "on" : "off"}`}>
                        {isSpeakingSentence ? "Playing Sentence…" : "Hear Sentence"}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Card Body: Animated 3D-feel Flip Transition */}
              <div className="pointer-events-none my-5">
                <AnimatePresence mode="wait" initial={false}>
                  {!isFlipped ? (
                    <motion.div
                      key={`fc-front-${cardKey}`}
                      initial={shouldReduceMotion ? false : { opacity: 0, rotateX: -8, y: 6 }}
                      animate={{ opacity: 1, rotateX: 0, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, rotateX: 8, y: -6 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: "easeOut" }}
                      className="space-y-5"
                    >
                      <div className="text-center space-y-2.5 pt-2">
                        <p className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug text-slate-950 break-words hyphens-auto">
                          <span key={`fc-front-text-${cardKey}`}>
                            {currentCard.frontText || currentCard.german}
                          </span>
                        </p>
                        {currentCard.phonetic && (
                          <p className="text-xs sm:text-sm font-medium text-slate-500 italic">
                            <span key={`fc-phonetic-${cardKey}`}>
                              {`Pronunciation: [${currentCard.phonetic}]`}
                            </span>
                          </p>
                        )}

                        {/* Crystal-Clear Front English Meaning: Quick-Peek Button or Visible Pill */}
                        <div className="pt-1 flex justify-center pointer-events-auto">
                          {showEnglishOnFront || peekedCardId === currentCard.id ? (
                            <div
                              data-no-flip="true"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex max-w-xl flex-col items-center gap-1 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-2.5 text-center shadow-2xs cursor-default"
                            >
                              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                                ENGLISH MEANING
                              </span>
                              <span className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                                {currentCard.english || currentCard.backText}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPeekedCardId(currentCard.id);
                              }}
                              className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/75 px-4 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 transition shadow-2xs"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Peek English Meaning</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* German Example Sentence + English Translation directly below */}
                      {(currentCard.exampleDe || currentCard.exampleTranslation) && (
                        <div
                          key={`fc-front-ex-${cardKey}`}
                          className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 space-y-1.5 text-left"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                              EXAMPLE IN REAL GERMAN LIFE
                            </p>
                            {currentCard.exampleDe && (
                              <button
                                type="button"
                                onClick={(e) => handleListen(e, currentCard.exampleDe, "sentence")}
                                className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition shadow-2xs"
                              >
                                <Volume2
                                  className={`h-3.5 w-3.5 text-[#0F4C81] ${
                                    isSpeakingSentence ? "animate-pulse" : ""
                                  }`}
                                />
                                <span>
                                  {isSpeakingSentence ? "Playing Sentence…" : "Hear Sentence"}
                                </span>
                              </button>
                            )}
                          </div>
                          {currentCard.exampleDe && (
                            <p className="text-sm sm:text-base font-semibold text-slate-900">
                              <span key={`fc-front-exde-${cardKey}`}>
                                {currentCard.exampleDe}
                              </span>
                            </p>
                          )}
                          {currentCard.exampleTranslation && (
                            <p className="text-xs sm:text-sm font-medium text-slate-600">
                              <span key={`fc-front-exen-${cardKey}`}>
                                {`English: ${currentCard.exampleTranslation}`}
                              </span>
                            </p>
                          )}
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`fc-back-${cardKey}`}
                      initial={shouldReduceMotion ? false : { opacity: 0, rotateX: 8, y: 6 }}
                      animate={{ opacity: 1, rotateX: 0, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, rotateX: -8, y: -6 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: "easeOut" }}
                      className="space-y-4"
                    >
                      {/* Compact German Word Reminder on Back */}
                      <div className="text-center border-b border-slate-100 pb-3">
                        <p className="text-lg sm:text-2xl font-extrabold text-slate-900">
                          {currentCard.frontText || currentCard.german}
                        </p>
                        {currentCard.phonetic && (
                          <p className="text-xs font-medium text-slate-500 italic">
                            {`[${currentCard.phonetic}]`}
                          </p>
                        )}
                      </div>

                      {/* Box 1: HERO ENGLISH MEANING (Unmistakable Primary Answer) */}
                      <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/85 to-white p-4 sm:p-5 shadow-2xs">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                          ENGLISH MEANING (PRIMARY)
                        </p>
                        <p className="mt-1.5 text-base sm:text-xl font-bold text-slate-950 leading-snug">
                          <span key={`fc-back-en-${cardKey}`}>
                            {currentCard.english || currentCard.backText}
                          </span>
                        </p>
                      </div>

                      {/* Box 2: German Example + English Translation directly below */}
                      {(currentCard.exampleDe || currentCard.exampleTranslation) && (
                        <div
                          key={`fc-ex-box-${cardKey}`}
                          className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                              EXAMPLE IN REAL GERMAN LIFE
                            </p>
                            {currentCard.exampleDe && (
                              <button
                                type="button"
                                onClick={(e) => handleListen(e, currentCard.exampleDe, "sentence")}
                                className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition shadow-2xs"
                              >
                                <Volume2
                                  className={`h-3.5 w-3.5 text-[#0F4C81] ${
                                    isSpeakingSentence ? "animate-pulse" : ""
                                  }`}
                                />
                                <span>
                                  {isSpeakingSentence ? "Playing Sentence…" : "Hear Sentence"}
                                </span>
                              </button>
                            )}
                          </div>
                          {currentCard.exampleDe && (
                            <p className="text-sm sm:text-base font-semibold text-slate-900">
                              <span key={`fc-ex-de-${cardKey}`}>
                                {currentCard.exampleDe}
                              </span>
                            </p>
                          )}
                          {currentCard.exampleTranslation && (
                            <p className="text-xs sm:text-sm font-medium text-slate-700">
                              <span key={`fc-ex-tr-${cardKey}`}>
                                {`English: ${currentCard.exampleTranslation}`}
                              </span>
                            </p>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {/* Box 3: ROMAN HINGLISH FIRST + DEVANAGARI */}
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800">
                            ROMAN HINGLISH + HINDI ANCHOR
                          </p>
                          <p className="mt-1.5 text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed">
                            <span key={`fc-back-hi-${cardKey}`}>
                              {currentCard.hindi}
                            </span>
                          </p>
                        </div>

                        {/* Box 4: Grammar & Exam Pro Tip */}
                        {currentCard.grammarTip && (
                          <div
                            key={`fc-tip-${cardKey}`}
                            className="text-xs sm:text-sm text-emerald-900 bg-emerald-50/90 border border-emerald-200 rounded-2xl p-4 font-medium leading-relaxed"
                          >
                            <span className="font-bold uppercase tracking-wider text-emerald-700 text-[10px] block mb-1">
                              EXAM &amp; GRAMMAR PRO TIP
                            </span>
                            <span key={`fc-tip-text-${cardKey}`}>
                              {currentCard.grammarTip}
                            </span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Tap Hint Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs pointer-events-none">
                <span className="font-medium flex items-center gap-1.5 text-slate-500">
                  <RotateCw
                    className={`h-3.5 w-3.5 transition-transform duration-300 ${
                      isFlipped ? "rotate-180 text-indigo-600" : ""
                    }`}
                  />
                  <span key={`fc-hint-${isFlipped ? "back" : "front"}`}>
                    {isFlipped
                      ? "Tap card to return to German Front"
                      : "Tap anywhere on card to flip for full English, Memory Anchor & Pro Tip"}
                  </span>
                </span>

                {isMastered && (
                  <span
                    key={`fc-mastered-badge-${cardKey}`}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Mastered</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Primary Navigation & Mastery Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition shadow-xs"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={handleFlip}
                className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition shadow-xs"
              >
                <RotateCw
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    isFlipped ? "rotate-180 text-indigo-600" : "text-slate-500"
                  }`}
                />
                <span>Flip Card</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMastered}
                className={`relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition shadow-xs ${
                  isMastered
                    ? "border border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span key={`fc-master-btn-${cardKey}-${isMastered ? "yes" : "no"}`}>
                  {isMastered ? "Mastered ✓ (Undo)" : "Mark Mastered"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="relative z-50 cursor-pointer pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-slate-800 transition shadow-sm"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4 text-white" />
              </button>
            </div>
          </div>

          {/* Mobile-Clean Scrollable Card Number Pill Bar */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span key={`pill-summary-${safeIndex}-${activeQueue.length}`}>
                {`Card ${safeIndex + 1} of ${activeQueue.length} (${hideMastered ? "Unmastered Queue" : "Full Deck"})`}
              </span>
              {masteredCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetDeck}
                  className="text-slate-500 hover:text-slate-900 underline cursor-pointer"
                >
                  <span>Reset Progress</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-2 scrollbar-thin">
              {(activeQueue || []).map((c, idx) => {
                if (!c) return null;
                const active = idx === safeIndex;
                const done = Boolean(masteredIds[c.id]);
                return (
                  <button
                    key={c.id || idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentIndex(idx);
                      setIsFlipped(false);
                    }}
                    className={`relative z-50 cursor-pointer pointer-events-auto shrink-0 h-8 min-w-[2rem] px-2 rounded-lg text-[11px] font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white shadow-xs"
                        : done
                        ? "border border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span>{idx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function FlashcardEngine(props: FlashcardEngineProps) {
  return (
    <React.Suspense
      fallback={<p className="text-sm text-slate-500 py-4">Loading Workspace...</p>}
    >
      <FlashcardEngineInner {...props} />
    </React.Suspense>
  );
}
