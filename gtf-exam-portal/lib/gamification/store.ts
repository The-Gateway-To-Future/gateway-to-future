/**
 * Gateway To Future (GTF) — Phase 4 Gamification & Milestone Progression Store
 *
 * Persistence & Sync Architecture:
 *  1. Instant optimistic localStorage mirror (`gtf_gamification_v1_{uid}`) for 0ms mobile UX.
 *  2. Authenticated Cloud Firestore sync at `users/{uid}/gamification/summary` matching strict
 *     schema validation rules (`isValidGamificationSummarySchema`).
 *  3. Real-time CustomEvents (`GTF_GAMIFICATION_EVENT`, `GTF_GAMIFICATION_TOAST_EVENT`) keeping
 *     Navbar Streak/Level Pill, Dashboard Hub Card, Subdivision Mastery Bars, and Celebration
 *     Toasts live-synced without polling.
 */

import { doc, getDoc, setDoc } from "firebase/firestore";
import { loadExamState, type StoredExamState } from "@/lib/client-storage";
import { getFirebaseAuth, getFirebaseFirestore } from "@/lib/firebase";
import {
  resolveProgressUid,
  sanitizeProgressUid,
  updateUserProgress,
  type UserProgress,
} from "@/lib/firebase/progress";
import { computeMistakeRadar, readLocalMistakeDna } from "@/lib/mistake-dna/store";
import { getPreferredLevel } from "@/lib/preferred-level";
import { computePathwayReadiness, resolveActivePathwayTrack } from "@/lib/pathway-readiness";
import {
  DAILY_QUEST_SWEEP_BONUS_XP,
  STUDENT_MILESTONES,
  SUBDIVISION_DISPLAY_META,
  evaluateAllMilestones,
  evaluateCefrTierStatuses,
  evaluateDailyQuests,
  getDailyQuestsForDate,
  getLevelInfoForXp,
  getMasteryRank,
  getWeeklyTierInfo,
  type DailyQuestMetricKey,
  type EvaluatedCefrTierStatus,
  type EvaluatedDailyQuest,
  type EvaluatedMilestone,
  type FitnessRingsSnapshot,
  type GamificationMetricsSnapshot,
  type LevelProgressInfo,
  type MasteryRank,
  type MilestoneCefrLevel,
  type SubdivisionMasteryKey,
  type SubdivisionMasteryStatus,
  type WeeklyTierInfo,
} from "./milestones";

export const GTF_GAMIFICATION_EVENT = "gtf:gamification-updated";
export const GTF_GAMIFICATION_TOAST_EVENT = "gtf:gamification-toast";

const STORAGE_PREFIX = "gtf_gamification_v1_";
const USER_PROGRESS_LOCAL_PREFIX = "gtf_user_progress_";

/**
 * Exact Cloud Firestore document persisted at `users/{uid}/gamification/summary`.
 * Every field is strictly validated & bounded to satisfy `isValidGamificationSummarySchema`.
 */
export interface GamificationSummaryDoc {
  uid: string;
  xp: number;
  level: number;
  weeklyXp: number;
  weekKey: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  streakFreezeAvailable: number;
  lastFreezeUsedDate: string;
  streakFreezeMilestone: number;
  dailyDate: string;
  dailyQuestProgress: Record<string, number>;
  completedDailyQuests: string[];
  dailyBonusClaimed: boolean;
  unlockedMilestones: string[];
  counters: Record<string, number>;
  completedIds: string[];
  subdivisionSignals: Record<string, number>;
  updatedAt: string;
}

export interface GamificationViewModel {
  summary: GamificationSummaryDoc;
  levelInfo: LevelProgressInfo;
  weeklyTier: WeeklyTierInfo;
  dailyQuests: EvaluatedDailyQuest[];
  completedQuestsCount: number;
  dailyGoalPct: number;
  milestones: EvaluatedMilestone[];
  unlockedMilestonesCount: number;
  totalMilestonesCount: number;
  subdivisionMastery: Record<SubdivisionMasteryKey, number>;
  subdivisionRanks: Record<SubdivisionMasteryKey, MasteryRank>;
  subdivisionStatuses: SubdivisionMasteryStatus[];
  cefrTierStatuses: EvaluatedCefrTierStatus[];
  fitnessRings: FitnessRingsSnapshot;
  metrics: GamificationMetricsSnapshot;
}

export interface GamificationToastPayload {
  id: string;
  xpGained: number;
  headline: string;
  subline?: string;
  kind: "xp" | "quest" | "milestone" | "level_up" | "streak_freeze";
  unlockedMilestones?: { id: string; title: string; xpReward: number }[];
  newLevel?: number;
}

export type GamificationEventInput =
  | {
      type: "diagnostic_snapshot";
      correctCount: number;
      totalCount: number;
      goal?: string;
    }
  | {
      type: "mistake_dna_review";
      errorKey: string;
      quality: 1 | 3 | 4 | 5;
    }
  | {
      type: "mistake_dna_sprint_complete";
      correctCount: number;
      totalCount: number;
    }
  | {
      type: "flashcard_mastered";
      cardId: string;
      level?: string;
    }
  | {
      type: "flashcard_deck_completed";
      deckTitle?: string;
      level?: string;
    }
  | {
      type: "hoeren_shadowing";
      level?: string;
      accuracyScore?: number;
    }
  | {
      type: "hoeren_dictation";
      level?: string;
      percent?: number;
    }
  | {
      type: "workbook_graded";
      workbookId: string;
      level?: string;
      module?: string;
      percent: number;
      isHoeren?: boolean;
    }
  | {
      type: "stk_ctest";
      ctestId: string;
      track?: string;
      percent: number;
      passed: boolean;
    }
  | {
      type: "stk_math_sprint";
      solvedQuestionIds: string[];
      track?: string;
      percent: number;
    }
  | {
      type: "exam_module";
      section: "lesen" | "hoeren" | "schreiben" | "sprechen";
      level: string;
      testId?: string;
      score?: number;
    }
  | {
      type: "exam_result";
      level: string;
      testId: string;
      attemptId?: string | null;
      overallPercent: number;
      passed: boolean;
    }
  | {
      type: "bewerbungsmappe_pdf_export";
      targetField?: string;
      germanLevel?: string;
    }
  | {
      type: "pathway_milestone_checked";
      stepId: string;
    };

export function getLocalDateString(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays !== 0) {
    d.setDate(d.getDate() + offsetDays);
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getIsoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.max(
    1,
    Math.min(53, Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)),
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function clampInt(val: unknown, min: number, max: number, fallback = min): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function isValidDateYmd(val: unknown): val is string {
  return (
    typeof val === "string" &&
    val.length === 10 &&
    /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(val)
  );
}

function sanitizeIntMap(
  raw: unknown,
  maxKeys: number,
  maxVal: number,
): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([k]) => typeof k === "string" && k.trim().length > 0 && k.length <= 64)
    .slice(0, maxKeys);
  const out: Record<string, number> = {};
  for (const [k, v] of entries) {
    out[k] = clampInt(v, 0, maxVal, 0);
  }
  return out;
}

function sanitizeStringList(raw: unknown, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed.length > 0 && trimmed.length <= 100) {
        unique.add(trimmed);
      }
    }
    if (unique.size >= maxLen) break;
  }
  return Array.from(unique);
}

