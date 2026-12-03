/**
 * Gateway To Future (GTF) — Lead & Student Triage + Next-Step Routing Helper
 *
 * Pure TypeScript module (safe for both client components and server API routes).
 * Routes incoming enquiries and diagnostic snapshots to the right GTF track,
 * next study action, employer-gating status, and calm, transparent INR pack fit.
 */

import {
  INR_PRICING_TIERS,
  checkoutLink,
  type PricingTierKey,
} from "@/lib/config";
import type { PathwayTrackId } from "@/lib/pathway-readiness";

export type DiagnosticGoal =
  | "studienkolleg_uni"
  | "ausbildung_dual"
  | "pflege_medizin"
  | "german_only";

export type SelfReportedCefr = "A0" | "A1" | "A2" | "B1" | "B2" | "C1";

export interface StudentTriageInput {
  goal: DiagnosticGoal;
  currentCefr: SelfReportedCefr;
  /** Optional readiness score from PathwayReadinessEngine (0–100) */
  readinessScore?: number;
  /** Number of Mistake-DNA patterns currently due for spaced review */
  dueMistakesCount?: number;
  /** Mistake-DNA codes triggered during a diagnostic snapshot or recent attempt */
  triggeredMistakeCodes?: string[];
  /** Number of verified regulatory milestones completed */
  completedMilestonesCount?: number;
  /** Optional free-text focus note (e.g., from enquiry form) */
  notes?: string;
}

export interface TriageActionLink {
  title: string;
  reason: string;
  href: string;
  ctaLabel: string;
}

export interface StudentTriageResult {
  goal: DiagnosticGoal;
  trackId: PathwayTrackId;
  divisionCode: "DIV-01" | "DIV-03" | "DIV-04" | "DIV-05";
  targetCefr: "B1" | "B2";
  cefrGapLevels: number;
  priorityTier: "dossier_ready_review" | "exam_benchmark" | "foundation_builder";
  headline: string;
  primaryBlocker: string;
  hinglishCoachingLine: string;
  employerGateStatus: "eligible_to_check" | "gates_pending" | "not_applicable";
  recommendedNextStep: TriageActionLink;
  secondaryStep: TriageActionLink;
  recommendedPack: {
    tierKey: PricingTierKey;
    title: string;
    shortTitle: string;
    formattedPrice: string;
    calmReason: string;
    href: string;
  };
  routingTags: string[];
}

const CEFR_ORDER: Record<SelfReportedCefr, number> = {
  A0: 0,
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
};

function nextCefrLevelSlug(current: SelfReportedCefr): "a1" | "a2" | "b1" | "b2" | "c1" {
  if (current === "A0") return "a1";
  if (current === "A1") return "a2";
  if (current === "A2") return "b1";
  if (current === "B1") return "b2";
  return "c1";
}

function goalToPathwayTrack(goal: DiagnosticGoal): PathwayTrackId {
  if (goal === "ausbildung_dual") return "ausbildung_dual";
  if (goal === "pflege_medizin") return "pflege_medizin";
  return "studienkolleg_uni";
}

