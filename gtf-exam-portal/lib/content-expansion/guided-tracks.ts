/**
 * Gateway To Future (GTF) — Guided Track Blueprints
 *
 * Connects CEFR Academy modules, Hören comprehension labs, Studienkolleg drills,
 * Mistake-DNA weak-spot mastery, and regulatory dossier stages into a transparent
 * step-by-step progression for each Germany pathway.
 */

import type { ContentPackMeta, GuidedTrackBlueprint } from "./types";
import type { PathwayTrackId } from "@/lib/pathway-readiness";

export const GUIDED_TRACK_BLUEPRINTS: Record<PathwayTrackId, GuidedTrackBlueprint> = {
  studienkolleg_uni: {
    id: "studienkolleg_uni",
    code: "TRACK-STK-16B",
    title: "Studienkolleg & Public University Guided Track",
    legalBasis: "§ 16b AufenthG · APS India · anabin · uni-assist",
    targetCefr: "B2",
    typicalPrepFocus: "A1–B2 German + C-Test half-word speed + Ohne-Taschenrechner Math",
    linkedMistakeCodes: [
      "WORD_ORDER_WEIL",
      "CASE_DAT_WECHSEL",
      "LESEN_SYNONYM_PARAPHRASE",
      "CONNECTOR_COHERENCE",
    ],
    stages: [
      {
        stage: 1,
        title: "Verify H+ Eligibility & APS Timeline",
        focusArea: "anabin.kmk.org & APS India readiness",
        targetMetric: "Passport + 10th/12th + APS started",
        href: "/pathways#dossier-checklist",
        ctaLabel: "Open Checklist",
      },
      {
        stage: 2,
        title: "Build B1–B2 Core + Hören Precision",
        focusArea: "Structured CEFR workbooks & shadowing",
        targetMetric: "≥60% across Lesen, Hören, Schreiben, Sprechen",
        href: "/exam/b1/lesen",
        ctaLabel: "Run B1 Benchmark",
      },
      {
        stage: 3,
        title: "Master Aufnahmeprüfung C-Test & Math",
        focusArea: "6 university C-Tests + 18 non-calculator drills",
        targetMetric: "≥65% C-Test accuracy under 10-min timer",
        href: "/studienkolleg",
        ctaLabel: "Open STK Lab",
      },
      {
        stage: 4,
        title: "Eliminate Recurring Mistake-DNA Traps",
        focusArea: "Spaced repetition on grammar & reading traps",
        targetMetric: "≤2 overdue Mistake-DNA patterns",
        href: "/mistake-dna",
        ctaLabel: "Open Mistake-DNA",
      },
    ],
  },
  ausbildung_dual: {
    id: "ausbildung_dual",
    code: "TRACK-AUS-16A",
    title: "Dual Ausbildung Guided Track (IHK / Pflege / Hospitality / Logistics)",
    legalBasis: "§ 16a AufenthG · Ausbildungsvertrag · BA Approval",
    targetCefr: "B1",
    typicalPrepFocus: "Certified B1 German + DIN 5008 dossier + interview fluency",
    linkedMistakeCodes: [
      "REGISTER_SIE_DU",
      "WORD_ORDER_INVERSION",
      "HOEREN_TIME_TRAP",
      "PRONUNCIATION_UMLAUT_CH",
    ],
    stages: [
      {
        stage: 1,
        title: "Lock B1 Language & Workplace Register",
        focusArea: "Formal Sie emails, Hören announcements & Sprechen",
        targetMetric: "Verified B1 Modelltest ≥60%",
        href: "/exam/b1/lesen",
        ctaLabel: "Take B1 Exam",
      },
      {
        stage: 2,
        title: "Clear Speaking & Grammar Traps",
        focusArea: "Shadowing + Mistake-DNA spaced mastery",
        targetMetric: "≤2 overdue Mistake-DNA patterns",
        href: "/mistake-dna",
        ctaLabel: "Run Mistake-DNA",
      },
      {
        stage: 3,
        title: "Prepare DIN 5008 Lebenslauf & Anschreiben",
        focusArea: "ATS-ready German CV & Zeugnis translation",
        targetMetric: "4+ regulatory milestones verified",
        href: "/ausbildung-os",
        ctaLabel: "Open Ausbildung OS",
      },
      {
        stage: 4,
        title: "Pass Employer Readiness Gate",
        focusArea: "Readiness-gated match across 16 German employers",
        targetMetric: "Readiness ≥65 + B1 + Dossier ready",
        href: "/pathways#employer-readiness",
        ctaLabel: "Check Employer Gates",
      },
    ],
  },
  pflege_medizin: {
    id: "pflege_medizin",
    code: "TRACK-MED-81A",
    title: "Pflege & Medizin Anerkennung Guided Track",
    legalBasis: "§ 16d / § 81a AufenthG · PflBG / LÄK · Defizitbescheid",
    targetCefr: "B2",
    typicalPrepFocus: "Certified B2 German + Clinical ISBAR / FSP + Hospital Dossier",
    linkedMistakeCodes: [
      "REGISTER_SIE_DU",
      "CASE_AKK_DAT_VERBS",
      "HOEREN_NEGATION_DIST",
      "PRONUNCIATION_UMLAUT_CH",
    ],
    stages: [
      {
        stage: 1,
        title: "Achieve Verified B2 Language Benchmark",
        focusArea: "B2 Lesen, Hören, Schreiben & Sprechen exam pass",
        targetMetric: "B2 Modelltest ≥60% per module",
        href: "/exam/b2/lesen",
        ctaLabel: "Take B2 Exam",
      },
      {
        stage: 2,
        title: "Train Clinical Communication & Shadowing",
        focusArea: "Pflege ward terminology, ISBAR & patient handovers",
        targetMetric: "B2 Hören & Pflege Hub modules complete",
        href: "/pflege",
        ctaLabel: "Open Pflege Hub",
      },
      {
        stage: 3,
        title: "Compile Degree, Council & Defizitbescheid File",
        focusArea: "Good Standing, clinical logbook & Landesamt check",
        targetMetric: "5+ healthcare dossier milestones verified",
        href: "/pathways#dossier-checklist",
        ctaLabel: "Audit Dossier",
      },
      {
        stage: 4,
        title: "Unlock Hospital Network Readiness Gate",
        focusArea: "Readiness-gated review for 14 German hospital targets",
        targetMetric: "Readiness ≥75 + B2 + ≤2 overdue traps",
        href: "/pathways#employer-readiness",
        ctaLabel: "Check Hospital Gates",
      },
    ],
  },
};

export const GUIDED_TRACKS_META: ContentPackMeta = {
  packId: "gtf-guided-tracks-v3",
  divisionCode: "DIV-01",
  title: "Guided Track Blueprints (§ 16b Studienkolleg, § 16a Ausbildung, § 16d/§ 81a Pflege)",
  status: "verified_live",
  itemCount: Object.keys(GUIDED_TRACK_BLUEPRINTS).length,
  verifiedAgainst: "GTF Enterprise Divisional Architecture (DIV-01 through DIV-06)",
};
