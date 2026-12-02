/**
 * Gateway To Future (GTF) — Phase 4 Mastery, Subdivision Progress & Milestone Engine
 *
 * Pure, deterministic definitions for:
 *  - Level 1–50 XP progression curve & German rank titles
 *  - Weekly Tier progression (`Bronze` -> `Silber` -> `Gold` -> `Platin` -> `Berlin-Ready`)
 *  - Subdivision Mastery % (`0–100%`) & 4 German Ranks (`Starter`, `Aufbau`, `Sicher`, `Prüfungsreif`)
 *  - 32 Concrete Total Student Milestones across Language, Exams/Drills, and Germany Career
 *  - 3 Rotating Daily Quests with deterministic local-date rotation & Daily Sweep Bonus
 *
 * Zero heavy data imports so client bundles stay ultra-lean (<6 KB gzipped).
 */

export type WeeklyTier = "Bronze" | "Silber" | "Gold" | "Platin" | "Berlin-Ready";

export type MasteryRank = "Starter" | "Aufbau" | "Sicher" | "Prüfungsreif";

export type MilestoneCategory = "language" | "exams_drills" | "germany_career";

export type SubdivisionMasteryKey =
  | "division:academy"
  | "division:studienkolleg"
  | "division:pflege"
  | "academy:a1"
  | "academy:a1:01-vocabulary"
  | "academy:a1:02-grammar"
  | "academy:a1:03-hoeren-lesen"
  | "academy:a1:04-modelltests"
  | "academy:a2"
  | "academy:a2:01-vocabulary"
  | "academy:a2:02-grammar"
  | "academy:a2:03-hoeren-lesen"
  | "academy:a2:04-modelltests"
  | "academy:b1"
  | "academy:b1:01-vocabulary"
  | "academy:b1:02-grammar"
  | "academy:b1:03-hoeren-lesen"
  | "academy:b1:04-modelltests"
  | "academy:b2"
  | "academy:b2:01-vocabulary"
  | "academy:b2:02-grammar"
  | "academy:b2:03-hoeren-lesen"
  | "academy:b2:04-modelltests"
  | "stk:m_kurs"
  | "stk:t_kurs"
  | "stk:w_kurs"
  | "stk:g_kurs"
  | "mistake-dna"
  | "pathways"
  | "ausbildung-os";

export interface LevelProgressInfo {
  level: number; // 1..50
  xp: number;
  currentLevelFloorXp: number;
  nextLevelCeilingXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPct: number; // 0..100
  rankTitleDe: string;
  rankTitleEn: string;
}

export interface WeeklyTierInfo {
  tier: WeeklyTier;
  weeklyXp: number;
  nextTier: WeeklyTier | null;
  currentFloor: number;
  nextTarget: number | null;
  progressPct: number; // 0..100
}

export interface SubdivisionMasteryStatus {
  key: SubdivisionMasteryKey;
  label: string;
  shortLabel: string;
  href: string;
  percent: number; // 0..100
  rank: MasteryRank;
}

export interface GamificationMetricsSnapshot {
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  streakFreezeAvailable: number;
  masteredFlashcardsCount: number;
  completedSteps: string[];
  mistakeTrackedCount: number;
  mistakeMasteredCount: number;
  mistakeDueCount: number;
  mistakeAvgHealth: number; // 0..100
  pathwayReadinessScore: number; // 0..100
  verifiedDossierCount: number; // 0..8
  examLevelsAttemptedCount: number;
  subdivisionMastery: Record<SubdivisionMasteryKey, number>;
  counters: Record<string, number>;
  completedIds: string[];
}

export interface StudentMilestoneDefinition {
  id: string;
  category: MilestoneCategory;
  title: string;
  description: string;
  xpReward: number;
  target: number;
  unitLabel: string;
  ctaHref: string;
  ctaLabel: string;
  badgeCode: string;
  evaluateCurrent: (m: GamificationMetricsSnapshot) => number;
}

export interface EvaluatedMilestone extends Omit<StudentMilestoneDefinition, "evaluateCurrent"> {
  current: number;
  unlocked: boolean;
  progressPct: number;
}

export type DailyQuestMetricKey =
  | "mistake_reviews"
  | "diagnostic_runs"
  | "flashcards_mastered"
  | "hoeren_labs"
  | "stk_drills"
  | "exam_or_workbooks"
  | "dossier_actions";

export interface DailyQuestDefinition {
  id: string;
  slot: "precision" | "fluency" | "execution";
  metricKey: DailyQuestMetricKey;
  title: string;
  subtitle: string;
  target: number;
  xpReward: number;
  href: string;
  ctaLabel: string;
}