function readCachedUserProgress(uid: string): UserProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      `${USER_PROGRESS_LOCAL_PREFIX}${sanitizeProgressUid(uid)}`,
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      uid: sanitizeProgressUid(parsed.uid || uid),
      completedSteps: Array.isArray(parsed.completedSteps) ? parsed.completedSteps : [],
      masteredFlashcards: Array.isArray(parsed.masteredFlashcards)
        ? parsed.masteredFlashcards
        : [],
      lastLoginDate:
        typeof parsed.lastLoginDate === "string"
          ? parsed.lastLoginDate
          : getLocalDateString(0),
      currentStreak: clampInt(parsed.currentStreak, 1, 10000, 1),
    };
  } catch {
    return null;
  }
}

export function createDefaultGamificationSummary(rawUid: string): GamificationSummaryDoc {
  const safeUid = sanitizeProgressUid(rawUid);
  const today = getLocalDateString(0);
  const weekKey = getIsoWeekKey();
  const cachedProg = readCachedUserProgress(safeUid);
  const initialStreak = clampInt(cachedProg?.currentStreak, 1, 10000, 1);

  return {
    uid: safeUid,
    xp: 0,
    level: 1,
    weeklyXp: 0,
    weekKey,
    currentStreak: initialStreak,
    longestStreak: initialStreak,
    lastActiveDate: today,
    streakFreezeAvailable: initialStreak >= 3 ? 1 : 0,
    lastFreezeUsedDate: "",
    streakFreezeMilestone: initialStreak >= 3 ? Math.floor(initialStreak / 3) : 0,
    dailyDate: today,
    dailyQuestProgress: {},
    completedDailyQuests: [],
    dailyBonusClaimed: false,
    unlockedMilestones: [],
    counters: {},
    completedIds: [],
    subdivisionSignals: {},
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Normalizes any partial/remote/local object into a 100% schema-valid `GamificationSummaryDoc`,
 * rolling over daily quests on new days, rolling over `weeklyXp` on new ISO weeks, and
 * applying earned Streak Freeze protection if the student missed exactly 1 calendar day.
 */
export function normalizeGamificationDoc(
  raw: Partial<GamificationSummaryDoc> | null | undefined,
  rawUid: string,
): { doc: GamificationSummaryDoc; usedStreakFreeze: boolean } {
  const safeUid = sanitizeProgressUid(rawUid);
  const fallback = createDefaultGamificationSummary(safeUid);
  if (!raw || typeof raw !== "object") {
    return { doc: fallback, usedStreakFreeze: false };
  }

  const today = getLocalDateString(0);
  const yesterday = getLocalDateString(-1);
  const twoDaysAgo = getLocalDateString(-2);
  const currentWeek = getIsoWeekKey();

  const xp = clampInt(raw.xp, 0, 1_000_000, 0);
  const level = getLevelInfoForXp(xp).level;

  const rawWeekKey =
    typeof raw.weekKey === "string" && /^[0-9]{4}-W[0-9]{2}$/.test(raw.weekKey)
      ? raw.weekKey
      : currentWeek;
  const weeklyXp = rawWeekKey === currentWeek ? clampInt(raw.weeklyXp, 0, 100_000, 0) : 0;

  let currentStreak = clampInt(raw.currentStreak, 0, 10_000, fallback.currentStreak);
  let longestStreak = Math.max(
    currentStreak,
    clampInt(raw.longestStreak, 0, 10_000, currentStreak),
  );
  let lastActiveDate = isValidDateYmd(raw.lastActiveDate) ? raw.lastActiveDate : today;
  let streakFreezeAvailable = clampInt(raw.streakFreezeAvailable, 0, 1, 0);
  let lastFreezeUsedDate = isValidDateYmd(raw.lastFreezeUsedDate)
    ? raw.lastFreezeUsedDate
    : "";
  let streakFreezeMilestone = clampInt(raw.streakFreezeMilestone, 0, 10_000, 0);
  let usedStreakFreeze = false;

  // Check calendar gap since lastActiveDate
  if (lastActiveDate < yesterday) {
    if (lastActiveDate === twoDaysAgo && streakFreezeAvailable >= 1) {
      // Missed exactly yesterday -> consume earned Streak Freeze automatically!
      streakFreezeAvailable = 0;
      lastFreezeUsedDate = yesterday;
      lastActiveDate = yesterday;
      usedStreakFreeze = true;
    } else {
      // Missed >1 day without freeze -> streak resets to 1 on return
      currentStreak = 1;
      lastActiveDate = today;
    }
  }

  // Sync floor with existing UserProgress streak if higher
  const cachedProg = readCachedUserProgress(safeUid);
  if (cachedProg && cachedProg.currentStreak > currentStreak && lastActiveDate === today) {
    currentStreak = clampInt(cachedProg.currentStreak, 1, 10_000, currentStreak);
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  // Grant 1 earned Streak Freeze every 3-day streak milestone (max 1 held at a time)
  const milestoneBucket = Math.floor(currentStreak / 3);
  if (currentStreak >= 3 && streakFreezeAvailable === 0 && milestoneBucket > streakFreezeMilestone) {
    streakFreezeAvailable = 1;
    streakFreezeMilestone = milestoneBucket;
  }

  const rawDailyDate = isValidDateYmd(raw.dailyDate) ? raw.dailyDate : today;
  const isSameDay = rawDailyDate === today;

  const docObj: GamificationSummaryDoc = {
    uid: safeUid,
    xp,
    level,
    weeklyXp,
    weekKey: currentWeek,
    currentStreak: Math.max(1, currentStreak),
    longestStreak: Math.max(1, longestStreak),
    lastActiveDate,
    streakFreezeAvailable,
    lastFreezeUsedDate,
    streakFreezeMilestone,
    dailyDate: today,
    dailyQuestProgress: isSameDay
      ? sanitizeIntMap(raw.dailyQuestProgress, 25, 1000)
      : {},
    completedDailyQuests: isSameDay
      ? sanitizeStringList(raw.completedDailyQuests, 10)
      : [],
    dailyBonusClaimed: isSameDay ? Boolean(raw.dailyBonusClaimed) : false,
    unlockedMilestones: sanitizeStringList(raw.unlockedMilestones, 100),
    counters: sanitizeIntMap(raw.counters, 50, 100_000),
    completedIds: sanitizeStringList(raw.completedIds, 500),
    subdivisionSignals: sanitizeIntMap(raw.subdivisionSignals, 50, 1000),
    updatedAt:
      typeof raw.updatedAt === "string" && raw.updatedAt.length >= 19
        ? raw.updatedAt
        : new Date().toISOString(),
  };

  return { doc: docObj, usedStreakFreeze };
}

function getStorageKey(uid: string): string {
  return `${STORAGE_PREFIX}${sanitizeProgressUid(uid)}`;
}

export function readLocalGamification(uid: string): GamificationSummaryDoc {
  const safeUid = sanitizeProgressUid(uid);
  if (typeof window === "undefined") {
    return createDefaultGamificationSummary(safeUid);
  }
  try {
    const raw = window.localStorage.getItem(getStorageKey(safeUid));
    if (!raw) return createDefaultGamificationSummary(safeUid);
    const parsed = JSON.parse(raw) as Partial<GamificationSummaryDoc>;
    return normalizeGamificationDoc(parsed, safeUid).doc;
  } catch {
    return createDefaultGamificationSummary(safeUid);
  }
}

function writeLocalGamification(summary: GamificationSummaryDoc): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getStorageKey(summary.uid), JSON.stringify(summary));
  } catch {
    // ignore storage quota errors
  }
}