export function triageStudentProfile(input: StudentTriageInput): StudentTriageResult {
  const trackId = goalToPathwayTrack(input.goal);
  const targetCefr: "B1" | "B2" =
    input.goal === "ausbildung_dual" ? "B1" : "B2";

  const currentRank = CEFR_ORDER[input.currentCefr] ?? 0;
  const targetRank = CEFR_ORDER[targetCefr];
  const cefrGapLevels = Math.max(0, targetRank - currentRank);
  const dueMistakes = Math.max(0, input.dueMistakesCount ?? 0);
  const triggeredCount = (input.triggeredMistakeCodes || []).length;
  const readiness = typeof input.readinessScore === "number" ? input.readinessScore : null;

  const divisionCode: StudentTriageResult["divisionCode"] =
    input.goal === "pflege_medizin"
      ? "DIV-03"
      : input.goal === "studienkolleg_uni"
        ? "DIV-04"
        : input.goal === "ausbildung_dual"
          ? "DIV-05"
          : "DIV-01";

  const priorityTier: StudentTriageResult["priorityTier"] =
    cefrGapLevels === 0 && (readiness === null || readiness >= 60)
      ? "dossier_ready_review"
      : cefrGapLevels <= 1
        ? "exam_benchmark"
        : "foundation_builder";

  const employerGateStatus: StudentTriageResult["employerGateStatus"] =
    input.goal === "ausbildung_dual" || input.goal === "pflege_medizin"
      ? cefrGapLevels === 0 && dueMistakes <= 2 && (readiness === null || readiness >= 65)
        ? "eligible_to_check"
        : "gates_pending"
      : "not_applicable";

  // 1. Primary blocker & recommended immediate free workspace action
  let primaryBlocker = "";
  let recommendedNextStep: TriageActionLink;
  let secondaryStep: TriageActionLink;

  if (triggeredCount > 0 || dueMistakes >= 3) {
    primaryBlocker = `${Math.max(triggeredCount, dueMistakes)} recurring German exam ${
      Math.max(triggeredCount, dueMistakes) === 1 ? "trap" : "traps"
    } spotted (grammar/word-order precision).`;
    recommendedNextStep = {
      title: "Clear your flagged Mistake-DNA traps first",
      reason:
        "A 5-minute spaced drill repairs recurring kasus, Nebensatz, and Hören errors before your next timed mock.",
      href: "/mistake-dna",
      ctaLabel: "Open 5-Min Mistake-DNA",
    };
  } else if (input.goal === "studienkolleg_uni" && currentRank >= CEFR_ORDER.B1) {
    primaryBlocker =
      "Aufnahmeprüfung C-Test accuracy & Ohne-Taschenrechner math speed decide public Studienkolleg admission.";
    recommendedNextStep = {
      title: "Run a Studienkolleg C-Test & Math Sprint",
      reason:
        "Benchmark real TU Berlin / LMU / RWTH half-word C-Tests and non-calculator math before filing uni-assist.",
      href: "/studienkolleg",
      ctaLabel: "Start Studienkolleg Lab",
    };
  } else if (cefrGapLevels === 0) {
    const examSlug = targetCefr.toLowerCase();
    primaryBlocker = `You meet the ${targetCefr} level baseline — next gate is proving ≥60% under timed exam conditions and checking dossier milestones.`;
    recommendedNextStep = {
      title: `Take a Proctored ${targetCefr} Modelltest`,
      reason: `Verify Lesen, Hören, Schreiben, and Sprechen module pass gates for your ${targetCefr} target.`,
      href: `/exam/${examSlug}/lesen`,
      ctaLabel: `Open ${targetCefr} Proctor Exam`,
    };
  } else {
    const nextSlug = nextCefrLevelSlug(input.currentCefr);
    primaryBlocker = `Bridge from ${input.currentCefr} to ${targetCefr} (${cefrGapLevels} CEFR ${
      cefrGapLevels === 1 ? "level" : "levels"
    } remaining) with structured vocabulary, grammar, and Hören reps.`;
    recommendedNextStep = {
      title: `Continue structured ${nextSlug.toUpperCase()} Academy Track`,
      reason: `Build clean ${nextSlug.toUpperCase()} fundamentals with workbook drills and SHA-verified Hören shadowing.`,
      href: `/academy/${nextSlug}/01-wortschatz`,
      ctaLabel: `Open ${nextSlug.toUpperCase()} Academy`,
    };
  }

  // Secondary workspace action
  if (input.goal === "ausbildung_dual" || input.goal === "pflege_medizin") {
    secondaryStep = {
      title: "Check 16-Employer Readiness Gates & Dossier",
      reason:
        "See exactly which language, Mistake-DNA, and regulatory milestones unlock German hospital & dual-training matching.",
      href: "/pathways#employer-readiness",
      ctaLabel: "View Employer Gates",
    };
  } else if (input.goal === "studienkolleg_uni") {
    secondaryStep = {
      title: "Audit APS, anabin & Sperrkonto Milestones",
      reason:
        "Track your § 16b AufenthG checklist and calculate exact €11,904/yr Sperrkonto coverage.",
      href: "/pathways",
      ctaLabel: "Open Pathway Engine",
    };
  } else {
    const targetSlug = nextCefrLevelSlug(input.currentCefr);
    secondaryStep = {
      title: `Practice ${targetSlug.toUpperCase()} Hören Shadowing Lab`,
      reason:
        "Train native spoken pace, number/time traps, and pronunciation with verified studio audio.",
      href: `/academy/${targetSlug}/03-hoeren-lesen`,
      ctaLabel: "Open Hören Lab",
    };
  }

  // 2. Calm, non-pushy pack recommendation mapped strictly to verified INR_PRICING_TIERS
  let tierKey: PricingTierKey = "level_bundle";
  let productSlug = `level-${nextCefrLevelSlug(input.currentCefr)}-bundle`;
  let calmReason = "";

  if (input.goal === "studienkolleg_uni" && currentRank >= CEFR_ORDER.B1) {
    tierKey = "studienkolleg_track";
    productSlug = "studienkolleg-track";
    calmReason =
      "Fits candidates already at B1/B2 who want focused C-Tests, Fachmathematik sets, and FSP archives without paying for earlier A1–A2 levels.";
  } else if (cefrGapLevels >= 2) {
    tierKey = "all_access_pass";
    productSlug = "all-access-pass";
    calmReason =
      "Most practical when bridging multiple CEFR levels (A1→B2) plus Studienkolleg or exam tracks in one structured syllabus.";
  } else if (priorityTier === "dossier_ready_review") {
    tierKey = "consultation_session";
    productSlug = "berlin-advisory-consultation";
    calmReason =
      "Useful once your language baseline is ready and you want a 1:1 Berlin & India Advisory review of anabin, APS, or hospital/Ausbildung dossier steps.";
  } else if (cefrGapLevels === 1) {
    tierKey = "level_bundle";
    productSlug = `level-${targetCefr.toLowerCase()}-bundle`;
    calmReason = `Covers one focused CEFR stage (${targetCefr}) across Lesen, Hören, Schreiben, Sprechen, and digital workbooks.`;
  } else {
    tierKey = "single_module";
    productSlug = `single-module-${targetCefr.toLowerCase()}`;
    calmReason =
      "Lightweight option if you only want targeted practice for a single exam module or workbook.";
  }

  const tier = INR_PRICING_TIERS[tierKey];

  const headline =
    input.goal === "studienkolleg_uni"
      ? `Studienkolleg & Uni (§ 16b) · ${input.currentCefr} → ${targetCefr}`
      : input.goal === "pflege_medizin"
        ? `Pflege & Medizin (§ 16d / § 81a) · ${input.currentCefr} → ${targetCefr}`
        : input.goal === "ausbildung_dual"
          ? `Dual Ausbildung (§ 16a) · ${input.currentCefr} → ${targetCefr}`
          : `CEFR German Mastery · ${input.currentCefr} → ${targetCefr}`;

  const hinglishCoachingLine =
    priorityTier === "dossier_ready_review"
      ? `Aapka ${input.currentCefr} level track ke liye strong hai — ab mock exam score aur dossier checklist verify karo before applying.`
      : priorityTier === "exam_benchmark"
        ? `Sirf 1 CEFR jump bacha hai (${input.currentCefr} → ${targetCefr}). Daily 20-min Hören + Mistake-DNA drill se fast progress milega.`
        : `Zero pressure — pehle ${nextCefrLevelSlug(input.currentCefr).toUpperCase()} basics aur everyday speaking rhythm lock karo, phir mock exams aur dossier step-by-step unlock honge.`;

  const routingTags = [
    divisionCode,
    `goal:${input.goal}`,
    `cefr:${input.currentCefr}`,
    `target:${targetCefr}`,
    `priority:${priorityTier}`,
    `pack:${tierKey}`,
  ];

  return {
    goal: input.goal,
    trackId,
    divisionCode,
    targetCefr,
    cefrGapLevels,
    priorityTier,
    headline,
    primaryBlocker,
    hinglishCoachingLine,
    employerGateStatus,
    recommendedNextStep,
    secondaryStep,
    recommendedPack: {
      tierKey,
      title: tier.title,
      shortTitle: tier.shortTitle,
      formattedPrice: tier.formatted,
      calmReason,
      href: checkoutLink(productSlug, tier.title, tierKey),
    },
    routingTags,
  };
}

