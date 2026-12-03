import type { RoadmapWorkbookSummary } from "@/components/GuidedRoadmapTimeline";
import type { SubdivisionTheme } from "@/components/SubdivisionCard";
import { LEVEL_META, type DivisionKey, type SectionKey } from "@/lib/config";
import type { StudienkollegTrack } from "@/lib/types";
import { getCoreLabsForLevel, getGrammarPillarsForLevel } from "@/lib/curriculum-labs";
import {
  COMING_SOON_LEVELS,
  getComingSoonMeta,
  isDuplicateWorkbookId,
} from "@/lib/coming-soon";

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

export function filterWorkbooksForLevel(
  levelKey: string,
  workbooks: RoadmapWorkbookSummary[],
): RoadmapWorkbookSummary[] {
  const info = getLevelInfo(levelKey);

  return workbooks.filter((wb) => {
    if (isDuplicateWorkbookId(wb.id)) return false;
    const wbLvl = (wb.level || "").toLowerCase();
    const wbId = wb.id.toLowerCase();
    const wbTitle = wb.title.toLowerCase();
    const wbTrack = (wb.track || "").toLowerCase().replace("-", "_");

    if (info.isStudienkolleg) {
      if (wb.divisionId !== "studienkolleg") return false;
      const trackHyphen = info.levelKey.replace("_", "-");
      if (wbTrack === info.levelKey) return true;
      if (wbId.includes(info.levelKey) || wbId.includes(trackHyphen)) return true;
      if (wbTitle.includes(trackHyphen)) return true;
      if (
        (info.levelKey === "t_kurs" || info.levelKey === "m_kurs") &&
        (wbId.includes("m-und-t-kurs") ||
          wbId.includes("mathematik") ||
          wbId.includes("stk_aufnahme_deutsch") ||
          wbId.includes("stk-ctest") ||
          wbId.includes("stk-math"))
      ) {
        return true;
      }
      if (
        (info.levelKey === "w_kurs" || info.levelKey === "g_kurs") &&
        (wbId.includes("stk_aufnahme_deutsch") || wbId.includes("stk-ctest"))
      ) {
        return true;
      }
      return false;
    }

    if (info.isPflege) {
      return (
        wb.divisionId === "fachsprache_medizin" ||
        wbLvl.includes("pflege") ||
        wbId.includes("pflege") ||
        wbId.includes("fsp")
      );
    }

    // CEFR Language Academy (a1, a2, b1, b2)
    if (wb.divisionId === "studienkolleg") return false;
    if (wb.divisionId && wb.divisionId !== "sprachakademie") {
      // Allow B2 medical workbooks to stay in Pflege so Academy B2 remains crisp
      return false;
    }
    if (wbLvl.includes("kurs") || wbLvl.includes("pflege") || wbLvl.includes("stk")) {
      return false;
    }
    return (
      wbLvl === info.levelKey ||
      wbLvl.startsWith(info.levelKey) ||
      wbLvl.includes(info.levelKey)
    );
  });
}

export function classifyWorkbookModule(wb: RoadmapWorkbookSummary): CoreModuleSlug {
  const ct = (wb.contentType || "").toLowerCase();
  const explicitMod = (wb.module || "").toLowerCase();

  if (ct === "grammar" || explicitMod === "02-grammar") {
    return "02-grammar";
  }
  if (ct === "exam_lesen" || ct === "exam_hoeren" || explicitMod === "03-hoeren-lesen") {
    return "03-hoeren-lesen";
  }
  if (ct === "exam_schreiben" || ct === "exam_sprechen" || explicitMod === "04-modelltests") {
    return "04-modelltests";
  }

  const skill = (wb.skill || "").toLowerCase();
  const id = wb.id.toLowerCase();
  const title = wb.title.toLowerCase();

  if (
    id.includes("modelltest") ||
    id.includes("aufnahme_deutsch") ||
    id.includes("pruefungstraining") ||
    id.includes("vollsimulation") ||
    id.includes("vorbereitungsheft") ||
    title.includes("modelltest") ||
    title.includes("prüfungstraining") ||
    title.includes("vollsimulation") ||
    skill === "schreiben" ||
    skill === "sprechen"
  ) {
    return "04-modelltests";
  }
  if (
    skill === "hoeren" ||
    skill === "lesen" ||
    Boolean(wb.audioUrl) ||
    id.includes("hoeren") ||
    id.includes("lesen") ||
    id.includes("sprachbausteine") ||
    title.includes("hören") ||
    title.includes("lesen") ||
    title.includes("sprachbausteine")
  ) {
    return "03-hoeren-lesen";
  }
  return "02-grammar";
}