export interface EvaluatedDailyQuest extends DailyQuestDefinition {
  current: number;
  completed: boolean;
  progressPct: number;
}

export const DAILY_QUEST_SWEEP_BONUS_XP = 75;
export const MAX_PLAYER_LEVEL = 50;

/**
 * Cumulative XP required to reach `level` (1-indexed, Level 1 = 0 XP, Level 50 = 54,635 XP).
 */
export function xpThresholdForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level)));
  let total = 0;
  for (let l = 1; l < clamped; l++) {
    total += Math.round(100 + (l - 1) * 38 + Math.floor((l - 1) / 5) * 30);
  }
  return total;
}

export function resolveLevelTitle(level: number): { de: string; en: string } {
  if (level >= 45) return { de: "Berlin-Meister", en: "Berlin Master" };
  if (level >= 35) return { de: "Fachsprache-Ass", en: "Specialist Scholar" };
  if (level >= 25) return { de: "Prüfungskandidat", en: "Proctor Contender" };
  if (level >= 15) return { de: "Mittelstufe-Profi", en: "B1/B2 Builder" };
  if (level >= 6) return { de: "Aufsteiger", en: "Rising Learner" };
  return { de: "Starter", en: "Foundation Starter" };
}

export function getLevelInfoForXp(rawXp: number): LevelProgressInfo {
  const xp = Math.max(0, Math.min(1_000_000, Math.floor(Number(rawXp) || 0)));
  let level = 1;
  for (let l = MAX_PLAYER_LEVEL; l >= 1; l--) {
    if (xp >= xpThresholdForLevel(l)) {
      level = l;
      break;
    }
  }

  const floor = xpThresholdForLevel(level);
  const titles = resolveLevelTitle(level);

  if (level >= MAX_PLAYER_LEVEL) {
    return {
      level: MAX_PLAYER_LEVEL,
      xp,
      currentLevelFloorXp: floor,
      nextLevelCeilingXp: floor,
      xpIntoLevel: xp - floor,
      xpNeededForNext: 0,
      progressPct: 100,
      rankTitleDe: titles.de,
      rankTitleEn: titles.en,
    };
  }

  const ceiling = xpThresholdForLevel(level + 1);
  const span = Math.max(1, ceiling - floor);
  const into = Math.max(0, xp - floor);
  const pct = Math.max(0, Math.min(100, Math.round((into / span) * 100)));

  return {
    level,
    xp,
    currentLevelFloorXp: floor,
    nextLevelCeilingXp: ceiling,
    xpIntoLevel: into,
    xpNeededForNext: Math.max(0, ceiling - xp),
    progressPct: pct,
    rankTitleDe: titles.de,
    rankTitleEn: titles.en,
  };
}

const WEEKLY_TIER_LADDER: { tier: WeeklyTier; floor: number }[] = [
  { tier: "Bronze", floor: 0 },
  { tier: "Silber", floor: 250 },
  { tier: "Gold", floor: 600 },
  { tier: "Platin", floor: 1200 },
  { tier: "Berlin-Ready", floor: 2000 },
];

export function getWeeklyTierInfo(rawWeeklyXp: number): WeeklyTierInfo {
  const weeklyXp = Math.max(0, Math.floor(Number(rawWeeklyXp) || 0));
  let idx = 0;
  for (let i = WEEKLY_TIER_LADDER.length - 1; i >= 0; i--) {
    if (weeklyXp >= WEEKLY_TIER_LADDER[i].floor) {
      idx = i;
      break;
    }
  }

  const current = WEEKLY_TIER_LADDER[idx];
  const next = WEEKLY_TIER_LADDER[idx + 1] || null;
  if (!next) {
    return {
      tier: current.tier,
      weeklyXp,
      nextTier: null,
      currentFloor: current.floor,
      nextTarget: null,
      progressPct: 100,
    };
  }

  const span = Math.max(1, next.floor - current.floor);
  const pct = Math.max(
    0,
    Math.min(100, Math.round(((weeklyXp - current.floor) / span) * 100)),
  );
  return {
    tier: current.tier,
    weeklyXp,
    nextTier: next.tier,
    currentFloor: current.floor,
    nextTarget: next.floor,
    progressPct: pct,
  };
}

export function getMasteryRank(percent: number): MasteryRank {
  const pct = Math.max(0, Math.min(100, Math.round(percent)));
  if (pct >= 85) return "Prüfungsreif";
  if (pct >= 55) return "Sicher";
  if (pct >= 25) return "Aufbau";
  return "Starter";
}

/**
 * Maps any portal route/card `href` to its canonical `SubdivisionMasteryKey`.
 */