function emitGamificationUpdate(view: GamificationViewModel): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent<GamificationViewModel>(GTF_GAMIFICATION_EVENT, { detail: view }),
    );
  } catch {
    // ignore
  }
}

export function emitGamificationToast(payload: GamificationToastPayload): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent<GamificationToastPayload>(GTF_GAMIFICATION_TOAST_EVENT, {
        detail: payload,
      }),
    );
  } catch {
    // ignore
  }
}

function canWriteFirestore(safeUid: string): boolean {
  if (typeof window === "undefined") return false;
  if (!safeUid || safeUid === "gtf-guest-candidate" || safeUid === "guest") return false;
  try {
    const fbUser = getFirebaseAuth().currentUser;
    return Boolean(fbUser && fbUser.uid === safeUid);
  } catch {
    return false;
  }
}

async function persistSummaryToFirestore(summary: GamificationSummaryDoc): Promise<boolean> {
  if (!canWriteFirestore(summary.uid)) return false;
  try {
    const db = getFirebaseFirestore();
    const ref = doc(db, "users", summary.uid, "gamification", "summary");
    const cleanPayload: GamificationSummaryDoc = {
      ...summary,
      xp: clampInt(summary.xp, 0, 1_000_000, 0),
      level: clampInt(summary.level, 1, 50, 1),
      weeklyXp: clampInt(summary.weeklyXp, 0, 100_000, 0),
      currentStreak: clampInt(summary.currentStreak, 0, 10_000, 1),
      longestStreak: clampInt(summary.longestStreak, 0, 10_000, 1),
      streakFreezeAvailable: clampInt(summary.streakFreezeAvailable, 0, 1, 0),
      streakFreezeMilestone: clampInt(summary.streakFreezeMilestone, 0, 10_000, 0),
      dailyQuestProgress: sanitizeIntMap(summary.dailyQuestProgress, 25, 1000),
      completedDailyQuests: sanitizeStringList(summary.completedDailyQuests, 10),
      unlockedMilestones: sanitizeStringList(summary.unlockedMilestones, 100),
      counters: sanitizeIntMap(summary.counters, 50, 100_000),
      completedIds: sanitizeStringList(summary.completedIds, 500),
      subdivisionSignals: sanitizeIntMap(summary.subdivisionSignals, 50, 1000),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, cleanPayload);
    return true;
  } catch (err) {
    console.warn("[gtf gamification] Cloud sync deferred to local cache:", err);
    return false;
  }
}

function mergeSummaries(
  local: GamificationSummaryDoc,
  remote: Partial<GamificationSummaryDoc>,
  uid: string,
): GamificationSummaryDoc {
  const normRemote = normalizeGamificationDoc(remote, uid).doc;
  const mergedCounters: Record<string, number> = { ...normRemote.counters };
  for (const [k, v] of Object.entries(local.counters)) {
    mergedCounters[k] = Math.max(mergedCounters[k] || 0, v);
  }

  const mergedSignals: Record<string, number> = { ...normRemote.subdivisionSignals };
  for (const [k, v] of Object.entries(local.subdivisionSignals)) {
    mergedSignals[k] = Math.max(mergedSignals[k] || 0, v);
  }

  const sameDaily = local.dailyDate === normRemote.dailyDate;
  const mergedDailyProgress: Record<string, number> = {
    ...(sameDaily ? normRemote.dailyQuestProgress : {}),
  };
  for (const [k, v] of Object.entries(local.dailyQuestProgress)) {
    mergedDailyProgress[k] = Math.max(mergedDailyProgress[k] || 0, v);
  }

  const xp = Math.max(local.xp, normRemote.xp);
  const mergedRaw: Partial<GamificationSummaryDoc> = {
    uid: sanitizeProgressUid(uid),
    xp,
    level: getLevelInfoForXp(xp).level,
    weeklyXp:
      local.weekKey === normRemote.weekKey
        ? Math.max(local.weeklyXp, normRemote.weeklyXp)
        : local.weeklyXp,
    weekKey: local.weekKey,
    currentStreak: Math.max(local.currentStreak, normRemote.currentStreak),
    longestStreak: Math.max(local.longestStreak, normRemote.longestStreak),
    lastActiveDate:
      local.lastActiveDate >= normRemote.lastActiveDate
        ? local.lastActiveDate
        : normRemote.lastActiveDate,
    streakFreezeAvailable: Math.max(
      local.streakFreezeAvailable,
      normRemote.streakFreezeAvailable,
    ),
    lastFreezeUsedDate: local.lastFreezeUsedDate || normRemote.lastFreezeUsedDate,
    streakFreezeMilestone: Math.max(
      local.streakFreezeMilestone,
      normRemote.streakFreezeMilestone,
    ),
    dailyDate: local.dailyDate,
    dailyQuestProgress: mergedDailyProgress,
    completedDailyQuests: Array.from(
      new Set([
        ...local.completedDailyQuests,
        ...(sameDaily ? normRemote.completedDailyQuests : []),
      ]),
    ),
    dailyBonusClaimed:
      local.dailyBonusClaimed || (sameDaily && normRemote.dailyBonusClaimed),
    unlockedMilestones: Array.from(
      new Set([...local.unlockedMilestones, ...normRemote.unlockedMilestones]),
    ),
    counters: mergedCounters,
    completedIds: Array.from(new Set([...local.completedIds, ...normRemote.completedIds])),
    subdivisionSignals: mergedSignals,
    updatedAt: new Date().toISOString(),
  };

  return normalizeGamificationDoc(mergedRaw, uid).doc;
}

/**
 * Computes live 0–100% Subdivision Mastery across all Academy A1–B2 modules,
 * Studienkolleg tracks, Mistake-DNA, Pathways, and Ausbildung OS.
 */
