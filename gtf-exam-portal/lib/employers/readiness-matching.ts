/**
 * Gateway To Future (GTF) — Readiness-Gated 16-Employer Matching Engine
 *
 * Strictly grounded in the 16 verified German employer records from GTF's
 * B2B outreach registry (`gtf_b2b_hospital_leads.json` + Wave-1 Berlin UKB).
 *
 * Honesty & Compliance Guarantees:
 * - Never claims signed contracts, guaranteed seats, or invented vacancy counts.
 * - Never exposes raw HR email addresses or private phone numbers to public UI.
 * - Strictly gates employer surfacing behind 4 measurable candidate readiness gates
 *   (CEFR level, Pathway Readiness Score, Verified Dossier Milestones, Mistake-DNA hygiene)
 *   so only qualified, prepared candidates are surfaced for GTF B2B handoff.
 */

import type { PathwayTrackId } from "@/lib/pathway-readiness";

export type EmployerSector = "healthcare" | "hospitality" | "logistics";

export type EmployerRelationshipStage =
  | "Target Employer Outreach"
  | "Legacy Clinical Connection";

export type CandidateCefrLevel = "A0" | "A1" | "A2" | "B1" | "B2" | "C1";

export interface VerifiedEmployerProfile {
  id: string;
  name: string;
  city: string;
  region: string;
  sector: EmployerSector;
  roles: string[];
  legalPathway: string;
  compatibleTracks: PathwayTrackId[];
  relationshipStage: EmployerRelationshipStage;
  /** Minimum verified CEFR level before GTF can surface a candidate profile. */
  minCefr: "B1" | "B2";
  /** Minimum GTF Pathway Readiness Score (0–100). */
  minReadinessScore: number;
  /** Minimum verified regulatory/dossier milestones required. */
  minDossierMilestones: number;
  /** Maximum unresolved overdue Mistake-DNA patterns allowed before handoff. */
  maxOverdueMistakes: number;
  dossierFocus: string;
}