export function resolveSubdivisionKeyFromHref(href?: string | null): SubdivisionMasteryKey | null {
  if (!href) return null;
  const clean = href.split("?")[0].split("#")[0].replace(/\/+$/, "").toLowerCase();

  if (clean === "/academy") return "division:academy";
  if (clean === "/studienkolleg") return "division:studienkolleg";
  if (clean === "/pflege") return "division:pflege";
  if (clean === "/mistake-dna") return "mistake-dna";
  if (clean === "/pathways") return "pathways";
  if (clean === "/ausbildung-os") return "ausbildung-os";

  const academyMatch = /^\/academy\/([a-z0-9_]+)(?:\/([a-z0-9_-]+))?/.exec(clean);
  if (academyMatch) {
    const lvl = academyMatch[1];
    const mod = academyMatch[2];

    if (lvl === "m_kurs" || lvl === "t_kurs" || lvl === "w_kurs" || lvl === "g_kurs") {
      return `stk:${lvl}`;
    }
    if (lvl === "pflege" || lvl === "ausbildung_pflege" || lvl === "b1_b2") {
      return "division:pflege";
    }
    if (lvl === "a1" || lvl === "a2" || lvl === "b1" || lvl === "b2") {
      if (!mod) return `academy:${lvl}`;
      if (mod.includes("vocabulary") || mod === "flashcards") {
        return `academy:${lvl}:01-vocabulary`;
      }
      if (mod.includes("grammar")) {
        return `academy:${lvl}:02-grammar`;
      }
      if (mod.includes("hoeren") || mod.includes("audio")) {
        return `academy:${lvl}:03-hoeren-lesen`;
      }
      if (mod.includes("modelltests") || mod === "practice") {
        return `academy:${lvl}:04-modelltests`;
      }
      return `academy:${lvl}`;
    }
  }

  return null;
}

export const SUBDIVISION_DISPLAY_META: {
  key: SubdivisionMasteryKey;
  label: string;
  shortLabel: string;
  href: string;
}[] = [
  { key: "academy:a1", label: "German A1 · Anfänger", shortLabel: "CEFR A1", href: "/academy/a1" },
  { key: "academy:a2", label: "German A2 · Grundlagen", shortLabel: "CEFR A2", href: "/academy/a2" },
  { key: "academy:b1", label: "German B1 · Mittelstufe", shortLabel: "CEFR B1", href: "/academy/b1" },
  { key: "academy:b2", label: "German B2 · 122 Säulen", shortLabel: "CEFR B2", href: "/academy/b2" },
  { key: "stk:m_kurs", label: "Studienkolleg M-Kurs", shortLabel: "M-Kurs", href: "/studienkolleg" },
  { key: "stk:t_kurs", label: "Studienkolleg T-Kurs", shortLabel: "T-Kurs", href: "/studienkolleg" },
  { key: "stk:w_kurs", label: "Studienkolleg W-Kurs", shortLabel: "W-Kurs", href: "/studienkolleg" },
  { key: "stk:g_kurs", label: "Studienkolleg G-Kurs", shortLabel: "G-Kurs", href: "/studienkolleg" },
  { key: "mistake-dna", label: "Mistake-DNA Precision", shortLabel: "Mistake-DNA", href: "/mistake-dna" },
  { key: "pathways", label: "Germany Pathway & Visa", shortLabel: "Pathways", href: "/pathways" },
  { key: "ausbildung-os", label: "Ausbildung OS & DIN CV", shortLabel: "Ausbildung OS", href: "/ausbildung-os" },
];

function countCompletedPrefix(ids: string[], prefix: string): number {
  let n = 0;
  for (const id of ids) {
    if (id.startsWith(prefix)) n += 1;
  }
  return n;
}

/**
 * 32 Concrete Total Student Milestones across Language, Exams/Drills, and Germany Career.
 */