export function getSubdivisionsForLevel(
  levelSlug: string,
  workbooks: RoadmapWorkbookSummary[],
): {
  info: LevelHierarchyInfo;
  subdivisions: SubdivisionFolderItem[];
  dynamicChapters: SubdivisionTopicItem[];
} {
  const info = getLevelInfo(levelSlug);
  const levelWorkbooks = filterWorkbooksForLevel(info.levelKey, workbooks);

  const vocabCount =
    1 + levelWorkbooks.filter((w) => Array.isArray(w.flashcards) && w.flashcards.length > 0).length;
  const grammarWorkbooks = levelWorkbooks.filter(
    (w) =>
      classifyWorkbookModule(w) === "02-grammar" ||
      w.title.toLowerCase().startsWith(`${info.levelKey} grammatik`),
  );
  const labWorkbooks = levelWorkbooks.filter((w) => classifyWorkbookModule(w) === "03-hoeren-lesen");
  const testWorkbooks = levelWorkbooks.filter(
    (w) =>
      classifyWorkbookModule(w) === "04-modelltests" ||
      (info.isStudienkolleg && w.id.toLowerCase().includes("stk-math-ctest")),
  );

  const grammarTitle = info.isStudienkolleg
    ? "02 · Syllabus, Formulas & C-Test Grammar"
    : info.isPflege
    ? "02 · Clinical Grammar & Documentation"
    : "02 · Grammar Pillars (122 Säulen)";

  const labTitle = info.isPflege
    ? "03 · Clinical Dialogues, Hören & ISBAR Lab"
    : "03 · Hören & Lesen Lab";

  const isCefrAcademy = !info.isStudienkolleg && !info.isPflege;
  const isTrackComingSoon = COMING_SOON_LEVELS.has(info.levelKey);
  const coreLabs = isCefrAcademy
    ? getCoreLabsForLevel(info.levelKey).filter((lab) => lab.module === "03-hoeren-lesen")
    : [];
  const modelCoreLabsCount = isCefrAcademy
    ? getCoreLabsForLevel(info.levelKey).filter((lab) => lab.module === "04-modelltests").length
    : 0;
  const grammarPillars = isCefrAcademy ? getGrammarPillarsForLevel(info.levelKey) : [];
  const grammarTotal = new Set([
    ...grammarPillars.map((g) => g.id),
    ...grammarWorkbooks.map((w) => w.id),
  ]).size;
  const labTotal = new Set([
    ...coreLabs.map((l) => l.id),
    ...labWorkbooks.map((w) => w.id),
  ]).size;
  const labCount = labTotal > 0 ? labTotal : 2 + labWorkbooks.length;
  const totalExamModules = (isCefrAcademy ? 12 : 4) + modelCoreLabsCount + testWorkbooks.length;

  const subdivisions: SubdivisionFolderItem[] = [
    {
      slug: "01-vocabulary",
      indexLabel: "SUBDIVISION 01 · VOCABULARY",
      title: "01 · Core Vocabulary & Flashcards",
      subtitle: `Active recall decks for ${info.label} with native de-DE studio pronunciation and Hindi/English memory anchors.`,
      badge: isTrackComingSoon ? "COMING SOON" : `${vocabCount} DECK${vocabCount === 1 ? "" : "S"}`,
      theme: "academy",
      href: `/academy/${info.levelKey}/01-vocabulary`,
      metaItems: ["Native de-DE Audio", "Spaced Recall"],
      comingSoon: isTrackComingSoon,
    },
    {
      slug: "02-grammar",
      indexLabel: "SUBDIVISION 02 · ARCHITECTURE",
      title: grammarTitle,
      subtitle: info.isStudienkolleg
        ? `Structured ${info.label} university syllabus, textbook formula sheets (ohne Taschenrechner), and academic C-Test dossiers.`
        : `Structured ${info.label} grammar dossiers, 122 Säulen foundations, and interactive chapter workbooks.`,
      badge: isTrackComingSoon
        ? "COMING SOON"
        : `${Math.max(1, grammarTotal)} MODULE${grammarTotal === 1 ? "" : "S"}`,
      theme: "grammar",
      href: `/academy/${info.levelKey}/02-grammar`,
      metaItems: info.isStudienkolleg ? ["Formelsammlung", "Ohne Taschenrechner"] : ["122 Säulen", "PDF Dossiers"],
      comingSoon: isTrackComingSoon,
    },
    {
      slug: "03-hoeren-lesen",
      indexLabel: "SUBDIVISION 03 · AUDIO & READING",
      title: labTitle,
      subtitle: info.isPflege
        ? "Ward handover scripts, ISBAR structured clinical briefings, and hospital listening labs."
        : `Authentic ${info.label} studio listening tracks, reading passages, and comprehension answer sheets.`,
      badge: isTrackComingSoon
        ? "COMING SOON"
        : `${labCount} LAB${labCount === 1 ? "" : "S"}`,
      theme: "audio",
      href: `/academy/${info.levelKey}/03-hoeren-lesen`,
      metaItems: ["128 kbps Studio MP3", "Comprehension"],
      comingSoon: isTrackComingSoon,
    },
    {
      slug: "04-modelltests",
      indexLabel: "SUBDIVISION 04 · EXAMINATION",
      title: "04 · Official Modelltests",
      subtitle: info.isStudienkolleg
        ? `Timed ${info.label} Aufnahmeprüfung & Feststellungsprüfung simulations across all 4 exam parts.`
        : `Full ${info.label} Goethe & telc timed simulations (Modelltest 1–3) plus compact Prüfungstraining sets.`,
      badge: isTrackComingSoon ? "COMING SOON" : `${totalExamModules} TESTS`,
      theme: "exam",
      href: `/academy/${info.levelKey}/04-modelltests`,
      metaItems: isCefrAcademy ? ["Modelltest 1–3", "Timed + AI Grading"] : ["Timed Mode", "AI Grading"],
      comingSoon: isTrackComingSoon,
    },
  ];

  const dynamicChapters: SubdivisionTopicItem[] = levelWorkbooks.map((wb, idx) => {
    const targetModule = classifyWorkbookModule(wb);
    const comingSoonMeta = getComingSoonMeta(wb.id, info.levelKey);
    const chapterTheme: SubdivisionTheme =
      targetModule === "03-hoeren-lesen"
        ? "audio"
        : targetModule === "04-modelltests"
        ? "exam"
        : info.theme;
    return {
      id: wb.id,
      indexLabel: `CHAPTER ${String(idx + 1).padStart(2, "0")} · WORKBOOK`,
      title: cleanWorkbookTitle(wb.title),
      subtitle: wb.subtitle || `${wb.pages} pages · ${wb.topics.slice(0, 3).join(" · ")}`,
      badge: comingSoonMeta ? "COMING SOON" : `${wb.pages} PAGES`,
      theme: chapterTheme,
      href: `/academy/${info.levelKey}/${targetModule}/${encodeURIComponent(wb.id)}`,
      ctaLabel: comingSoonMeta ? "Coming Soon" : "Open Chapter",
      metaItems: [
        wb.skill ? wb.skill.toUpperCase() : "DOSSIER",
        `${wb.questionCount} Tasks`,
      ],
      kind: "workbook",
      workbookId: wb.id,
      comingSoon: Boolean(comingSoonMeta),
      comingSoonReason: comingSoonMeta?.reason,
    };
  });

  return { info, subdivisions, dynamicChapters };
}

