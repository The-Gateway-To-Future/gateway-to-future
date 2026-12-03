/**
 * Gateway To Future (GTF) — Lightweight Client-Safe Subdivision Metadata (<6 KB)
 *
 * Contains ZERO imports from `lib/curriculum-labs.ts` or `lib/flashcard-decks-data.ts`
 * so `/academy/*` client bundles stay lean on 2G/3G mobile networks.
 * Full topic/deck resolution runs server-side via `/api/curriculum/[level]`.
 */

import type { SubdivisionTheme } from "@/components/SubdivisionCard";
import { LEVEL_META, type DivisionKey, type SectionKey } from "@/lib/config";
import { COMING_SOON_LEVELS } from "@/lib/coming-soon";
import type { StudienkollegTrack } from "@/lib/types";

export type CoreModuleSlug =
  | "01-vocabulary"
  | "02-grammar"
  | "03-hoeren-lesen"
  | "04-modelltests";

export interface LevelHierarchyInfo {
  levelKey: string;
  examLevel: string;
  flashcardKey: string;
  label: string;
  cefrTag: string;
  description: string;
  divisionId: DivisionKey;
  divisionLabel: string;
  divisionHref: string;
  theme: SubdivisionTheme;
  isStudienkolleg: boolean;
  isPflege: boolean;
  isComingSoon: boolean;
  stkTrack?: StudienkollegTrack;
}

export interface SubdivisionFolderItem {
  slug: CoreModuleSlug;
  indexLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  theme: SubdivisionTheme;
  href: string;
  metaItems: string[];
  comingSoon?: boolean;
}

export interface SubdivisionTopicItem {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  theme: SubdivisionTheme;
  href: string;
  ctaLabel: string;
  metaItems?: string[];
  kind:
    | "flashcard-deck"
    | "workbook"
    | "exam-simulator"
    | "stk-tool"
    | "pflege-tool";
  workbookId?: string;
  examSection?: SectionKey;
  testId?: string;
  comingSoon?: boolean;
  comingSoonReason?: string;
}

export function getLevelInfo(rawLevel: string): LevelHierarchyInfo {
  const key = (rawLevel || "a1").toLowerCase().trim();

  if (key === "a1" || key === "a2" || key === "b1" || key === "b2" || key === "c1") {
    const meta = LEVEL_META[key];
    return {
      levelKey: key,
      examLevel: key,
      flashcardKey: key,
      label: meta.label,
      cefrTag: meta.cefr,
      description: `${meta.description} (${meta.exams}).`,
      divisionId: "sprachakademie",
      divisionLabel: "Language Academy",
      divisionHref: "/academy?choose=1",
      theme: "academy",
      isStudienkolleg: false,
      isPflege: false,
      isComingSoon: false,
    };
  }

  if (key === "t_kurs" || key === "m_kurs" || key === "w_kurs" || key === "g_kurs") {
    const meta = LEVEL_META[key];
    return {
      levelKey: key,
      examLevel: key,
      flashcardKey: "studienkolleg",
      label: meta.label,
      cefrTag: "Studienkolleg",
      description: `${meta.description} (${meta.exams}).`,
      divisionId: "studienkolleg",
      divisionLabel: "Studienkolleg Hub",
      divisionHref: "/studienkolleg",
      theme: "studienkolleg",
      isStudienkolleg: true,
      isPflege: false,
      isComingSoon: true,
      stkTrack: key,
    };
  }

  if (key === "pflege" || key === "b1_b2" || key === "ausbildung_pflege") {
    const meta = LEVEL_META.ausbildung_pflege;
    return {
      levelKey: "ausbildung_pflege",
      examLevel: "ausbildung_pflege",
      flashcardKey: "pflege",
      label: "Pflege B1–B2",
      cefrTag: "Clinical German",
      description: `${meta.description} (${meta.exams}).`,
      divisionId: "fachsprache_medizin",
      divisionLabel: "Pflege & Medizin",
      divisionHref: "/pflege",
      theme: "pflege",
      isStudienkolleg: false,
      isPflege: true,
      isComingSoon: true,
    };
  }

  if (key === "ausbildung_it" || key === "ausbildung_hotelfach" || key === "ausbildung") {
    const meta = LEVEL_META[key];
    return {
      levelKey: key,
      examLevel: key,
      flashcardKey: "pflege",
      label: meta.label,
      cefrTag: meta.cefr,
      description: `${meta.description} (${meta.exams}).`,
      divisionId: "fachsprache_medizin",
      divisionLabel: "Pflege & Medizin",
      divisionHref: "/pflege",
      theme: "pflege",
      isStudienkolleg: false,
      isPflege: true,
      isComingSoon: true,
    };
  }

  return {
    levelKey: "a1",
    examLevel: "a1",
    flashcardKey: "a1",
    label: "A1",
    cefrTag: "Anfänger",
    description: LEVEL_META.a1.description,
    divisionId: "sprachakademie",
    divisionLabel: "Language Academy",
    divisionHref: "/academy?choose=1",
    theme: "academy",
    isStudienkolleg: false,
    isPflege: false,
    isComingSoon: false,
  };
}

export function normalizeModuleSlug(rawModule: string): CoreModuleSlug {
  const m = (rawModule || "").toLowerCase().trim();
  if (m === "01-vocabulary" || m === "flashcards" || m === "vocabulary") {
    return "01-vocabulary";
  }
  if (m === "02-grammar" || m === "grammar") {
    return "02-grammar";
  }
  if (m === "03-hoeren-lesen" || m === "hoeren-lesen" || m === "audio") {
    return "03-hoeren-lesen";
  }
  if (m === "04-modelltests" || m === "practice" || m === "modelltests") {
    return "04-modelltests";
  }
  return "01-vocabulary";
}