export const STUDENT_MILESTONES: readonly StudentMilestoneDefinition[] = [
  /* ══════════════════ PILLAR 1: LANGUAGE & ACTIVE RECALL (12) ══════════════════ */
  {
    id: "lang-diagnostic-first",
    category: "language",
    title: "60-Second Calibrator",
    description: "Complete your first Readiness & Mistake-DNA Diagnostic Snapshot.",
    xpReward: 40,
    target: 1,
    unitLabel: "Snapshot",
    ctaHref: "/dashboard#readiness-snapshot",
    ctaLabel: "Run 60s Snapshot",
    badgeCode: "CAL-01",
    evaluateCurrent: (m) => Math.min(1, m.counters.diagnosticsCompleted || 0),
  },
  {
    id: "lang-vocab-10",
    category: "language",
    title: "Wortschatz Starter",
    description: "Master 10 trilingual German flashcards with native de-DE audio.",
    xpReward: 50,
    target: 10,
    unitLabel: "Flashcards",
    ctaHref: "/academy/a1/01-vocabulary/core-deck",
    ctaLabel: "Open A1 Deck",
    badgeCode: "VOC-10",
    evaluateCurrent: (m) => Math.min(10, m.masteredFlashcardsCount),
  },
  {
    id: "lang-vocab-30",
    category: "language",
    title: "Core Deck Conqueror",
    description: "Master 30 unique flashcards across GTF trilingual vocabulary decks.",
    xpReward: 90,
    target: 30,
    unitLabel: "Flashcards",
    ctaHref: "/academy/a1/01-vocabulary/core-deck",
    ctaLabel: "Train Vocabulary",
    badgeCode: "VOC-30",
    evaluateCurrent: (m) => Math.min(30, m.masteredFlashcardsCount),
  },
  {
    id: "lang-vocab-75",
    category: "language",
    title: "Active Recall Builder",
    description: "Master 75 German flashcards spanning everyday, office, and exam contexts.",
    xpReward: 140,
    target: 75,
    unitLabel: "Flashcards",
    ctaHref: "/academy/a2/01-vocabulary/core-deck",
    ctaLabel: "Open A2 Deck",
    badgeCode: "VOC-75",
    evaluateCurrent: (m) => Math.min(75, m.masteredFlashcardsCount),
  },
  {
    id: "lang-vocab-150",
    category: "language",
    title: "Wortschatz Titan",
    description: "Master 150 German flashcards across CEFR A1–B2 and specialist tracks.",
    xpReward: 250,
    target: 150,
    unitLabel: "Flashcards",
    ctaHref: "/academy/b1/01-vocabulary/core-deck",
    ctaLabel: "Open B1 Deck",
    badgeCode: "VOC-150",
    evaluateCurrent: (m) => Math.min(150, m.masteredFlashcardsCount),
  },
  {
    id: "lang-streak-3",
    category: "language",
    title: "3-Tage-Rhythmus",
    description: "Reach a 3-day active study streak and unlock your earned Streak Freeze.",
    xpReward: 60,
    target: 3,
    unitLabel: "Days",
    ctaHref: "/dashboard",
    ctaLabel: "Keep Streak Alive",
    badgeCode: "STR-03",
    evaluateCurrent: (m) => Math.min(3, Math.max(m.currentStreak, m.longestStreak)),
  },
  {
    id: "lang-streak-7",
    category: "language",
    title: "Wochen-Disziplin",
    description: "Maintain a 7-day German learning streak without breaking momentum.",
    xpReward: 150,
    target: 7,
    unitLabel: "Days",
    ctaHref: "/dashboard",
    ctaLabel: "Continue Daily Loop",
    badgeCode: "STR-07",
    evaluateCurrent: (m) => Math.min(7, Math.max(m.currentStreak, m.longestStreak)),
  },
  {
    id: "lang-streak-14",
    category: "language",
    title: "Berlin Momentum (14d)",
    description: "Achieve a 14-day study streak — institutional preparation consistency.",
    xpReward: 300,
    target: 14,
    unitLabel: "Days",
    ctaHref: "/dashboard",
    ctaLabel: "Open Hub",
    badgeCode: "STR-14",
    evaluateCurrent: (m) => Math.min(14, Math.max(m.currentStreak, m.longestStreak)),
  },
  {
    id: "lang-a1-sicher",
    category: "language",
    title: "A1 Sicher (55%+)",
    description: "Reach at least 55% Mastery ('Sicher' rank) across A1 subdivisions.",
    xpReward: 120,
    target: 55,
    unitLabel: "% Mastery",
    ctaHref: "/academy/a1",
    ctaLabel: "Open A1 Folder",
    badgeCode: "CEFR-A1",
    evaluateCurrent: (m) => Math.min(55, m.subdivisionMastery["academy:a1"] || 0),
  },
  {
    id: "lang-a2-sicher",
    category: "language",
    title: "A2 Sicher (55%+)",
    description: "Reach at least 55% Mastery ('Sicher' rank) across A2 subdivisions.",
    xpReward: 140,
    target: 55,
    unitLabel: "% Mastery",
    ctaHref: "/academy/a2",
    ctaLabel: "Open A2 Folder",
    badgeCode: "CEFR-A2",
    evaluateCurrent: (m) => Math.min(55, m.subdivisionMastery["academy:a2"] || 0),
  },
  {
    id: "lang-b1-sicher",
    category: "language",
    title: "B1 Visa-Basis (55%+)",
    description: "Reach at least 55% Mastery ('Sicher' rank) across B1 subdivisions.",
    xpReward: 180,
    target: 55,
    unitLabel: "% Mastery",
    ctaHref: "/academy/b1",
    ctaLabel: "Open B1 Folder",
    badgeCode: "CEFR-B1",
    evaluateCurrent: (m) => Math.min(55, m.subdivisionMastery["academy:b1"] || 0),
  },
  {
    id: "lang-b2-sicher",
    category: "language",
    title: "B2 122-Säulen-Profi (55%+)",
    description: "Reach at least 55% Mastery ('Sicher' rank) across B2 subdivisions.",
    xpReward: 220,
    target: 55,
    unitLabel: "% Mastery",
    ctaHref: "/academy/b2",
    ctaLabel: "Open B2 Folder",
    badgeCode: "CEFR-B2",
    evaluateCurrent: (m) => Math.min(55, m.subdivisionMastery["academy:b2"] || 0),
  },

  /* ══════════════════ PILLAR 2: EXAMS, LABS & DRILLS (14) ══════════════════ */
  {
    id: "drill-dna-first",
    category: "exams_drills",
    title: "Trap Hunter",
    description: "Complete your first SM-2 spaced-remediation review in Mistake-DNA.",
    xpReward: 45,
    target: 1,
    unitLabel: "SM-2 Review",
    ctaHref: "/mistake-dna",
    ctaLabel: "Start 5-Min Drill",
    badgeCode: "DNA-01",
    evaluateCurrent: (m) =>
      Math.min(1, Math.max(m.counters.mistakeReviews || 0, m.mistakeMasteredCount)),
  },
  {
    id: "drill-dna-10",
    category: "exams_drills",
    title: "10 Traps Neutralized",
    description: "Complete 10 SM-2 Mistake-DNA reviews across grammar & listening traps.",
    xpReward: 100,
    target: 10,
    unitLabel: "SM-2 Reviews",
    ctaHref: "/mistake-dna",
    ctaLabel: "Drill Weaknesses",
    badgeCode: "DNA-10",
    evaluateCurrent: (m) => Math.min(10, m.counters.mistakeReviews || 0),
  },
  {
    id: "drill-dna-mastered-3",
    category: "exams_drills",
    title: "DNA Remediator",
    description: "Reach full SM-2 mastery on 3 recurring German error patterns.",
    xpReward: 160,
    target: 3,
    unitLabel: "Mastered Traps",
    ctaHref: "/mistake-dna",
    ctaLabel: "Open Mistake-DNA",
    badgeCode: "DNA-M3",
    evaluateCurrent: (m) => Math.min(3, m.mistakeMasteredCount),
  },
  {
    id: "drill-dna-mastered-7",
    category: "exams_drills",
    title: "Zero-Trap Precision",
    description: "Master 7 recurring Indian-learner trap patterns via SM-2 spacing.",
    xpReward: 260,
    target: 7,
    unitLabel: "Mastered Traps",
    ctaHref: "/mistake-dna",
    ctaLabel: "Master More Traps",
    badgeCode: "DNA-M7",
    evaluateCurrent: (m) => Math.min(7, m.mistakeMasteredCount),
  },
  {
    id: "drill-hoeren-shadow-1",
    category: "exams_drills",
    title: "First Shadowing Take",
    description: "Complete 1 Hören Turn-Shadowing check or Cloze Dictation lab.",
    xpReward: 55,
    target: 1,
    unitLabel: "Hören Lab",
    ctaHref: "/academy/b1/03-hoeren-lesen",
    ctaLabel: "Open Hören Lab",
    badgeCode: "HOR-01",
    evaluateCurrent: (m) =>
      Math.min(
        1,
        (m.counters.shadowingCompleted || 0) + (m.counters.dictationCompleted || 0),
      ),
  },
  {
    id: "drill-hoeren-shadow-5",
    category: "exams_drills",
    title: "Active Ear Specialist",
    description: "Complete 5 Hören Turn-Shadowing or Cloze Dictation lab sessions.",
    xpReward: 140,
    target: 5,
    unitLabel: "Hören Labs",
    ctaHref: "/academy/b1/03-hoeren-lesen",
    ctaLabel: "Train Listening",
    badgeCode: "HOR-05",
    evaluateCurrent: (m) =>
      Math.min(
        5,
        (m.counters.shadowingCompleted || 0) + (m.counters.dictationCompleted || 0),
      ),
  },
  {
    id: "drill-workbook-3",
    category: "exams_drills",
    title: "Workbook Explorer",
    description: "Grade 3 interactive digital workbooks or reading/listening dossiers.",
    xpReward: 90,
    target: 3,
    unitLabel: "Workbooks",
    ctaHref: "/academy/a1/03-hoeren-lesen",
    ctaLabel: "Open Workbooks",
    badgeCode: "WBK-03",
    evaluateCurrent: (m) => Math.min(3, m.counters.workbooksGraded || 0),
  },
  {
    id: "drill-stk-ctest-1",
    category: "exams_drills",
    title: "Aufnahme C-Test Debut",
    description: "Complete 1 university Studienkolleg half-word C-Test.",
    xpReward: 65,
    target: 1,
    unitLabel: "C-Tests",
    ctaHref: "/studienkolleg",
    ctaLabel: "Start C-Test",
    badgeCode: "STK-C1",
    evaluateCurrent: (m) =>
      Math.min(
        1,
        Math.max(
          countCompletedPrefix(m.completedIds, "ctest:"),
          m.counters.ctestsCompleted || 0,
        ),
      ),
  },
  {
    id: "drill-stk-ctest-6",
    category: "exams_drills",
    title: "All 6 University C-Tests",
    description: "Complete all 6 authentic TU Berlin, LMU, KIT & FU C-Test passages.",
    xpReward: 220,
    target: 6,
    unitLabel: "C-Tests",
    ctaHref: "/studienkolleg",
    ctaLabel: "Open C-Test Lab",
    badgeCode: "STK-C6",
    evaluateCurrent: (m) =>
      Math.min(6, countCompletedPrefix(m.completedIds, "ctest:")),
  },
  {
    id: "drill-stk-math-6",
    category: "exams_drills",
    title: "Kopfrechnen Starter",
    description: "Solve 6 Ohne-Taschenrechner Studienkolleg Math Sprint problems.",
    xpReward: 80,
    target: 6,
    unitLabel: "Math Sprints",
    ctaHref: "/studienkolleg",
    ctaLabel: "Open Math Sprint",
    badgeCode: "MAT-06",
    evaluateCurrent: (m) =>
      Math.min(6, countCompletedPrefix(m.completedIds, "math:")),
  },
  {
    id: "drill-stk-math-18",
    category: "exams_drills",
    title: "Ohne-Taschenrechner Master",
    description: "Solve all 18 non-calculator Math Sprint tasks across T-, M- & W-Kurs.",
    xpReward: 240,
    target: 18,
    unitLabel: "Math Sprints",
    ctaHref: "/studienkolleg",
    ctaLabel: "Complete All 18",
    badgeCode: "MAT-18",
    evaluateCurrent: (m) =>
      Math.min(18, countCompletedPrefix(m.completedIds, "math:")),
  },
  {
    id: "exam-module-first",
    category: "exams_drills",
    title: "Exam Room Initiate",
    description: "Complete your first Goethe/telc Lesen, Hören, Schreiben, or Sprechen module.",
    xpReward: 75,
    target: 1,
    unitLabel: "Exam Module",
    ctaHref: "/exam/b1/lesen",
    ctaLabel: "Enter B1 Exam",
    badgeCode: "EXM-01",
    evaluateCurrent: (m) =>
      Math.min(
        1,
        Math.max(m.counters.examModulesCompleted || 0, m.examLevelsAttemptedCount),
      ),
  },
  {
    id: "exam-ai-writing-speaking",
    category: "exams_drills",
    title: "AI Examiner Cleared",
    description: "Complete both an AI Schreiben evaluation and an AI Sprechen evaluation.",
    xpReward: 160,
    target: 2,
    unitLabel: "AI Skills",
    ctaHref: "/exam/b1/schreiben",
    ctaLabel: "Open AI Schreiben",
    badgeCode: "EXM-AI",
    evaluateCurrent: (m) =>
      (m.counters.schreibenEvaluated > 0 ? 1 : 0) +
      (m.counters.sprechenEvaluated > 0 ? 1 : 0),
  },
  {
    id: "exam-full-pass",
    category: "exams_drills",
    title: "Zertifikat Bestanden (≥60%)",
    description: "Pass a full 4-module Goethe/telc Modelltest scorecard (≥60% in every skill).",
    xpReward: 300,
    target: 1,
    unitLabel: "Passed Exam",
    ctaHref: "/exam/b1/lesen",
    ctaLabel: "Launch Proctor Exam",
    badgeCode: "EXM-PASS",
    evaluateCurrent: (m) => Math.min(1, m.counters.examsPassed || 0),
  },

  /* ══════════════════ PILLAR 3: GERMANY CAREER & VISA DOSSIER (6) ══════════════════ */
  {
    id: "career-pathway-selected",
    category: "germany_career",
    title: "Pathway Locked In",
    description: "Verify your first statutory § 16b / § 16a / § 16d Germany dossier milestone.",
    xpReward: 50,
    target: 1,
    unitLabel: "Dossier Step",
    ctaHref: "/pathways#dossier-checklist",
    ctaLabel: "Open My Plan",
    badgeCode: "DOS-01",
    evaluateCurrent: (m) => Math.min(1, m.verifiedDossierCount),
  },
  {
    id: "career-dossier-4",
    category: "germany_career",
    title: "Halfway Embassy Dossier",
    description: "Verify 4 of 8 mandatory German regulatory & visa milestones.",
    xpReward: 120,
    target: 4,
    unitLabel: "Dossier Steps",
    ctaHref: "/pathways#dossier-checklist",
    ctaLabel: "Verify Documents",
    badgeCode: "DOS-04",
    evaluateCurrent: (m) => Math.min(4, m.verifiedDossierCount),
  },
  {
    id: "career-dossier-8",
    category: "germany_career",
    title: "Full Visa Dossier Verified",
    description: "Complete all 8 mandatory regulatory & CSP embassy milestones for your track.",
    xpReward: 280,
    target: 8,
    unitLabel: "Dossier Steps",
    ctaHref: "/pathways#dossier-checklist",
    ctaLabel: "Complete Dossier",
    badgeCode: "DOS-08",
    evaluateCurrent: (m) => Math.min(8, m.verifiedDossierCount),
  },
  {
    id: "career-din5008-pdf",
    category: "germany_career",
    title: "DIN 5008 Dossier Exported",
    description: "Generate & export your ATS-ready German Lebenslauf + Anschreiben DIN PDF.",
    xpReward: 150,
    target: 1,
    unitLabel: "PDF Export",
    ctaHref: "/ausbildung-os",
    ctaLabel: "Build DIN 5008 PDF",
    badgeCode: "DIN-PDF",
    evaluateCurrent: (m) =>
      Math.min(
        1,
        Math.max(
          m.counters.pdfExports || 0,
          m.completedSteps.includes("PATHWAY_DOC_DIN5008_CV") ? 1 : 0,
        ),
      ),
  },
  {
    id: "career-readiness-65",
    category: "germany_career",
    title: "Final Mile Candidate (65+)",
    description: "Reach 65 / 100 on the Unified Germany Pathway Readiness Score.",
    xpReward: 200,
    target: 65,
    unitLabel: "Readiness Pts",
    ctaHref: "/pathways",
    ctaLabel: "Boost Readiness",
    badgeCode: "RDY-65",
    evaluateCurrent: (m) => Math.min(65, m.pathwayReadinessScore),
  },
  {
    id: "career-readiness-85",
    category: "germany_career",
    title: "Berlin Visa-Filing Ready (85+)",
    description: "Reach 85 / 100 Unified Pathway Readiness — ready for employer & embassy filing.",
    xpReward: 350,
    target: 85,
    unitLabel: "Readiness Pts",
    ctaHref: "/pathways",
    ctaLabel: "Open Readiness Plan",
    badgeCode: "BER-85",
    evaluateCurrent: (m) => Math.min(85, m.pathwayReadinessScore),
  },
];