export function computeSubdivisionMasteryMap(params: {
  summary: GamificationSummaryDoc;
  progress: UserProgress | null;
  examStates: Partial<Record<"a1" | "a2" | "b1" | "b2" | "c1", StoredExamState | null>>;
  stkExamStates: Partial<Record<"m_kurs" | "t_kurs" | "w_kurs" | "g_kurs", StoredExamState | null>>;
  mistakeTrackedCount: number;
  mistakeMasteredCount: number;
  mistakeAvgHealth: number;
  pathwayReadinessScore: number;
  verifiedDossierCount: number;
}): Record<SubdivisionMasteryKey, number> {
  const { summary, progress, examStates, stkExamStates } = params;
  const sig = summary.subdivisionSignals || {};
  const completedSteps = new Set(progress?.completedSteps || []);
  const masteredCards = progress?.masteredFlashcards || [];
  const totalCards = masteredCards.length;

  const clampPct = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

  const computeAcademyLevel = (lvl: "a1" | "a2" | "b1" | "b2" | "c1") => {
    const upper = lvl.toUpperCase();
    const step1Bonus = completedSteps.has(`${upper}-Step1`) ? 45 : 0;
    const step2Bonus = completedSteps.has(`${upper}-Step2`) ? 35 : 0;
    const step3Bonus = completedSteps.has(`${upper}-Step3`) ? 35 : 0;

    // 01 Vocabulary
    const levelCardMatches = masteredCards.filter((id) =>
      id.toLowerCase().startsWith(`${lvl}-`) || id.toLowerCase().includes(`_${lvl}_`),
    ).length;
    const vocabSignal = (sig[`vocab_${lvl}`] || 0) * 4;
    const generalCardShare = lvl === "a1" ? Math.min(30, totalCards) : Math.min(20, Math.floor(totalCards / 3));
    const m01 = clampPct(step1Bonus + levelCardMatches * 3 + vocabSignal + generalCardShare);

    // 02 Grammar
    const grammarSignal = (sig[`grammar_${lvl}`] || 0) * 24;
    const m02 = clampPct(step2Bonus + grammarSignal);

    // 03 Hören & Lesen Lab
    const hoerenLabSignal = (sig[`hoeren_${lvl}`] || 0) * 22;
    const ex = examStates[lvl];
    const examListeningReadingBonus = ex
      ? Math.min(35, (Object.keys(ex.hoerenAnswers || {}).length + Object.keys(ex.lesenAnswers || {}).length) * 3)
      : 0;
    const m03 = clampPct(step3Bonus + hoerenLabSignal + examListeningReadingBonus);

    // 04 Modelltests
    const examSignal = (sig[`exam_${lvl}`] || 0) * 25;
    let examStateScore = 0;
    if (ex) {
      if (Object.keys(ex.lesenAnswers || {}).length > 0) examStateScore += 20;
      if (Object.keys(ex.hoerenAnswers || {}).length > 0) examStateScore += 20;
      if (Object.keys(ex.schreibenEvaluations || {}).length > 0) examStateScore += 25;
      if (Object.keys(ex.sprechenEvaluations || {}).length > 0) examStateScore += 25;
    }
    const m04 = clampPct(Math.max(examSignal, examStateScore));

    const rollup = clampPct((m01 + m02 + m03 + m04) / 4);
    return { m01, m02, m03, m04, rollup };
  };

  const a1 = computeAcademyLevel("a1");
  const a2 = computeAcademyLevel("a2");
  const b1 = computeAcademyLevel("b1");
  const b2 = computeAcademyLevel("b2");
  const c1 = computeAcademyLevel("c1");

  const ctestsDone = summary.completedIds.filter((id) => id.startsWith("ctest:")).length;
  const mathDone = summary.completedIds.filter((id) => id.startsWith("math:")).length;
  const stkBaseDrillPct = Math.round((ctestsDone / 6) * 40 + (mathDone / 18) * 40);

  const computeStkTrack = (trk: "m_kurs" | "t_kurs" | "w_kurs" | "g_kurs") => {
    const trkSig = (sig[`stk_${trk}`] || 0) * 18;
    const stkEx = stkExamStates[trk];
    const exBonus = stkEx
      ? Math.min(
          35,
          (Object.keys(stkEx.lesenAnswers || {}).length +
            Object.keys(stkEx.hoerenAnswers || {}).length) *
            4,
        )
      : 0;
    return clampPct(stkBaseDrillPct * 0.65 + trkSig + exBonus);
  };

  const stkM = computeStkTrack("m_kurs");
  const stkT = computeStkTrack("t_kurs");
  const stkW = computeStkTrack("w_kurs");
  const stkG = computeStkTrack("g_kurs");

  const mistakeDnaPct =
    params.mistakeTrackedCount > 0 || (summary.counters.mistakeReviews || 0) > 0
      ? clampPct(
          params.mistakeAvgHealth * 0.45 +
            Math.min(35, params.mistakeMasteredCount * 8) +
            Math.min(20, (summary.counters.mistakeReviews || 0) * 2),
        )
      : clampPct((summary.counters.diagnosticsCompleted || 0) * 15);

  const pathwaysPct = clampPct(params.pathwayReadinessScore);

  const ausbildungDocs = [
    "AUSBILDUNG_OS_DOC_PASSPORT",
    "AUSBILDUNG_OS_DOC_SCHOOL_10_12",
    "AUSBILDUNG_OS_DOC_LANGUAGE_B1_B2",
    "AUSBILDUNG_OS_DOC_ANERKENNUNG",
  ].filter((id) => completedSteps.has(id)).length;
  const pdfBonus = (summary.counters.pdfExports || 0) > 0 ? 35 : 0;
  const ausbildungOsPct = clampPct((ausbildungDocs / 4) * 65 + pdfBonus);

  const divisionAcademy = clampPct(
    Math.max(
      (a1.rollup + a2.rollup + b1.rollup + b2.rollup + c1.rollup) / 5,
      Math.max(a1.rollup, a2.rollup, b1.rollup, b2.rollup, c1.rollup) * 0.75,
    ),
  );
  const divisionStk = clampPct(
    Math.max((stkM + stkT + stkW + stkG) / 4, stkBaseDrillPct),
  );
  const divisionPflege = clampPct(b2.rollup * 0.7 + (ausbildungDocs / 4) * 30);

  return {
    "division:academy": divisionAcademy,
    "division:studienkolleg": divisionStk,
    "division:pflege": divisionPflege,
    "academy:a1": a1.rollup,
    "academy:a1:01-vocabulary": a1.m01,
    "academy:a1:02-grammar": a1.m02,
    "academy:a1:03-hoeren-lesen": a1.m03,
    "academy:a1:04-modelltests": a1.m04,
    "academy:a2": a2.rollup,
    "academy:a2:01-vocabulary": a2.m01,
    "academy:a2:02-grammar": a2.m02,
    "academy:a2:03-hoeren-lesen": a2.m03,
    "academy:a2:04-modelltests": a2.m04,
    "academy:b1": b1.rollup,
    "academy:b1:01-vocabulary": b1.m01,
    "academy:b1:02-grammar": b1.m02,
    "academy:b1:03-hoeren-lesen": b1.m03,
    "academy:b1:04-modelltests": b1.m04,
    "academy:b2": b2.rollup,
    "academy:b2:01-vocabulary": b2.m01,
    "academy:b2:02-grammar": b2.m02,
    "academy:b2:03-hoeren-lesen": b2.m03,
    "academy:b2:04-modelltests": b2.m04,
    "academy:c1": c1.rollup,
    "academy:c1:01-vocabulary": c1.m01,
    "academy:c1:02-grammar": c1.m02,
    "academy:c1:03-hoeren-lesen": c1.m03,
    "academy:c1:04-modelltests": c1.m04,
    "stk:m_kurs": stkM,
    "stk:t_kurs": stkT,
    "stk:w_kurs": stkW,
    "stk:g_kurs": stkG,
    "mistake-dna": mistakeDnaPct,
    pathways: pathwaysPct,
    "ausbildung-os": ausbildungOsPct,
  };
}

/**
 * Builds the full synchronous `GamificationViewModel` from local caches + summary doc.
 */
