/**
 * Centralized "Coming Soon" & Legacy Guardrail Registry
 * ─────────────────────────────────────────────────────────────────────────────
 * Locks incomplete, duplicate, mismatched-question, or lag-prone legacy items
 * behind a clean "Coming Soon" state so learners never land on broken screens.
 */

export interface ComingSoonMeta {
  title?: string;
  reason: string;
  badge?: string;
  recommendedHref: string;
  recommendedLabel: string;
}

/**
 * Exact duplicate catalog entries that mirror another canonical workbook ID.
 * Filtered out of topic lists to prevent clutter and redundant cards.
 */
export const DUPLICATE_WORKBOOK_IDS = new Set<string>([
  "dossier-stk-w-kurs-stk_w_kurs_vwl_und_bwl_grundlagen",
  "dossier-stk-g-kurs-stk_g_kurs_deutsche_geschichte_1945_bis_heute",
  "pflege_modul_1_anamnese_und_patientenaufnahme",
  "pflege_modul_2_dienstuebergabe_und_pflegebericht",
  "wb-pflege-modul-1-anamnese-und-patientenaufnahme",
  "wb-pflege-modul-2-dienstuebergabe-und-pflegebericht",
  "wb_mat_deutsch_b2_komplette_grammatik_122_saeulen_gesamtwerk",
  "wb_mat_deutsch_b2_komplette_grammatik_architektur",
  "wb-a2-from-drive",
  "wb-b1-from-drive",
]);

/**
 * Incomplete, placeholder, or lag-prone legacy workbooks/topics locked behind
 * a clear "Coming Soon" notice while A1–B2 core content is prioritized.
 */
const COMING_SOON_TOPIC_MAP: Record<string, ComingSoonMeta> = {
  // Legacy Studienkolleg dossiers whose PDFs/question sets are being re-authored
  "gtf-stk-g-kurs-stk_g_kurs_deutsche_geschichte_1945_bis_heute": {
    reason:
      "Das G-Kurs Geschichts-Dossier wird derzeit auf das neue Prüfungsformat umgestellt. Nutzen Sie in der Zwischenzeit den G-Kurs Modelltest und die Formelsammlung.",
    badge: "COMING SOON",
    recommendedHref: "/academy/g_kurs/04-modelltests",
    recommendedLabel: "G-Kurs Modelltest öffnen",
  },
  "gtf-stk-w-kurs-stk_w_kurs_vwl_und_bwl_grundlagen": {
    reason:
      "Das W-Kurs VWL/BWL-Dossier wird derzeit neu redigiert. Nutzen Sie stattdessen die W-Kurs Formelsammlung und den Aufnahmeprüfungs-Simulator.",
    badge: "COMING SOON",
    recommendedHref: "/academy/w_kurs/04-modelltests",
    recommendedLabel: "W-Kurs Modelltest öffnen",
  },
  "stk-guide-aufnahmepruefung-m-und-t-kurs": {
    reason:
      "Der M-/T-Kurs Master-Guide wird überarbeitet. Nutzen Sie das aktive Mathematik- & C-Test-Training im Studienkolleg Hub.",
    badge: "COMING SOON",
    recommendedHref: "/studienkolleg",
    recommendedLabel: "Studienkolleg Practice Sets",
  },
  "stk-mathematik-1-fachbegriffe-und-gleichungen": {
    reason:
      "Mathematik Band 1 wird auf KaTeX-Übungsaufgaben aktualisiert. Öffnen Sie stattdessen das aktive Aufnahmeprüfung-Mathematik-Set.",
    badge: "COMING SOON",
    recommendedHref: "/academy/t_kurs/02-grammar/wb-factory-stk-math-batch1",
    recommendedLabel: "Mathematik-Set öffnen",
  },
  "stk_aufnahme_deutsch-stk-de-tu-berlin-01": {
    reason:
      "Die TU-Berlin C-Test-Altklausur 01 wird derzeit interaktiv digitalisiert. Nutzen Sie das aktive C-Test-Übungsset.",
    badge: "COMING SOON",
    recommendedHref: "/academy/m_kurs/02-grammar/wb-factory-stk-ctest-batch1",
    recommendedLabel: "C-Test Training öffnen",
  },
  "stk_aufnahme_deutsch-stk-de-tu-berlin-02": {
    reason:
      "Die TU-Berlin C-Test-Altklausur 02 wird derzeit interaktiv digitalisiert. Nutzen Sie das aktive C-Test-Übungsset.",
    badge: "COMING SOON",
    recommendedHref: "/academy/m_kurs/02-grammar/wb-factory-stk-ctest-batch1",
    recommendedLabel: "C-Test Training öffnen",
  },
  "stk_aufnahme_deutsch-stk-de-tu-berlin-03": {
    reason:
      "Die TU-Berlin C-Test-Altklausur 03 wird derzeit interaktiv digitalisiert. Nutzen Sie das aktive C-Test-Übungsset.",
    badge: "COMING SOON",
    recommendedHref: "/academy/m_kurs/02-grammar/wb-factory-stk-ctest-batch1",
    recommendedLabel: "C-Test Training öffnen",
  },
  "stk_aufnahme_deutsch-stk-de-fu-berlin-04": {
    reason:
      "Die FU-Berlin C-Test-Altklausur 04 wird derzeit interaktiv digitalisiert. Nutzen Sie das aktive C-Test-Übungsset.",
    badge: "COMING SOON",
    recommendedHref: "/academy/m_kurs/02-grammar/wb-factory-stk-ctest-batch1",
    recommendedLabel: "C-Test Training öffnen",
  },

  // Heavy >1MB legacy B2 PDF monolith (lag-prone on mobile) — replaced by crisp interactive B2 122-Säulen pillars
  "wb_mat_combined_deutsch_b2_c1_gesamtwerk_122_saeulen_first": {
    reason:
      "Das große PDF-Gesamtwerk wird für schnelles mobiles Laden in kompakte Kapitel aufgeteilt. Alle interaktiven B2 122-Säulen Grammatik-Module sind bereits sofort verfügbar.",
    badge: "COMING SOON",
    recommendedHref: "/academy/b2/02-grammar",
    recommendedLabel: "B2 Grammatik-Säulen öffnen",
  },

  // Clinical Pflege modules currently paused while prioritizing Core German A1–B2
  "pflege-clinical-hub": {
    reason:
      "Der klinische ISBAR-Simulator befindet sich in der finalen Qualitätsprüfung. Starten Sie in der Zwischenzeit mit B2 Fachsprache & Beruf.",
    badge: "COMING SOON",
    recommendedHref: "/academy/b2",
    recommendedLabel: "B2 Fachsprache öffnen",
  },
  "pflege-dialogues": {
    reason:
      "Die Stationsdialoge & klinischen Redemittel werden derzeit finalisiert. Nutzen Sie in der Zwischenzeit die aktiven B1- und B2-Module.",
    badge: "COMING SOON",
    recommendedHref: "/academy/b2",
    recommendedLabel: "B2 Module öffnen",
  },
  "pflege-modul-1": {
    reason:
      "Pflege-Modul 1 wird für den kommenden Fachsprache-Release aktualisiert. Nutzen Sie die aktiven B1/B2-Hör- und Lesemodule.",
    badge: "COMING SOON",
    recommendedHref: "/academy/b2",
    recommendedLabel: "Zur B2 Academy",
  },
  "pflege-modul-2": {
    reason:
      "Pflege-Modul 2 wird für den kommenden Fachsprache-Release aktualisiert. Nutzen Sie die aktiven B1/B2-Hör- und Lesemodule.",
    badge: "COMING SOON",
    recommendedHref: "/academy/b2",
    recommendedLabel: "Zur B2 Academy",
  },
  "wb-b1-gtf-b1-krankenhaus-und-pflege-berlin": {
    reason:
      "Das Arbeitsbuch Krankenhaus & Pflege wird derzeit überarbeitet. Nutzen Sie die aktiven B1- und B2-Arbeitsmodule.",
    badge: "COMING SOON",
    recommendedHref: "/academy/b1",
    recommendedLabel: "Zur B1 Academy",
  },
};