export function evaluateAllMilestones(
  snapshot: GamificationMetricsSnapshot,
  persistedUnlockedIds: string[] = [],
): EvaluatedMilestone[] {
  const persistedSet = new Set(persistedUnlockedIds);
  return STUDENT_MILESTONES.map((def) => {
    const rawCurrent = Math.max(0, Math.round(def.evaluateCurrent(snapshot)));
    const unlocked = persistedSet.has(def.id) || rawCurrent >= def.target;
    const current = unlocked ? Math.max(rawCurrent, def.target) : Math.min(rawCurrent, def.target);
    const progressPct = Math.max(
      0,
      Math.min(100, Math.round((current / Math.max(1, def.target)) * 100)),
    );
    return {
      id: def.id,
      category: def.category,
      title: def.title,
      description: def.description,
      xpReward: def.xpReward,
      target: def.target,
      unitLabel: def.unitLabel,
      ctaHref: def.ctaHref,
      ctaLabel: def.ctaLabel,
      badgeCode: def.badgeCode,
      current,
      unlocked,
      progressPct,
    };
  });
}

const PRECISION_QUEST_POOL: readonly DailyQuestDefinition[] = [
  {
    id: "quest-dna-3",
    slot: "precision",
    metricKey: "mistake_reviews",
    title: "Clear 3 Mistake-DNA Traps",
    subtitle: "Spaced SM-2 weak-spot remediation",
    target: 3,
    xpReward: 35,
    href: "/mistake-dna",
    ctaLabel: "Drill Traps",
  },
  {
    id: "quest-diagnostic-1",
    slot: "precision",
    metricKey: "diagnostic_runs",
    title: "Run 60s Readiness Snapshot",
    subtitle: "Spot-check 2 German grammar traps",
    target: 1,
    xpReward: 30,
    href: "/dashboard#readiness-snapshot",
    ctaLabel: "Run Check",
  },
  {
    id: "quest-dna-5",
    slot: "precision",
    metricKey: "mistake_reviews",
    title: "Neutralize 5 Grammar Traps",
    subtitle: "Strengthen Nebensatz & Kasus accuracy",
    target: 5,
    xpReward: 45,
    href: "/mistake-dna",
    ctaLabel: "Start Sprint",
  },
];