export function buildGamificationViewModel(
  summaryInput: GamificationSummaryDoc,
  userCourse?: string,
): GamificationViewModel {
  const uid = summaryInput.uid;
  const progress = readCachedUserProgress(uid);
  const completedSteps = progress?.completedSteps || [];
  const masteredFlashcardsCount = progress?.masteredFlashcards?.length || 0;

  const dnaRecords = typeof window !== "undefined" ? readLocalMistakeDna(uid) : [];
  const radar = computeMistakeRadar(dnaRecords);
  const mistakeAvgHealth =
    radar.axes.reduce((s, a) => s + a.healthScore, 0) / Math.max(1, radar.axes.length);

  const examStates: Partial<Record<"a1" | "a2" | "b1" | "b2" | "c1", StoredExamState | null>> =
    typeof window !== "undefined"
      ? {
          a1: loadExamState("a1"),
          a2: loadExamState("a2"),
          b1: loadExamState("b1"),
          b2: loadExamState("b2"),
          c1: loadExamState("c1"),
        }
      : {};

  const stkExamStates: Partial<
    Record<"m_kurs" | "t_kurs" | "w_kurs" | "g_kurs", StoredExamState | null>
  > =
    typeof window !== "undefined"
      ? {
          m_kurs: loadExamState("m_kurs"),
          t_kurs: loadExamState("t_kurs"),
          w_kurs: loadExamState("w_kurs"),
          g_kurs: loadExamState("g_kurs"),
        }
      : {};

  const trackId = resolveActivePathwayTrack(completedSteps, userCourse);
  const pathway = computePathwayReadiness({
    trackId,
    completedSteps,
    masteredFlashcardsCount,
    currentStreak: summaryInput.currentStreak,
    mistakeRadar: radar,
    examStates,
  });

  let examLevelsAttemptedCount = 0;
  for (const lvl of ["a1", "a2", "b1", "b2", "c1"] as const) {
    const st = examStates[lvl];
    if (!st) continue;
    if (
      Object.keys(st.lesenAnswers || {}).length +
        Object.keys(st.hoerenAnswers || {}).length +
        Object.keys(st.schreibenEvaluations || {}).length +
        Object.keys(st.sprechenEvaluations || {}).length >
      0
    ) {
      examLevelsAttemptedCount += 1;
    }
  }

  const subdivisionMastery = computeSubdivisionMasteryMap({
    summary: summaryInput,
    progress,
    examStates,
    stkExamStates,
    mistakeTrackedCount: radar.totalTrackedPatterns,
    mistakeMasteredCount: radar.masteredCount,
    mistakeAvgHealth,
    pathwayReadinessScore: pathway.totalScore,
    verifiedDossierCount: pathway.pillars.regulatoryDossier.completed,
  });

  const subdivisionRanks = {} as Record<SubdivisionMasteryKey, MasteryRank>;
  for (const [k, pct] of Object.entries(subdivisionMastery) as [
    SubdivisionMasteryKey,
    number,
  ][]) {
    subdivisionRanks[k] = getMasteryRank(pct);
  }

  const metrics: GamificationMetricsSnapshot = {
    xp: summaryInput.xp,
    level: summaryInput.level,
    currentStreak: summaryInput.currentStreak,
    longestStreak: summaryInput.longestStreak,
    streakFreezeAvailable: summaryInput.streakFreezeAvailable,
    masteredFlashcardsCount,
    completedSteps,
    mistakeTrackedCount: radar.totalTrackedPatterns,
    mistakeMasteredCount: radar.masteredCount,
    mistakeDueCount: radar.dueNowCount,
    mistakeAvgHealth,
    pathwayReadinessScore: pathway.totalScore,
    verifiedDossierCount: pathway.pillars.regulatoryDossier.completed,
    examLevelsAttemptedCount,
    subdivisionMastery,
    counters: summaryInput.counters,
    completedIds: summaryInput.completedIds,
  };

  const milestones = evaluateAllMilestones(metrics, summaryInput.unlockedMilestones);
  const unlockedMilestonesCount = milestones.filter((m) => m.unlocked).length;

  const dailyQuests = evaluateDailyQuests(
    summaryInput.dailyDate,
    summaryInput.dailyQuestProgress,
    summaryInput.completedDailyQuests,
  );
  const completedQuestsCount = dailyQuests.filter((q) => q.completed).length;
  const dailyGoalPct = Math.round((completedQuestsCount / Math.max(1, dailyQuests.length)) * 100);

  const subdivisionStatuses: SubdivisionMasteryStatus[] = SUBDIVISION_DISPLAY_META.map(
    (meta) => {
      const percent = subdivisionMastery[meta.key] ?? 0;
      return {
        ...meta,
        percent,
        rank: subdivisionRanks[meta.key] ?? "Starter",
      };
    },
  );

  const cefrTierStatuses = evaluateCefrTierStatuses(
    subdivisionMastery,
    summaryInput.unlockedMilestones,
  );

  const normCourse = (userCourse || "").toLowerCase().trim();
  // The student's remembered Academy level (gtf_preferred_level) wins over the profile course.
  const explicitCefr: MilestoneCefrLevel | null =
    getPreferredLevel() ||
    (normCourse === "a1" ||
    normCourse === "a2" ||
    normCourse === "b1" ||
    normCourse === "b2" ||
    normCourse === "c1"
      ? normCourse
      : null);

  const activeTierStatus =
    (explicitCefr && cefrTierStatuses.find((c) => c.level === explicitCefr)) ||
    [...cefrTierStatuses]
      .reverse()
      .find((c) => c.masteryPct >= 10 && c.masteryPct < 95) ||
    [...cefrTierStatuses].sort((a, b) => b.masteryPct - a.masteryPct)[0] ||
    cefrTierStatuses[2];

  const streakPulse = Math.min(25, Math.max(5, summaryInput.currentStreak * 6));
  const dailyHabitPct =
    completedQuestsCount >= dailyQuests.length
      ? 100
      : Math.min(
          98,
          Math.round((completedQuestsCount / Math.max(1, dailyQuests.length)) * 75 + streakPulse),
        );

  const examPassBoost = Math.min(12, (summaryInput.counters.examsPassed || 0) * 8);
  const examCareerReadinessPct = Math.max(
    0,
    Math.min(100, Math.round(pathway.totalScore + examPassBoost)),
  );

  const fitnessRings: FitnessRingsSnapshot = {
    dailyHabitPct,
    dailyHabitDetail: `${completedQuestsCount}/${dailyQuests.length} Quests · ${summaryInput.currentStreak}d Streak`,
    levelMasteryPct: activeTierStatus.masteryPct,
    levelMasteryLabel: activeTierStatus.currentTierTitle,
    levelMasteryDetail: `${activeTierStatus.upperLabel} ${activeTierStatus.themeDe} · ${activeTierStatus.unlockedStepsCount}/4 Tiers`,
    activeCefrLevel: activeTierStatus.level,
    examCareerReadinessPct,
    examCareerDetail: `${pathway.totalScore}/100 Pathway · ${pathway.pillars.regulatoryDossier.completed}/8 Docs`,
  };

  return {
    summary: summaryInput,
    levelInfo: getLevelInfoForXp(summaryInput.xp),
    weeklyTier: getWeeklyTierInfo(summaryInput.weeklyXp),
    dailyQuests,
    completedQuestsCount,
    dailyGoalPct,
    milestones,
    unlockedMilestonesCount,
    totalMilestonesCount: STUDENT_MILESTONES.length,
    subdivisionMastery,
    subdivisionRanks,
    subdivisionStatuses,
    cefrTierStatuses,
    fitnessRings,
    metrics,
  };
}

/**
 * Instant synchronous read of the local GamificationViewModel for 0ms initial UI paint.
 */
export function getLocalGamificationView(
  rawUid?: string | null,
  userCourse?: string,
): GamificationViewModel {
  const safeUid = sanitizeProgressUid(rawUid || resolveProgressUid());
  const localDoc = readLocalGamification(safeUid);
  return buildGamificationViewModel(localDoc, userCourse);
}

/**
 * Hydrates GamificationSummaryDoc from Cloud Firestore (`users/{uid}/gamification/summary`),
 * merges with local optimistic state, backfills any already-satisfied milestones without
 * losing progress, and emits an updated ViewModel.
 */