/**
 * Tracks without full dedicated exam banks/workbooks yet.
 */
export const COMING_SOON_LEVELS = new Set<string>([
  "ausbildung_it",
  "ausbildung_hotelfach",
  "ausbildung",
]);

export function isDuplicateWorkbookId(id: string): boolean {
  return DUPLICATE_WORKBOOK_IDS.has((id || "").trim().toLowerCase());
}

export function getComingSoonMeta(
  topicOrWorkbookId: string,
  levelKey?: string,
): ComingSoonMeta | null {
  const normId = decodeURIComponent(topicOrWorkbookId || "").trim().toLowerCase();
  const normLevel = (levelKey || "").trim().toLowerCase();

  if (normLevel && COMING_SOON_LEVELS.has(normLevel)) {
    return {
      reason:
        "Dieser Ausbildungspfad befindet sich im Aufbau. Alle CEFR-Module (A1, A2, B1, B2 und C1) sind vollständig aktiv.",
      badge: "COMING SOON",
      recommendedHref: "/academy",
      recommendedLabel: "Zur A1–C1 Academy",
    };
  }

  if (normId && COMING_SOON_TOPIC_MAP[normId]) {
    return COMING_SOON_TOPIC_MAP[normId];
  }

  if (normId && DUPLICATE_WORKBOOK_IDS.has(normId)) {
    return {
      reason:
        "Dieses ältere Archiv-Dossier wurde durch überarbeitete interaktive Module ersetzt.",
      badge: "COMING SOON",
      recommendedHref:
        normLevel && ["a1", "a2", "b1", "b2", "c1"].includes(normLevel)
          ? `/academy/${normLevel}`
          : "/academy",
      recommendedLabel: "Aktive Module öffnen",
    };
  }

  return null;
}

export function isComingSoonTopic(topicOrWorkbookId: string, levelKey?: string): boolean {
  return getComingSoonMeta(topicOrWorkbookId, levelKey) !== null;
}