const FLUENCY_QUEST_POOL: readonly DailyQuestDefinition[] = [
  {
    id: "quest-cards-5",
    slot: "fluency",
    metricKey: "flashcards_mastered",
    title: "Master 5 German Flashcards",
    subtitle: "Active recall with native de-DE audio",
    target: 5,
    xpReward: 35,
    href: "/academy/b1/01-vocabulary/core-deck",
    ctaLabel: "Review Cards",
  },
  {
    id: "quest-hoeren-1",
    slot: "fluency",
    metricKey: "hoeren_labs",
    title: "Complete 1 Hören Lab / Dictation",
    subtitle: "Turn shadowing or cloze listening drill",
    target: 1,
    xpReward: 40,
    href: "/academy/b1/03-hoeren-lesen",
    ctaLabel: "Open Lab",
  },
  {
    id: "quest-cards-10",
    slot: "fluency",
    metricKey: "flashcards_mastered",
    title: "Master 10 Vocabulary Cards",
    subtitle: "Lock in articles, plurals & Hinglish cues",
    target: 10,
    xpReward: 50,
    href: "/academy/a2/01-vocabulary/core-deck",
    ctaLabel: "Open Deck",
  },
];

const EXECUTION_QUEST_POOL: readonly DailyQuestDefinition[] = [
  {
    id: "quest-stk-drill-1",
    slot: "execution",
    metricKey: "stk_drills",
    title: "Complete 1 C-Test or Math Sprint",
    subtitle: "Authentic Ohne-Taschenrechner proctor drill",
    target: 1,
    xpReward: 45,
    href: "/studienkolleg",
    ctaLabel: "Open STK Lab",
  },
  {
    id: "quest-exam-mod-1",
    slot: "execution",
    metricKey: "exam_or_workbooks",
    title: "Complete 1 Exam or Workbook",
    subtitle: "Goethe/telc module or 122-Säulen dossier",
    target: 1,
    xpReward: 45,
    href: "/exam/b1/lesen",
    ctaLabel: "Start Module",
  },
  {
    id: "quest-dossier-1",
    slot: "execution",
    metricKey: "dossier_actions",
    title: "Advance 1 Career / Dossier Step",
    subtitle: "Verify a visa doc or export DIN 5008 PDF",
    target: 1,
    xpReward: 35,
    href: "/pathways#dossier-checklist",
    ctaLabel: "Open Plan",
  },
];