export function getModuleMeta(
  levelInfo: LevelHierarchyInfo,
  moduleSlug: CoreModuleSlug,
): {
  title: string;
  eyebrow: string;
  subtitle: string;
  theme: SubdivisionTheme;
} {
  switch (moduleSlug) {
    case "01-vocabulary":
      return {
        eyebrow: `${levelInfo.label} · SUBDIVISION 01`,
        title: "01 · Core Vocabulary & Flashcards",
        subtitle: `Select a single flashcard deck below to open a focused active-recall workspace for ${levelInfo.label}.`,
        theme: "academy",
      };
    case "02-grammar":
      return {
        eyebrow: `${levelInfo.label} · SUBDIVISION 02`,
        title: levelInfo.isStudienkolleg
          ? "02 · Syllabus, Formulas & Grammar"
          : "02 · Grammar Pillars (122 Säulen)",
        subtitle: `Select one chapter or grammar dossier below to read and practice in isolation.`,
        theme: "grammar",
      };
    case "03-hoeren-lesen":
      return {
        eyebrow: `${levelInfo.label} · SUBDIVISION 03`,
        title: levelInfo.isPflege
          ? "03 · Clinical Dialogues, Hören & ISBAR Lab"
          : "03 · Hören & Lesen Lab",
        subtitle: `Select a listening or reading module below for focused audio and text comprehension training.`,
        theme: "audio",
      };
    case "04-modelltests":
      return {
        eyebrow: `${levelInfo.label} · SUBDIVISION 04`,
        title: "04 · Official Modelltests",
        subtitle: `Launch a single timed examination section or past-paper dossier for ${levelInfo.label}.`,
        theme: "exam",
      };
  }
}