export async function loadGamificationView(
  rawUid?: string | null,
  userCourse?: string,
): Promise<{ view: GamificationViewModel; syncedFromCloud: boolean }> {
  const safeUid = sanitizeProgressUid(rawUid || resolveProgressUid());
  const { doc: localNorm, usedStreakFreeze } = normalizeGamificationDoc(
    readLocalGamification(safeUid),
    safeUid,
  );

  let merged = localNorm;
  let syncedFromCloud = false;

  if (canWriteFirestore(safeUid)) {
    try {
      const db = getFirebaseFirestore();
      const ref = doc(db, "users", safeUid, "gamification", "summary");
      const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000));
      const snap = await Promise.race([getDoc(ref), timeout]);
      if (snap && snap.exists()) {
        merged = mergeSummaries(localNorm, snap.data() as Partial<GamificationSummaryDoc>, safeUid);
        syncedFromCloud = true;
      } else if (snap) {
        // Seed initial cloud summary doc
        syncedFromCloud = await persistSummaryToFirestore(merged);
      }
    } catch {
      syncedFromCloud = false;
    }
  }

  // Reconcile passively satisfied milestones (e.g. from pre-Phase-4 progress)
  const initialView = buildGamificationViewModel(merged, userCourse);
  const newlyAutoUnlocked = initialView.milestones.filter(
    (m) => m.unlocked && !merged.unlockedMilestones.includes(m.id),
  );

  if (newlyAutoUnlocked.length > 0 || usedStreakFreeze) {
    // Milestones that were already earned under a legacy Phase-4 ID are recorded WITHOUT re-awarding XP.
    const bonusXp = newlyAutoUnlocked.reduce(
      (acc, m) =>
        m.legacyAliasId && merged.unlockedMilestones.includes(m.legacyAliasId)
          ? acc
          : acc + m.xpReward,
      0,
    );
    const nextXp = clampInt(merged.xp + bonusXp, 0, 1_000_000, merged.xp);
    merged = {
      ...merged,
      xp: nextXp,
      level: getLevelInfoForXp(nextXp).level,
      weeklyXp: clampInt(merged.weeklyXp + bonusXp, 0, 100_000, merged.weeklyXp),
      unlockedMilestones: sanitizeStringList(
        [...merged.unlockedMilestones, ...newlyAutoUnlocked.map((m) => m.id)],
        100,
      ),
      updatedAt: new Date().toISOString(),
    };
    writeLocalGamification(merged);
    if (canWriteFirestore(safeUid)) {
      void persistSummaryToFirestore(merged);
    }
    if (usedStreakFreeze) {
      emitGamificationToast({
        id: `freeze-${Date.now()}`,
        xpGained: 0,
        headline: "Streak Freeze Activated!",
        subline: `Protected your ${merged.currentStreak}-day study streak.`,
        kind: "streak_freeze",
      });
    }
    const updatedView = buildGamificationViewModel(merged, userCourse);
    emitGamificationUpdate(updatedView);
    return { view: updatedView, syncedFromCloud };
  }

  writeLocalGamification(merged);
  emitGamificationUpdate(initialView);
  return { view: initialView, syncedFromCloud };
}

function normalizeCefrBucket(raw?: string | null): "a1" | "a2" | "b1" | "b2" | "c1" | null {
  const clean = (raw || "").toLowerCase().trim();
  if (clean.startsWith("a1")) return "a1";
  if (clean.startsWith("a2")) return "a2";
  if (clean.startsWith("b1")) return "b1";
  if (clean.startsWith("c1") || clean.includes("oberstufe") || clean.includes("hochschule")) {
    return "c1";
  }
  if (clean.startsWith("b2") || clean.includes("pflege") || clean.includes("medizin")) {
    return "b2";
  }
  return null;
}

/**
 * Core Event Reducer: Awards XP, advances Daily Streak (with Streak Freeze earning),
 * increments Daily Quests (+75 XP Sweep Bonus), unlocks newly completed Milestones,
 * persists optimistically to localStorage + Cloud Firestore, and fires celebration toast.
 */