/**
 * Normalizes free-text enquiry payloads (from /api/enquiries) into a deterministic
 * triage routing object for Berlin & India Advisory follow-up.
 */
export function triageLeadEnquiry(input: {
  course?: string;
  level?: string;
  message?: string;
  source?: string;
}): StudentTriageResult {
  const combined = `${input.course || ""} ${input.level || ""} ${input.message || ""} ${input.source || ""}`.toLowerCase();

  let goal: DiagnosticGoal = "german_only";
  if (
    combined.includes("pflege") ||
    combined.includes("nurs") ||
    combined.includes("arzt") ||
    combined.includes("mbbs") ||
    combined.includes("medizin") ||
    combined.includes("fsp") ||
    combined.includes("anerkennung") ||
    combined.includes("81a")
  ) {
    goal = "pflege_medizin";
  } else if (
    combined.includes("studienkolleg") ||
    combined.includes("stk") ||
    combined.includes("t-kurs") ||
    combined.includes("m-kurs") ||
    combined.includes("w-kurs") ||
    combined.includes("g-kurs") ||
    combined.includes("t_kurs") ||
    combined.includes("m_kurs") ||
    combined.includes("uni-assist") ||
    combined.includes("aps")
  ) {
    goal = "studienkolleg_uni";
  } else if (
    combined.includes("ausbildung") ||
    combined.includes("hotel") ||
    combined.includes("logistic") ||
    combined.includes("ihk") ||
    combined.includes("16a")
  ) {
    goal = "ausbildung_dual";
  }

  let currentCefr: SelfReportedCefr = "A0";
  if (/\bb2\b/.test(combined)) currentCefr = "B2";
  else if (/\bb1\b/.test(combined)) currentCefr = "B1";
  else if (/\ba2\b/.test(combined)) currentCefr = "A2";
  else if (/\ba1\b/.test(combined)) currentCefr = "A1";

  return triageStudentProfile({
    goal,
    currentCefr,
    notes: input.message,
  });
}