function hashDateSeed(dateStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministically selects 3 rotating Daily Quests for a given `YYYY-MM-DD` local date.
 */
export function getDailyQuestsForDate(dateKey: string): DailyQuestDefinition[] {
  const seed = hashDateSeed(dateKey || "2026-01-01");
  const q1 = PRECISION_QUEST_POOL[seed % PRECISION_QUEST_POOL.length];
  const q2 = FLUENCY_QUEST_POOL[Math.floor(seed / 3) % FLUENCY_QUEST_POOL.length];
  const q3 = EXECUTION_QUEST_POOL[Math.floor(seed / 9) % EXECUTION_QUEST_POOL.length];
  return [q1, q2, q3];
}

export function evaluateDailyQuests(
  dateKey: string,
  dailyQuestProgress: Record<string, number>,
  completedDailyQuests: string[],
): EvaluatedDailyQuest[] {
  const defs = getDailyQuestsForDate(dateKey);
  const doneSet = new Set(completedDailyQuests);

  return defs.map((q) => {
    const raw = Math.max(0, Math.floor(Number(dailyQuestProgress[q.metricKey]) || 0));
    const completed = doneSet.has(q.id) || raw >= q.target;
    const current = completed ? q.target : Math.min(raw, q.target);
    const progressPct = Math.max(
      0,
      Math.min(100, Math.round((current / Math.max(1, q.target)) * 100)),
    );
    return {
      ...q,
      current,
      completed,
      progressPct,
    };
  });
}