export function cleanWorkbookTitle(title: string): string {
  return title.replace(/^[^\wÄÖÜäöüß0-9]+/, "").trim() || title;
}

export function getModuleStaticMeta(
  info: LevelHierarchyInfo,
  moduleSlug: CoreModuleSlug,
): {
  title: string;
  subtitle: string;
  eyebrow: string;
  theme: SubdivisionTheme;
} {
  if (moduleSlug === "01-vocabulary") {
    return {
      title: `${info.label} Core Vocabulary & Flashcards`,
      subtitle:
        "Master essential words, articles, and real-life example sentences with native German audio and plain English meanings.",
      eyebrow: `${info.label} · SUBDIVISION 01`,
      theme: "academy",
    };
  }
  if (moduleSlug === "02-grammar") {
    return {
      title: info.isStudienkolleg
        ? `${info.label} Syllabus, Formulas & C-Tests`
        : `${info.label} Step-by-Step Grammar Lessons`,
      subtitle: info.isStudienkolleg
        ? "Structured university formulas (ohne Taschenrechner), 2-semester syllabus, and academic C-Test practice."
        : "Clear German sentence rules, practical examples, and guided grammar lessons explained in plain English.",
      eyebrow: `${info.label} · SUBDIVISION 02`,
      theme: "grammar",
    };
  }
  if (moduleSlug === "03-hoeren-lesen") {
    return {
      title: info.isPflege
        ? `${info.label} Clinical Dialogues & Listening Lab`
        : `${info.label} Listening & Reading Lessons (Hören & Lesen)`,
      subtitle:
        "Real-life German audio dialogues, reading passages, shadowing practice, and comprehension questions.",
      eyebrow: `${info.label} · SUBDIVISION 03`,
      theme: "audio",
    };
  }
  return {
    title: `${info.label} Full Practice Exams (Modelltests)`,
    subtitle:
      "Timed Goethe, telc, and Aufnahmeprüfung exam simulations across Reading, Listening, Writing, and Speaking.",
    eyebrow: `${info.label} · SUBDIVISION 04`,
    theme: "exam",
  };
}

export function getFallbackSubdivisionsForLevel(rawLevel: string): SubdivisionFolderItem[] {
  const info = getLevelInfo(rawLevel);
  const isTrackComingSoon = COMING_SOON_LEVELS.has(info.levelKey);
  const grammarTitle = info.isStudienkolleg
    ? "02 · Syllabus, Formulas & C-Test Grammar"
    : info.isPflege
      ? "02 · Clinical Grammar & Documentation"
      : "02 · Step-by-Step Grammar Lessons";
  const labTitle = info.isPflege
    ? "03 · Clinical Dialogues, Hören & ISBAR Lab"
    : "03 · Listening & Reading Lessons (Hören & Lesen)";

  return [
    {
      slug: "01-vocabulary",
      indexLabel: "SUBDIVISION 01 · VOCABULARY",
      title: "01 · Core Vocabulary & Flashcards",
      subtitle: `Essential ${info.label} words, articles, and example sentences with native German audio and plain English meanings.`,
      badge: isTrackComingSoon ? "COMING SOON" : "CORE DECKS",
      theme: "academy",
      href: `/academy/${info.levelKey}/01-vocabulary`,
      metaItems: ["Word + Sentence Audio", "Plain English"],
      comingSoon: isTrackComingSoon,
    },
    {
      slug: "02-grammar",
      indexLabel: "SUBDIVISION 02 · GRAMMAR",
      title: grammarTitle,
      subtitle: info.isStudienkolleg
        ? `Structured ${info.label} university syllabus, textbook formula sheets (ohne Taschenrechner), and academic C-Test practice.`
        : `Clear ${info.label} German grammar lessons, sentence structure rules, and guided practice workbooks.`,
      badge: isTrackComingSoon ? "COMING SOON" : "GRAMMAR LESSONS",
      theme: "grammar",
      href: `/academy/${info.levelKey}/02-grammar`,
      metaItems: info.isStudienkolleg
        ? ["Formelsammlung", "Ohne Taschenrechner"]
        : ["Clear English Rules", "Guided Practice"],
      comingSoon: isTrackComingSoon,
    },
    {
      slug: "03-hoeren-lesen",
      indexLabel: "SUBDIVISION 03 · LISTENING & READING",
      title: labTitle,
      subtitle: `Real-life ${info.label} German listening tracks, reading passages, shadowing, and comprehension lessons.`,
      badge: isTrackComingSoon ? "COMING SOON" : "STUDIO AUDIO",
      theme: "audio",
      href: `/academy/${info.levelKey}/03-hoeren-lesen`,
      metaItems: ["Studio German Audio", "Reading & Shadowing"],
      comingSoon: isTrackComingSoon,
    },
    {
      slug: "04-modelltests",
      indexLabel: "SUBDIVISION 04 · PRACTICE EXAMS",
      title: "04 · Full Practice Exams (Modelltests)",
      subtitle: `Timed Goethe/telc ${info.label} exam rooms across Reading, Listening, Writing, and AI-evaluated Speaking.`,
      badge: isTrackComingSoon ? "COMING SOON" : "PRACTICE EXAMS",
      theme: "exam",
      href: `/academy/${info.levelKey}/04-modelltests`,
      metaItems: ["Focus Timer", "AI Grading"],
      comingSoon: isTrackComingSoon,
    },
  ];
}