export function getTopicsForSubdivision(
  levelSlug: string,
  rawModuleSlug: string,
  workbooks: RoadmapWorkbookSummary[],
): {
  info: LevelHierarchyInfo;
  moduleSlug: CoreModuleSlug;
  moduleMeta: ReturnType<typeof getModuleMeta>;
  topics: SubdivisionTopicItem[];
} {
  const info = getLevelInfo(levelSlug);
  const moduleSlug = normalizeModuleSlug(rawModuleSlug);
  const moduleMeta = getModuleMeta(info, moduleSlug);
  const levelWorkbooks = filterWorkbooksForLevel(info.levelKey, workbooks);
  const topics: SubdivisionTopicItem[] = [];

  if (moduleSlug === "01-vocabulary") {
    topics.push({
      id: "core-deck",
      indexLabel: "DECK 01 · CORE DECK",
      title: `${info.label} Core Smart Flashcards`,
      subtitle: `High-frequency ${info.label} vocabulary with native de-DE audio synthesis, phonetic transcription, and Hindi/English context.`,
      badge: "CORE DECK",
      theme: info.theme,
      href: `/academy/${info.levelKey}/01-vocabulary/core-deck`,
      ctaLabel: "Open Flashcards",
      metaItems: ["Audio Playback", "Mastery Sync"],
      kind: "flashcard-deck",
    });

    if (!info.isStudienkolleg && !info.isPflege) {
      const coreLabs = getCoreLabsForLevel(info.levelKey);
      coreLabs.forEach((lab) => {
        topics.push({
          id: `vocab-${lab.id}`,
          indexLabel: `DECK ${String(lab.index + 1).padStart(2, "0")} · WORTSCHATZ`,
          title: `${lab.title} — Wortschatz`,
          subtitle: `Fokussierte Karteikarten mit Beispielsätzen, Hindi/Englisch-Bedeutung & Aussprache für ${lab.title}.`,
          badge: "WORTSCHATZ",
          theme: "academy",
          href: `/academy/${info.levelKey}/01-vocabulary/${encodeURIComponent(`vocab-${lab.id}`)}`,
          ctaLabel: "Open Lab Vocab",
          metaItems: [lab.topics.slice(0, 2).join(" · "), "Audio Trainer"],
          kind: "workbook",
          workbookId: lab.id,
        });
      });
    }

    levelWorkbooks
      .filter((wb) => Array.isArray(wb.flashcards) && wb.flashcards.length > 0)
      .forEach((wb, i) => {
        const fcId = `wb-fc-${wb.id}`;
        topics.push({
          id: fcId,
          indexLabel: `DECK ${String(i + 12).padStart(2, "0")} · FACTORY DECK`,
          title: cleanWorkbookTitle(wb.title),
          subtitle: wb.subtitle || `Curated ${wb.flashcards?.length || 0}-card vocabulary deck.`,
          badge: `${wb.flashcards?.length || 0} CARDS`,
          theme: "academy",
          href: `/academy/${info.levelKey}/01-vocabulary/${encodeURIComponent(fcId)}`,
          ctaLabel: "Open Flashcards",
          metaItems: ["Factory JSON", "de-DE Audio"],
          kind: "flashcard-deck",
          workbookId: wb.id,
        });
      });
  } else if (moduleSlug === "02-grammar") {
    if (info.isStudienkolleg) {
      topics.push(
        {
          id: "stk-workspace",
          indexLabel: "WORKSPACE 01 · FORMELSAMMLUNG",
          title: `${info.label} Formelsammlung & Rechenbeispiele`,
          subtitle: `Lehrbuch-Formeln aus Mathematik, Physik, Chemie & VWL für ${info.label} — Prüfungsmodus: Ohne Taschenrechner.`,
          badge: "FORMELN",
          theme: "studienkolleg",
          href: `/academy/${info.levelKey}/02-grammar/stk-workspace`,
          ctaLabel: "Open Formelsammlung",
          metaItems: ["KaTeX Formeln", "Ohne Taschenrechner"],
          kind: "stk-tool",
        },
        {
          id: "stk-syllabus",
          indexLabel: "WORKSPACE 02 · SYLLABUS & PAPERS",
          title: `${info.label} 2-Semester-Lehrplan & Altklausuren`,
          subtitle: `Aufnahmeprüfung C-Tests, Universitäts-Altklausuren und 2-Semester-Lehrplan für ${info.label}.`,
          badge: "FSP ARCHIV",
          theme: "studienkolleg",
          href: `/academy/${info.levelKey}/02-grammar/stk-syllabus`,
          ctaLabel: "Open Syllabus",
          metaItems: ["2-Semester Map", "Past Papers"],
          kind: "stk-tool",
        },
      );
    }

    if (!info.isStudienkolleg && !info.isPflege) {
      const grammarPillars = getGrammarPillarsForLevel(info.levelKey);
      grammarPillars.forEach((pillar) => {
        topics.push({
          id: pillar.id,
          indexLabel: pillar.indexLabel,
          title: pillar.title,
          subtitle: pillar.subtitle,
          badge: pillar.badge,
          theme: "grammar",
          href: `/academy/${info.levelKey}/02-grammar/${encodeURIComponent(pillar.id)}`,
          ctaLabel: "Open Grammar Pillar",
          metaItems: [pillar.topics.slice(0, 2).join(" · "), "Theorie & Flashcards"],
          kind: "workbook",
          workbookId: pillar.id,
        });
      });
    }

    const grammarWorkbooks = levelWorkbooks.filter(
      (wb) =>
        classifyWorkbookModule(wb) === "02-grammar" ||
        wb.title.toLowerCase().startsWith(`${info.levelKey} grammatik`),
    );
    grammarWorkbooks.forEach((wb, i) => {
      if (topics.some((t) => t.id === wb.id)) return;
      const comingSoonMeta = getComingSoonMeta(wb.id, info.levelKey);
      topics.push({
        id: wb.id,
        indexLabel: `CHAPTER ${String(i + 1).padStart(2, "0")} · GRAMMAR`,
        title: cleanWorkbookTitle(wb.title),
        subtitle: wb.subtitle || `${wb.pages} pages · ${wb.topics.slice(0, 3).join(" · ")}`,
        badge: comingSoonMeta
          ? "COMING SOON"
          : wb.contentType === "grammar"
          ? "122 SÄULEN"
          : wb.questionCount > 0
          ? `${wb.questionCount} EXERCISES`
          : `${wb.pages} PAGES`,
        theme: "grammar",
        href: `/academy/${info.levelKey}/02-grammar/${encodeURIComponent(wb.id)}`,
        ctaLabel: comingSoonMeta
          ? "Coming Soon"
          : wb.contentType === "grammar"
          ? "Open Grammar Pillar"
          : "Open Grammar Lab",
        metaItems:
          wb.contentType === "grammar"
            ? [wb.topics.slice(0, 2).join(" · "), "Theorie & Flashcards"]
            : [`${wb.questionCount} Exercises`, "Regeln & Lösungen"],
        kind: "workbook",
        workbookId: wb.id,
        comingSoon: Boolean(comingSoonMeta),
        comingSoonReason: comingSoonMeta?.reason,
      });
    });

    if (grammarWorkbooks.length === 0 && !info.isStudienkolleg && info.isPflege) {
      topics.push({
        id: "exam-lesen",
        indexLabel: "LAB 01 · SPRACHBAUSTEINE",
        title: `${info.label} Lesen & Sprachbausteine Grammar Lab`,
        subtitle: `Interactive cloze grammar drills and reading structure training for ${info.label}.`,
        badge: "COMING SOON",
        theme: "grammar",
        href: `/academy/${info.levelKey}/02-grammar/exam-lesen`,
        ctaLabel: "Coming Soon",
        metaItems: ["Sprachbausteine", "Instant Key"],
        kind: "exam-simulator",
        examSection: "lesen",
        comingSoon: true,
        comingSoonReason: "Klinisches Grammatik-Modul in Vorbereitung — nutzen Sie derzeit A1–B2.",
      });
    }
  } else if (moduleSlug === "03-hoeren-lesen") {
    if (info.isPflege) {
      topics.push(
        {
          id: "pflege-clinical-hub",
          indexLabel: "CLINICAL LAB 01 · ISBAR",
          title: "ISBAR Shift Handover Simulator",
          subtitle:
            "Interactive German clinical shift-handover trainer (Identify, Situation, Background, Assessment, Recommendation).",
          badge: "COMING SOON",
          theme: "pflege",
          href: `/academy/${info.levelKey}/03-hoeren-lesen/pflege-clinical-hub`,
          ctaLabel: "Coming Soon",
          metaItems: ["ISBAR Protocol", "Shift Handover"],
          kind: "pflege-tool",
          comingSoon: true,
          comingSoonReason:
            "Der klinische ISBAR-Simulator befindet sich in der finalen Prüfung (Coming Soon).",
        },
        {
          id: "pflege-dialogues",
          indexLabel: "CLINICAL LAB 02 · DIALOGUES",
          title: "Clinical Ward Dialogues & Redemittel",
          subtitle:
            "Hospital patient intake dialogues, vitals briefing, and standardized FSP clinical Redemittel.",
          badge: "COMING SOON",
          theme: "pflege",
          href: `/academy/${info.levelKey}/03-hoeren-lesen/pflege-dialogues`,
          ctaLabel: "Coming Soon",
          metaItems: ["Ward Scenarios", "Clinical Redemittel"],
          kind: "pflege-tool",
          comingSoon: true,
          comingSoonReason:
            "Klinische Stationsdialoge befinden sich in der finalen Prüfung (Coming Soon).",
        },
      );
    } else if (!info.isStudienkolleg) {
      // Dedicated Exam Audio & Reading Labs ONLY (contentType: exam_hoeren | exam_lesen)
      const coreLabs = getCoreLabsForLevel(info.levelKey).filter(
        (lab) =>
          lab.module === "03-hoeren-lesen" &&
          (lab.contentType === "exam_hoeren" || lab.contentType === "exam_lesen"),
      );
      for (const lab of coreLabs) {
        topics.push({
          id: lab.id,
          indexLabel: lab.indexLabel,
          title: lab.title,
          subtitle: lab.subtitle,
          badge: lab.badge,
          theme: "audio",
          href: `/academy/${info.levelKey}/03-hoeren-lesen/${encodeURIComponent(lab.id)}`,
          ctaLabel: "Open Lab",
          metaItems: [
            `${lab.questions.length} Tasks`,
            lab.contentType === "exam_hoeren" && lab.audioUrl ? "128 kbps MP3" : "Reading Passages",
          ],
          kind: "workbook",
          workbookId: lab.id,
        });
      }
    }

    const labWorkbooks = levelWorkbooks.filter(
      (wb) => classifyWorkbookModule(wb) === "03-hoeren-lesen",
    );
    labWorkbooks.forEach((wb) => {
      if (topics.some((t) => t.id === wb.id)) return;
      const comingSoonMeta = getComingSoonMeta(wb.id, info.levelKey);
      topics.push({
        id: wb.id,
        indexLabel: `LAB ${String(topics.length + 1).padStart(2, "0")} · ${(wb.skill || "DOSSIER").toUpperCase()}`,
        title: cleanWorkbookTitle(wb.title),
        subtitle: wb.subtitle || `${wb.pages} pages · ${wb.topics.slice(0, 3).join(" · ")}`,
        badge: comingSoonMeta ? "COMING SOON" : wb.audioUrl ? "AUDIO + PDF" : `${wb.pages} PAGES`,
        theme: "audio",
        href: `/academy/${info.levelKey}/03-hoeren-lesen/${encodeURIComponent(wb.id)}`,
        ctaLabel: comingSoonMeta ? "Coming Soon" : "Open Lab",
        metaItems: [`${wb.questionCount} Tasks`, wb.audioUrl ? "128 kbps MP3" : "Reading"],
        kind: "workbook",
        workbookId: wb.id,
        comingSoon: Boolean(comingSoonMeta),
        comingSoonReason: comingSoonMeta?.reason,
      });
    });

    topics.push(
      {
        id: "lab-hoeren",
        indexLabel: "SIMULATOR · HÖREN",
        title: `${info.label} Studio Hören Lab`,
        subtitle: `Train listening comprehension with locked 1x/2x exam playback rules for ${info.label}.`,
        badge: "STUDIO AUDIO",
        theme: "audio",
        href: `/academy/${info.levelKey}/03-hoeren-lesen/lab-hoeren`,
        ctaLabel: "Launch Hören",
        metaItems: ["Native Audio", "Timed"],
        kind: "exam-simulator",
        examSection: "hoeren",
      },
      {
        id: "lab-lesen",
        indexLabel: "SIMULATOR · LESEN",
        title: `${info.label} Lesen & Comprehension Lab`,
        subtitle: `Train academic and real-world reading comprehension passages under timed ${info.label} conditions.`,
        badge: "READING LAB",
        theme: "audio",
        href: `/academy/${info.levelKey}/03-hoeren-lesen/lab-lesen`,
        ctaLabel: "Launch Lesen",
        metaItems: ["Reading Passages", "Auto-Scored"],
        kind: "exam-simulator",
        examSection: "lesen",
      },
    );
  } else if (moduleSlug === "04-modelltests") {
    const examParts: {
      id: string;
      section: SectionKey;
      indexLabel: string;
      title: string;
      subtitle: string;
      badge: string;
    }[] = [
      {
        id: "exam-lesen",
        section: "lesen",
        indexLabel: "PART 01 · READING",
        title: "Lesen & Sprachbausteine",
        subtitle: `Timed ${info.label} reading comprehension and structured grammar gap tests.`,
        badge: "MODUL 01",
      },
      {
        id: "exam-hoeren",
        section: "hoeren",
        indexLabel: "PART 02 · LISTENING",
        title: "Hören (Audio Simulation)",
        subtitle: `Authentic ${info.label} listening dialogues with native studio audio playback.`,
        badge: "MODUL 02",
      },
      {
        id: "exam-schreiben",
        section: "schreiben",
        indexLabel: "PART 03 · WRITING",
        title: "Schreiben (Guided & AI Evaluation)",
        subtitle: `Official ${info.label} formal letters, essays, and structured written tasks.`,
        badge: "MODUL 03",
      },
      {
        id: "exam-sprechen",
        section: "sprechen",
        indexLabel: "PART 04 · SPEAKING",
        title: "Sprechen (Oral Exam Simulator)",
        subtitle: `Oral examination prompts, examiner audio, and structured speaking practice for ${info.label}.`,
        badge: "MODUL 04",
      },
    ];

    for (const part of examParts) {
      topics.push({
        id: part.id,
        indexLabel: part.indexLabel,
        title: `Modelltest 1 · ${part.title}`,
        subtitle: part.subtitle,
        badge: part.badge,
        theme: part.section === "hoeren" ? "audio" : "exam",
        href: `/academy/${info.levelKey}/04-modelltests/${part.id}`,
        ctaLabel: `Open ${part.title.split(" ")[0]}`,
        metaItems: [info.label, "Modelltest 1"],
        kind: "exam-simulator",
        examSection: part.section,
        testId: `gtf-${info.examLevel}-modelltest-1`,
      });
    }

    if (!info.isStudienkolleg && !info.isPflege) {
      const m2TestId = `gtf-${info.examLevel}-modelltest-2`;
      const examPartsM2: {
        id: string;
        section: SectionKey;
        indexLabel: string;
        title: string;
        subtitle: string;
        badge: string;
      }[] = [
        {
          id: "exam-m2-lesen",
          section: "lesen",
          indexLabel: "SET 02 · READING",
          title: "Modelltest 2 · Lesen & Sprachbausteine",
          subtitle: `New timed ${info.label} Set #2 reading passages and grammar gap drills with full explanations.`,
          badge: "SET 2 · NEU",
        },
        {
          id: "exam-m2-hoeren",
          section: "hoeren",
          indexLabel: "SET 02 · LISTENING",
          title: "Modelltest 2 · Hören (Audio Simulation)",
          subtitle: `New ${info.label} Set #2 listening comprehension dialogues with studio MP3 audio & transcripts.`,
          badge: "SET 2 · AUDIO",
        },
        {
          id: "exam-m2-schreiben",
          section: "schreiben",
          indexLabel: "SET 02 · WRITING",
          title: "Modelltest 2 · Schreiben (AI Evaluation)",
          subtitle: `New ${info.label} Set #2 writing prompts with Leitpunkte and instant Goethe/telc AI feedback.`,
          badge: "SET 2 · NEU",
        },
        {
          id: "exam-m2-sprechen",
          section: "sprechen",
          indexLabel: "SET 02 · SPEAKING",
          title: "Modelltest 2 · Sprechen (Oral Simulator)",
          subtitle: `New ${info.label} Set #2 oral prompt cards, examiner audio, and structured speaking coaching.`,
          badge: "SET 2 · NEU",
        },
      ];

      for (const part of examPartsM2) {
        topics.push({
          id: part.id,
          indexLabel: part.indexLabel,
          title: part.title,
          subtitle: part.subtitle,
          badge: part.badge,
          theme: part.section === "hoeren" ? "audio" : "exam",
          href: `/academy/${info.levelKey}/04-modelltests/${part.id}`,
          ctaLabel:
          part.section === "lesen"
            ? "Open Lesen"
            : part.section === "hoeren"
              ? "Open Hören"
              : part.section === "schreiben"
                ? "Open Schreiben"
                : "Open Sprechen",
          metaItems: [info.label, "Modelltest 2"],
          kind: "exam-simulator",
          examSection: part.section,
          testId: m2TestId,
        });
      }

      const m3TestId = `gtf-${info.examLevel}-modelltest-3`;
      const examPartsM3: {
        id: string;
        section: SectionKey;
        indexLabel: string;
        title: string;
        subtitle: string;
        badge: string;
      }[] = [
        {
          id: "exam-m3-lesen",
          section: "lesen",
          indexLabel: "SET 03 · READING",
          title: "Modelltest 3 · Lesen & Sprachbausteine",
          subtitle: `New timed ${info.label} Set #3 reading passages and Sprachbausteine drills with complete answer keys.`,
          badge: "SET 3 · NEU",
        },
        {
          id: "exam-m3-hoeren",
          section: "hoeren",
          indexLabel: "SET 03 · LISTENING",
          title: "Modelltest 3 · Hören (Audio Simulation)",
          subtitle: `New ${info.label} Set #3 native neural studio audio dialogues with interactive transcript review.`,
          badge: "SET 3 · AUDIO",
        },
        {
          id: "exam-m3-schreiben",
          section: "schreiben",
          indexLabel: "SET 03 · WRITING",
          title: "Modelltest 3 · Schreiben (AI Evaluation)",
          subtitle: `New ${info.label} Set #3 writing tasks with official Leitpunkte and AI Goethe/telc grading.`,
          badge: "SET 3 · NEU",
        },
        {
          id: "exam-m3-sprechen",
          section: "sprechen",
          indexLabel: "SET 03 · SPEAKING",
          title: "Modelltest 3 · Sprechen (Oral Simulator)",
          subtitle: `New ${info.label} Set #3 oral exam cue cards, examiner prompts, and structured speaking feedback.`,
          badge: "SET 3 · NEU",
        },
      ];

      for (const part of examPartsM3) {
        topics.push({
          id: part.id,
          indexLabel: part.indexLabel,
          title: part.title,
          subtitle: part.subtitle,
          badge: part.badge,
          theme: part.section === "hoeren" ? "audio" : "exam",
          href: `/academy/${info.levelKey}/04-modelltests/${part.id}`,
          ctaLabel:
            part.section === "lesen"
              ? "Open Lesen"
              : part.section === "hoeren"
                ? "Open Hören"
                : part.section === "schreiben"
                  ? "Open Schreiben"
                  : "Open Sprechen",
          metaItems: [info.label, "Modelltest 3"],
          kind: "exam-simulator",
          examSection: part.section,
          testId: m3TestId,
        });
      }

      const modelCoreLabs = getCoreLabsForLevel(info.levelKey).filter(
        (lab) => lab.module === "04-modelltests",
      );
      modelCoreLabs.forEach((lab) => {
        if (topics.some((t) => t.id === lab.id)) return;
        topics.push({
          id: lab.id,
          indexLabel: lab.indexLabel,
          title: lab.title,
          subtitle: lab.subtitle,
          badge: lab.badge,
          theme: lab.contentType === "exam_sprechen" ? "audio" : "exam",
          href: `/academy/${info.levelKey}/04-modelltests/${encodeURIComponent(lab.id)}`,
          ctaLabel: "Open Paper",
          metaItems: [`${lab.questions.length} Tasks`, "Prüfungstraining"],
          kind: "workbook",
          workbookId: lab.id,
        });
      });
    }

    const testWorkbooks = levelWorkbooks.filter(
      (wb) =>
        classifyWorkbookModule(wb) === "04-modelltests" ||
        (info.isStudienkolleg && wb.id.toLowerCase().includes("stk-math-ctest")),
    );
    testWorkbooks.forEach((wb, i) => {
      if (topics.some((t) => t.id === wb.id)) return;
      const comingSoonMeta = getComingSoonMeta(wb.id, info.levelKey);
      topics.push({
        id: wb.id,
        indexLabel: `DOSSIER ${String(i + 1).padStart(2, "0")} · PAST PAPER`,
        title: cleanWorkbookTitle(wb.title),
        subtitle: wb.subtitle || `${wb.pages} pages · Authentic past-paper workbook.`,
        badge: comingSoonMeta ? "COMING SOON" : `${wb.pages} PAGES`,
        theme: "exam",
        href: `/academy/${info.levelKey}/04-modelltests/${encodeURIComponent(wb.id)}`,
        ctaLabel: comingSoonMeta ? "Coming Soon" : "Open Paper",
        metaItems: [`${wb.questionCount} Tasks`, "Musterlösung"],
        kind: "workbook",
        workbookId: wb.id,
        comingSoon: Boolean(comingSoonMeta),
        comingSoonReason: comingSoonMeta?.reason,
      });
    });
  }

  if (COMING_SOON_LEVELS.has(info.levelKey)) {
    const trackMeta = getComingSoonMeta("", info.levelKey);
    const gatedTopics = topics.map((t) => ({
      ...t,
      badge: "COMING SOON",
      ctaLabel: "Coming Soon",
      comingSoon: true,
      comingSoonReason:
        t.comingSoonReason ||
        trackMeta?.reason ||
        "This specialization track is currently in preparation and will unlock soon.",
    }));
    return { info, moduleSlug, moduleMeta, topics: gatedTopics };
  }

  return { info, moduleSlug, moduleMeta, topics };
}