export async function recordGamificationEvent(
  rawUid: string | null | undefined,
  event: GamificationEventInput,
): Promise<GamificationViewModel> {
  const safeUid = sanitizeProgressUid(rawUid || resolveProgressUid());
  const today = getLocalDateString(0);
  const yesterday = getLocalDateString(-1);

  const prev = normalizeGamificationDoc(readLocalGamification(safeUid), safeUid).doc;
  const prevLevel = prev.level;

  let baseXpGain = 0;
  let toastHeadline = "";
  let suppressMinorToast = false;

  const nextCounters: Record<string, number> = { ...prev.counters };
  const nextSignals: Record<string, number> = { ...prev.subdivisionSignals };
  const nextCompletedIds = new Set<string>(prev.completedIds);
  const questIncrements: Partial<Record<DailyQuestMetricKey, number>> = {};

  const bumpCounter = (key: string, delta = 1) => {
    nextCounters[key] = clampInt((nextCounters[key] || 0) + delta, 0, 100_000, 0);
  };
  const bumpSignal = (key: string, delta = 1) => {
    nextSignals[key] = clampInt((nextSignals[key] || 0) + delta, 0, 1000, 0);
  };
  const bumpQuest = (key: DailyQuestMetricKey, delta = 1) => {
    questIncrements[key] = (questIncrements[key] || 0) + delta;
  };

  switch (event.type) {
    case "diagnostic_snapshot": {
      const isFirst = (prev.counters.diagnosticsCompleted || 0) === 0;
      bumpCounter("diagnosticsCompleted", 1);
      bumpQuest("diagnostic_runs", 1);
      baseXpGain = isFirst ? 30 : 15;
      toastHeadline = `Readiness Snapshot Calibrated (${event.correctCount}/${event.totalCount})`;
      break;
    }

    case "mistake_dna_review": {
      bumpCounter("mistakeReviews", 1);
      bumpQuest("mistake_reviews", 1);
      baseXpGain = event.quality >= 4 ? 14 : 10;
      toastHeadline = "Mistake-DNA Trap Reviewed";
      // Suppress per-card toast inside rapid 8-card sprint unless every 4th review or unlock
      suppressMinorToast = (nextCounters.mistakeReviews || 0) % 4 !== 0;
      break;
    }

    case "mistake_dna_sprint_complete": {
      bumpCounter("mistakeSprintsCompleted", 1);
      baseXpGain = 35;
      toastHeadline = `Mistake-DNA Sprint Complete (${event.correctCount}/${event.totalCount})`;
      break;
    }

    case "flashcard_mastered": {
      const cardMarker = `fc:${event.cardId}`;
      const isNewCard = !nextCompletedIds.has(cardMarker);
      if (isNewCard) {
        nextCompletedIds.add(cardMarker);
      }
      bumpCounter("flashcardsReviewed", 1);
      bumpQuest("flashcards_mastered", 1);
      const lvl = normalizeCefrBucket(event.level);
      if (lvl) bumpSignal(`vocab_${lvl}`, 1);
      baseXpGain = isNewCard ? 6 : 2;
      toastHeadline = `${nextCounters.flashcardsReviewed} Flashcards Reviewed`;
      suppressMinorToast = (nextCounters.flashcardsReviewed || 0) % 5 !== 0;
      break;
    }

    case "flashcard_deck_completed": {
      bumpCounter("flashcardDecksCompleted", 1);
      const lvl = normalizeCefrBucket(event.level);
      if (lvl) bumpSignal(`vocab_${lvl}`, 5);
      baseXpGain = 45;
      toastHeadline = event.deckTitle
        ? `Deck Mastered: ${event.deckTitle.slice(0, 32)}`
        : "Vocabulary Deck Mastered!";
      break;
    }

    case "hoeren_shadowing": {
      bumpCounter("shadowingCompleted", 1);
      bumpQuest("hoeren_labs", 1);
      const lvl = normalizeCefrBucket(event.level) || "b1";
      bumpSignal(`hoeren_${lvl}`, 1);
      baseXpGain = 25;
      toastHeadline =
        typeof event.accuracyScore === "number"
          ? `Shadowing Analyzed · ${event.accuracyScore}% Match`
          : "Hören Shadowing Turn Completed";
      break;
    }

    case "hoeren_dictation": {
      bumpCounter("dictationCompleted", 1);
      bumpQuest("hoeren_labs", 1);
      const lvl = normalizeCefrBucket(event.level) || "b1";
      bumpSignal(`hoeren_${lvl}`, 1);
      baseXpGain = 25;
      toastHeadline =
        typeof event.percent === "number"
          ? `Cloze Dictation Graded · ${event.percent}%`
          : "Lückendiktat Completed";
      break;
    }

    case "workbook_graded": {
      const wbMarker = `wb:${event.workbookId}`;
      const firstTime = !nextCompletedIds.has(wbMarker);
      nextCompletedIds.add(wbMarker);
      bumpCounter("workbooksGraded", 1);
      bumpQuest("exam_or_workbooks", 1);
      if (event.isHoeren) bumpQuest("hoeren_labs", 1);

      const lvl = normalizeCefrBucket(event.level);
      const mod = (event.module || "").toLowerCase();
      if (lvl) {
        if (event.isHoeren || mod.includes("hoeren") || mod.includes("03")) {
          bumpSignal(`hoeren_${lvl}`, 1);
        } else {
          bumpSignal(`grammar_${lvl}`, 1);
        }
      }
      baseXpGain = firstTime ? 30 : 12;
      toastHeadline = `Workbook Graded · ${event.percent}%`;
      break;
    }

    case "stk_ctest": {
      const marker = `ctest:${event.ctestId}`;
      const isNew = !nextCompletedIds.has(marker);
      nextCompletedIds.add(marker);
      bumpCounter("ctestsCompleted", 1);
      bumpQuest("stk_drills", 1);
      if (event.track && /^(m_kurs|t_kurs|w_kurs|g_kurs)$/i.test(event.track)) {
        bumpSignal(`stk_${event.track.toLowerCase()}`, 1);
      } else {
        bumpSignal("stk_t_kurs", 1);
      }
      baseXpGain = isNew ? (event.passed ? 45 : 30) : 15;
      toastHeadline = `C-Test Graded · ${event.percent}%`;
      break;
    }

    case "stk_math_sprint": {
      let newlySolved = 0;
      for (const qId of event.solvedQuestionIds || []) {
        const marker = `math:${qId}`;
        if (!nextCompletedIds.has(marker)) {
          nextCompletedIds.add(marker);
          newlySolved += 1;
        }
      }
      bumpCounter("mathSprintsCompleted", 1);
      if (newlySolved > 0) bumpCounter("mathSolved", newlySolved);
      bumpQuest("stk_drills", 1);
      if (event.track && /^(m_kurs|t_kurs|w_kurs)$/i.test(event.track)) {
        bumpSignal(`stk_${event.track.toLowerCase()}`, 1);
      } else {
        bumpSignal("stk_t_kurs", 1);
        bumpSignal("stk_m_kurs", 1);
      }
      baseXpGain = 25 + newlySolved * 5;
      toastHeadline =
        newlySolved > 0
          ? `Math Sprint · +${newlySolved} Ohne-Taschenrechner Solved`
          : `Math Sprint Evaluated · ${event.percent}%`;
      break;
    }

    case "exam_module": {
      const modMarker = `exam_mod:${event.level}:${event.testId || "m1"}:${event.section}`;
      const isNew = !nextCompletedIds.has(modMarker);
      nextCompletedIds.add(modMarker);
      bumpCounter("examModulesCompleted", 1);
      if (event.section === "schreiben") bumpCounter("schreibenEvaluated", 1);
      if (event.section === "sprechen") bumpCounter("sprechenEvaluated", 1);
      bumpQuest("exam_or_workbooks", 1);

      const lvl = normalizeCefrBucket(event.level);
      if (lvl) {
        bumpSignal(`exam_${lvl}`, 1);
        if (event.section === "hoeren" || event.section === "lesen") {
          bumpSignal(`hoeren_${lvl}`, 1);
        }
      } else if (/^(m_kurs|t_kurs|w_kurs|g_kurs)$/i.test(event.level)) {
        bumpSignal(`stk_${event.level.toLowerCase()}`, 1);
      }

      baseXpGain = isNew ? 35 : 15;
      toastHeadline = `${event.level.toUpperCase()} ${event.section.charAt(0).toUpperCase() + event.section.slice(1)} Completed`;
      break;
    }

    case "exam_result": {
      const resMarker = `exam_res:${event.attemptId || `${event.level}_${event.testId}`}`;
      if (nextCompletedIds.has(resMarker)) {
        // Already awarded for this exact scorecard render
        return buildGamificationViewModel(prev);
      }
      nextCompletedIds.add(resMarker);
      bumpCounter("examModulesCompleted", 1);
      if (event.passed) bumpCounter("examsPassed", 1);
      bumpQuest("exam_or_workbooks", 1);

      const lvl = normalizeCefrBucket(event.level);
      if (lvl) bumpSignal(`exam_${lvl}`, 2);

      baseXpGain = event.passed ? 90 : 45;
      toastHeadline = event.passed
        ? `Modelltest Passed · ${event.overallPercent}%!`
        : `Modelltest Scorecard · ${event.overallPercent}%`;
      break;
    }

    case "bewerbungsmappe_pdf_export": {
      const isFirstPdf = (prev.counters.pdfExports || 0) === 0;
      bumpCounter("pdfExports", 1);
      bumpQuest("dossier_actions", 1);
      baseXpGain = isFirstPdf ? 60 : 20;
      toastHeadline = "DIN 5008 Bewerbungsmappe PDF Exported";
      break;
    }

    case "pathway_milestone_checked": {
      const docMarker = `doc:${event.stepId}`;
      const isNewDoc = !nextCompletedIds.has(docMarker);
      nextCompletedIds.add(docMarker);
      bumpQuest("dossier_actions", 1);
      baseXpGain = isNewDoc ? 25 : 5;
      toastHeadline = "Germany Dossier Milestone Verified";
      suppressMinorToast = !isNewDoc;
      break;
    }
  }

  // 1. Advance Daily Streak on active completion
  let nextStreak = prev.currentStreak;
  if (prev.lastActiveDate === yesterday) {
    nextStreak = prev.currentStreak + 1;
  } else if (prev.lastActiveDate < yesterday) {
    nextStreak = 1;
  } else {
    nextStreak = Math.max(1, prev.currentStreak);
  }
  const nextLongest = Math.max(prev.longestStreak, nextStreak);

  let nextFreezeAvail = prev.streakFreezeAvailable;
  let nextFreezeMilestone = prev.streakFreezeMilestone;
  const bucket = Math.floor(nextStreak / 3);
  if (nextStreak >= 3 && nextFreezeAvail === 0 && bucket > nextFreezeMilestone) {
    nextFreezeAvail = 1;
    nextFreezeMilestone = bucket;
  }

  // Keep UserProgress streak aligned
  const cachedProg = readCachedUserProgress(safeUid);
  if (cachedProg && nextStreak > cachedProg.currentStreak) {
    void updateUserProgress(safeUid, {
      currentStreak: nextStreak,
      lastLoginDate: today,
    });
  }

  // 2. Advance Daily Quests & check Sweep Bonus
  const nextQuestProgress: Record<string, number> = { ...prev.dailyQuestProgress };
  for (const [metricKey, delta] of Object.entries(questIncrements)) {
    if (delta && delta > 0) {
      nextQuestProgress[metricKey] = clampInt(
        (nextQuestProgress[metricKey] || 0) + delta,
        0,
        1000,
        0,
      );
    }
  }

  const questDefs = getDailyQuestsForDate(today);
  const prevDoneQuests = new Set(prev.completedDailyQuests);
  const newlyFinishedQuests: { id: string; title: string; xpReward: number }[] = [];
  for (const q of questDefs) {
    const val = nextQuestProgress[q.metricKey] || 0;
    if (!prevDoneQuests.has(q.id) && val >= q.target) {
      prevDoneQuests.add(q.id);
      newlyFinishedQuests.push({ id: q.id, title: q.title, xpReward: q.xpReward });
    }
  }

  const questRewardXp = newlyFinishedQuests.reduce((acc, q) => acc + q.xpReward, 0);
  const allThreeDone = prevDoneQuests.size >= questDefs.length;
  const sweepBonusXp =
    allThreeDone && !prev.dailyBonusClaimed ? DAILY_QUEST_SWEEP_BONUS_XP : 0;
  const nextBonusClaimed = prev.dailyBonusClaimed || allThreeDone;

  // 3. Build intermediate doc to evaluate any newly unlocked Total Student Milestones
  const interimXp = clampInt(
    prev.xp + baseXpGain + questRewardXp + sweepBonusXp,
    0,
    1_000_000,
    prev.xp,
  );
  const interimDoc: GamificationSummaryDoc = {
    ...prev,
    uid: safeUid,
    xp: interimXp,
    level: getLevelInfoForXp(interimXp).level,
    weeklyXp: clampInt(
      prev.weeklyXp + baseXpGain + questRewardXp + sweepBonusXp,
      0,
      100_000,
      prev.weeklyXp,
    ),
    weekKey: getIsoWeekKey(),
    currentStreak: nextStreak,
    longestStreak: nextLongest,
    lastActiveDate: today,
    streakFreezeAvailable: nextFreezeAvail,
    streakFreezeMilestone: nextFreezeMilestone,
    dailyDate: today,
    dailyQuestProgress: sanitizeIntMap(nextQuestProgress, 25, 1000),
    completedDailyQuests: sanitizeStringList(Array.from(prevDoneQuests), 10),
    dailyBonusClaimed: nextBonusClaimed,
    counters: sanitizeIntMap(nextCounters, 50, 100_000),
    completedIds: sanitizeStringList(Array.from(nextCompletedIds), 500),
    subdivisionSignals: sanitizeIntMap(nextSignals, 50, 1000),
    updatedAt: new Date().toISOString(),
  };

  const interimView = buildGamificationViewModel(interimDoc);
  const prevUnlockedSet = new Set(prev.unlockedMilestones);
  const newlyUnlockedMilestones = interimView.milestones.filter(
    (m) =>
      m.unlocked &&
      !prevUnlockedSet.has(m.id) &&
      !(m.legacyAliasId && prevUnlockedSet.has(m.legacyAliasId)),
  );
  // Legacy-aliased milestones get their new ID recorded silently (no duplicate XP or toast).
  const silentlyMigratedIds = interimView.milestones
    .filter(
      (m) =>
        m.unlocked &&
        !prevUnlockedSet.has(m.id) &&
        Boolean(m.legacyAliasId && prevUnlockedSet.has(m.legacyAliasId)),
    )
    .map((m) => m.id);

  const milestoneXp = newlyUnlockedMilestones.reduce((acc, m) => acc + m.xpReward, 0);
  const totalXpEarned = baseXpGain + questRewardXp + sweepBonusXp + milestoneXp;
  const finalXp = clampInt(prev.xp + totalXpEarned, 0, 1_000_000, interimXp);
  const finalLevel = getLevelInfoForXp(finalXp).level;

  const finalDoc: GamificationSummaryDoc = {
    ...interimDoc,
    xp: finalXp,
    level: finalLevel,
    weeklyXp: clampInt(prev.weeklyXp + totalXpEarned, 0, 100_000, interimDoc.weeklyXp),
    unlockedMilestones: sanitizeStringList(
      [
        ...prev.unlockedMilestones,
        ...newlyUnlockedMilestones.map((m) => m.id),
        ...silentlyMigratedIds,
      ],
      100,
    ),
    updatedAt: new Date().toISOString(),
  };

  writeLocalGamification(finalDoc);
  const finalView = buildGamificationViewModel(finalDoc);
  emitGamificationUpdate(finalView);

  if (canWriteFirestore(safeUid)) {
    void persistSummaryToFirestore(finalDoc);
  }

  // 4. Emit celebration toast (always show on milestone/quest/level-up, or non-suppressed XP)
  const leveledUp = finalLevel > prevLevel;
  if (
    newlyUnlockedMilestones.length > 0 ||
    newlyFinishedQuests.length > 0 ||
    leveledUp ||
    !suppressMinorToast
  ) {
    if (newlyUnlockedMilestones.length > 0) {
      const top = newlyUnlockedMilestones[0];
      emitGamificationToast({
        id: `ms-${Date.now()}`,
        xpGained: totalXpEarned,
        headline: `Milestone Unlocked: ${top.title}`,
        subline:
          newlyUnlockedMilestones.length > 1
            ? `+${newlyUnlockedMilestones.length - 1} more milestone unlocked · Level ${finalLevel}`
            : top.description,
        kind: "milestone",
        unlockedMilestones: newlyUnlockedMilestones.map((m) => ({
          id: m.id,
          title: m.title,
          xpReward: m.xpReward,
        })),
        newLevel: leveledUp ? finalLevel : undefined,
      });
    } else if (leveledUp) {
      const lvlInfo = getLevelInfoForXp(finalXp);
      emitGamificationToast({
        id: `lvl-${Date.now()}`,
        xpGained: totalXpEarned,
        headline: `Level ${finalLevel} Reached · ${lvlInfo.rankTitleDe}!`,
        subline: sweepBonusXp > 0 ? "All 3 Daily Quests swept (+75 XP Bonus)!" : toastHeadline,
        kind: "level_up",
        newLevel: finalLevel,
      });
    } else if (newlyFinishedQuests.length > 0) {
      emitGamificationToast({
        id: `qst-${Date.now()}`,
        xpGained: totalXpEarned,
        headline:
          sweepBonusXp > 0
            ? "Daily Quest Sweep · 3/3 Complete!"
            : `Daily Quest Complete: ${newlyFinishedQuests[0].title}`,
        subline:
          sweepBonusXp > 0
            ? `Earned +${DAILY_QUEST_SWEEP_BONUS_XP} XP Daily Completion Bonus`
            : toastHeadline,
        kind: "quest",
      });
    } else if (totalXpEarned > 0) {
      emitGamificationToast({
        id: `xp-${Date.now()}`,
        xpGained: totalXpEarned,
        headline: toastHeadline,
        subline: `Streak ${nextStreak}d · Level ${finalLevel}`,
        kind: "xp",
      });
    }
  }

  return finalView;
}