export const EMPLOYER_DIRECTORY_16: readonly VerifiedEmployerProfile[] = [
  {
    id: "B2B-HOSP-001",
    name: "Vivantes Netzwerk für Gesundheit GmbH",
    city: "Berlin",
    region: "Berlin",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "OTA", "ATA", "Assistenzarzt"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin", "ausbildung_dual"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 75,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 Pflege/Beruf, DIN 5008 CV, LAGeSo/Defizitbescheid status",
  },
  {
    id: "B2B-HOSP-002",
    name: "Charité – Universitätsmedizin Berlin",
    city: "Berlin",
    region: "Berlin",
    sector: "healthcare",
    roles: ["Pflegefachkraft (Intensiv/OP)", "Assistenzarzt"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 80,
    minDossierMilestones: 6,
    maxOverdueMistakes: 1,
    dossierFocus: "B2 clinical fluency, council Good Standing, complete clinical hour logbook",
  },
  {
    id: "B2B-HOSP-003",
    name: "LWL-Kliniken (Psychiatrie Verbund)",
    city: "Brandenburg / NRW",
    region: "NRW & Brandenburg",
    sector: "healthcare",
    roles: ["Heilerziehungspfleger", "Pflegefachkraft"],
    legalPathway: "§ 16d / § 16a AufenthG",
    compatibleTracks: ["pflege_medizin", "ausbildung_dual"],
    relationshipStage: "Legacy Clinical Connection",
    minCefr: "B2",
    minReadinessScore: 72,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 communication precision, recognition dossier, DIN 5008 CV",
  },
  {
    id: "B2B-HOSP-004",
    name: "Helios Klinikum Berlin-Buch",
    city: "Berlin",
    region: "Berlin",
    sector: "healthcare",
    roles: ["Pflegefachkräfte", "OTA", "ATA"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 75,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 Pflege certificate, certified degree translations, Anerkennung filing",
  },
  {
    id: "B2B-HOSP-005",
    name: "DRK Kliniken Berlin (Westend / Köpenick)",
    city: "Berlin",
    region: "Berlin",
    sector: "healthcare",
    roles: ["Pflegeausbildung", "Pflegefachkräfte", "ATA"],
    legalPathway: "§ 16a / § 16d AufenthG",
    compatibleTracks: ["ausbildung_dual", "pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B1",
    minReadinessScore: 68,
    minDossierMilestones: 4,
    maxOverdueMistakes: 2,
    dossierFocus: "B1+ (B2 preferred for Anerkennung), Zeugnisanerkennung, DIN 5008 Anschreiben",
  },
  {
    id: "B2B-HOSP-006",
    name: "Universitätsklinikum Heidelberg",
    city: "Heidelberg",
    region: "Baden-Württemberg",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "Fachkrankenpfleger"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 78,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 German + clinical handover competence, state recognition file",
  },
  {
    id: "B2B-HOSP-007",
    name: "Universitätsklinikum Köln",
    city: "Köln",
    region: "Nordrhein-Westfalen",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "OTA", "Assistenzarzt"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 76,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 certificate, verified degree + registration, DIN 5008 dossier",
  },
  {
    id: "B2B-HOSP-008",
    name: "Universitätsklinikum Düsseldorf",
    city: "Düsseldorf",
    region: "Nordrhein-Westfalen",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "Intensivpflegekraft"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 76,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 German, ICU/ward clinical documentation, NRW recognition readiness",
  },
  {
    id: "B2B-HOSP-009",
    name: "Universitätsklinikum Essen",
    city: "Essen",
    region: "Nordrhein-Westfalen",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "ATA", "OTA"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 75,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 German, clinical transcripts, complete DIN 5008 package",
  },
  {
    id: "B2B-HOSP-010",
    name: "Universitätsklinikum Frankfurt",
    city: "Frankfurt am Main",
    region: "Hessen",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "Assistenzarzt (Approbation)"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 78,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 / FSP preparation, Hessen recognition checklist, Good Standing",
  },
  {
    id: "B2B-HOSP-011",
    name: "Universitätsklinikum Freiburg",
    city: "Freiburg",
    region: "Baden-Württemberg",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "Fachkrankenschwester"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 76,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 German, verified clinical curriculum, recognition application",
  },
  {
    id: "B2B-HOSP-012",
    name: "Klinikum Stuttgart (Katharinenhospital)",
    city: "Stuttgart",
    region: "Baden-Württemberg",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "OTA"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 75,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 German, certified transcripts, DIN 5008 nursing application",
  },
  {
    id: "B2B-HOSP-013",
    name: "Sana Kliniken Berlin-Brandenburg",
    city: "Berlin / Sommerfeld",
    region: "Berlin & Brandenburg",
    sector: "healthcare",
    roles: ["Pflegefachkraft", "OTA", "Assistenzarzt"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 75,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 German, LAGeSo/Brandenburg Anerkennung file, DIN 5008 CV",
  },
  {
    id: "B2B-HOSP-014",
    name: "Unfallkrankenhaus Berlin (UKB)",
    city: "Berlin",
    region: "Berlin",
    sector: "healthcare",
    roles: ["Pflegefachkraft (Notaufnahme/Intensiv)", "OTA"],
    legalPathway: "§ 16d / § 81a AufenthG",
    compatibleTracks: ["pflege_medizin"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B2",
    minReadinessScore: 78,
    minDossierMilestones: 5,
    maxOverdueMistakes: 2,
    dossierFocus: "B2 clinical German, trauma/ICU ward readiness, DIN 5008 dossier",
  },
  {
    id: "B2B-HOTEL-001",
    name: "Motel One Group Berlin",
    city: "Berlin",
    region: "Berlin",
    sector: "hospitality",
    roles: ["Hotelfachmann/-frau (Ausbildung)"],
    legalPathway: "§ 16a AufenthG · IHK Berlin",
    compatibleTracks: ["ausbildung_dual"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B1",
    minReadinessScore: 65,
    minDossierMilestones: 4,
    maxOverdueMistakes: 2,
    dossierFocus: "Verified B1 speaking/register, 10th/12th translations, DIN 5008 CV",
  },
  {
    id: "B2B-LOG-001",
    name: "DHL Freight & Parcel Hub Berlin",
    city: "Berlin / Leipzig",
    region: "Berlin & Sachsen",
    sector: "logistics",
    roles: ["Fachkraft für Lagerlogistik", "Fachlagerist (Ausbildung)"],
    legalPathway: "§ 16a AufenthG · IHK",
    compatibleTracks: ["ausbildung_dual"],
    relationshipStage: "Target Employer Outreach",
    minCefr: "B1",
    minReadinessScore: 65,
    minDossierMilestones: 4,
    maxOverdueMistakes: 2,
    dossierFocus: "Verified B1 comprehension, school certificate equivalence, DIN 5008 CV",
  },
] as const;

export interface CandidateReadinessSnapshot {
  trackId: PathwayTrackId;
  currentCefr: CandidateCefrLevel;
  readinessScore: number;
  completedDossierMilestones: number;
  overdueMistakesCount: number;
  sectorFilter?: EmployerSector | "all";
}

export interface EmployerGateCheck {
  gate: "cefr" | "readiness_score" | "dossier_milestones" | "mistake_dna";
  label: string;
  passed: boolean;
  requirementText: string;
  currentText: string;
  remediationHref: string;
  remediationLabel: string;
}

export interface EmployerMatchEvaluation {
  employer: VerifiedEmployerProfile;
  status: "eligible" | "near_ready" | "locked";
  passedGates: number;
  totalGates: 4;
  gates: EmployerGateCheck[];
  /** True only when ALL 4 readiness gates pass — enforces strict candidate quality gating. */
  canRequestDossierReview: boolean;
}

export interface EmployerMatchingSummary {
  totalEmployers: number;
  eligibleCount: number;
  nearReadyCount: number;
  lockedCount: number;
  matches: EmployerMatchEvaluation[];
  candidatePolicyNote: string;
}

const CEFR_NUM: Record<CandidateCefrLevel, number> = {
  A0: 0,
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
};

export function inferCefrFromCompletedSteps(
  completedSteps: string[],
  fallback: CandidateCefrLevel = "A1",
): CandidateCefrLevel {
  const set = new Set(completedSteps || []);
  const countPrefix = (pref: string) =>
    (completedSteps || []).filter((s) => s.startsWith(pref)).length;

  if (countPrefix("C1-Step") >= 2) return "C1";
  if (countPrefix("B2-Step") >= 2 || set.has("PATHWAY_DOC_FASTTRACK_81A")) return "B2";
  if (countPrefix("B1-Step") >= 2 || set.has("AUSBILDUNG_OS_DOC_LANGUAGE_B1_B2")) return "B1";
  if (countPrefix("A2-Step") >= 2) return "A2";
  if (countPrefix("A1-Step") >= 1) return "A1";
  return fallback;
}

export function evaluateCandidateEmployerMatches(
  snapshot: CandidateReadinessSnapshot,
): EmployerMatchingSummary {
  const candidateCefrRank = CEFR_NUM[snapshot.currentCefr] ?? 0;
  const readiness = Math.max(0, Math.min(100, Math.round(snapshot.readinessScore)));
  const dossierDone = Math.max(0, Math.round(snapshot.completedDossierMilestones));
  const overdueMistakes = Math.max(0, Math.round(snapshot.overdueMistakesCount));

  const filteredEmployers = EMPLOYER_DIRECTORY_16.filter((emp) =>
    !snapshot.sectorFilter || snapshot.sectorFilter === "all"
      ? true
      : emp.sector === snapshot.sectorFilter,
  );

  const matches: EmployerMatchEvaluation[] = filteredEmployers.map((emp) => {
    const minCefrRank = CEFR_NUM[emp.minCefr];
    const cefrPassed = candidateCefrRank >= minCefrRank;
    const scorePassed = readiness >= emp.minReadinessScore;
    const dossierPassed = dossierDone >= emp.minDossierMilestones;
    const dnaPassed = overdueMistakes <= emp.maxOverdueMistakes;

    const gates: EmployerGateCheck[] = [
      {
        gate: "cefr",
        label: "Language Gate",
        passed: cefrPassed,
        requirementText: `≥ ${emp.minCefr}`,
        currentText: snapshot.currentCefr,
        remediationHref: `/exam/${emp.minCefr.toLowerCase()}/lesen`,
        remediationLabel: `Verify ${emp.minCefr} Exam`,
      },
      {
        gate: "readiness_score",
        label: "Readiness Score",
        passed: scorePassed,
        requirementText: `≥ ${emp.minReadinessScore}/100`,
        currentText: `${readiness}/100`,
        remediationHref: "/pathways",
        remediationLabel: "Boost Score",
      },
      {
        gate: "dossier_milestones",
        label: "Dossier Milestones",
        passed: dossierPassed,
        requirementText: `≥ ${emp.minDossierMilestones} verified`,
        currentText: `${dossierDone} verified`,
        remediationHref:
          emp.sector === "healthcare" ? "/pathways#dossier-checklist" : "/ausbildung-os",
        remediationLabel: "Complete Dossier",
      },
      {
        gate: "mistake_dna",
        label: "Mistake-DNA Hygiene",
        passed: dnaPassed,
        requirementText: `≤ ${emp.maxOverdueMistakes} overdue`,
        currentText: `${overdueMistakes} overdue`,
        remediationHref: "/mistake-dna",
        remediationLabel: "Clear Traps",
      },
    ];

    const passedGates = gates.filter((g) => g.passed).length;
    const status: EmployerMatchEvaluation["status"] =
      passedGates === 4 ? "eligible" : passedGates >= 2 ? "near_ready" : "locked";

    return {
      employer: emp,
      status,
      passedGates,
      totalGates: 4,
      gates,
      canRequestDossierReview: passedGates === 4,
    };
  });

  // Sort eligible first, then near_ready, then track-compatible, then alphabetical
  const statusWeight = { eligible: 0, near_ready: 1, locked: 2 };
  matches.sort((a, b) => {
    const sw = statusWeight[a.status] - statusWeight[b.status];
    if (sw !== 0) return sw;
    const aCompat = a.employer.compatibleTracks.includes(snapshot.trackId) ? 0 : 1;
    const bCompat = b.employer.compatibleTracks.includes(snapshot.trackId) ? 0 : 1;
    if (aCompat !== bCompat) return aCompat - bCompat;
    return b.passedGates - a.passedGates;
  });

  const eligibleCount = matches.filter((m) => m.status === "eligible").length;
  const nearReadyCount = matches.filter((m) => m.status === "near_ready").length;
  const lockedCount = matches.filter((m) => m.status === "locked").length;

  const candidatePolicyNote =
    eligibleCount > 0
      ? `${eligibleCount} of ${matches.length} German employer pathways currently pass all 4 GTF readiness gates. Dossier review & B2B presentation is coordinated through the GTF Berlin Advisory Desk — direct employer interviews remain subject to employer hiring windows.`
      : `0 of ${matches.length} employer pathways are currently unlocked. GTF gates B2B matching so German HR teams only receive verified, language-ready dossiers — clear the missing gates shown below to unlock matching.`;

  return {
    totalEmployers: matches.length,
    eligibleCount,
    nearReadyCount,
    lockedCount,
    matches,
    candidatePolicyNote,
  };
}
