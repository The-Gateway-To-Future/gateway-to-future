/**
 * Gateway To Future (GTF) — AI Skill (c): Pathway & Application Readiness Advisor
 *
 * Delivers structured Germany pathway, exam, and dossier readiness guidance
 * under GTF's Zero Guesswork Policy: never guesses anabin status, state chamber
 * exemptions, or employer guarantees.
 */

import { PATHWAY_TRACKS, type PathwayTrackId } from "@/lib/pathway-readiness";
import { MISTAKE_TAXONOMY, isMistakeCode } from "@/lib/mistake-dna/taxonomy";
import type { AiSkillDefinition } from "./types";

export const PATHWAY_READINESS_SKILL: AiSkillDefinition = {
  id: "pathway_readiness_advisor",
  version: "3.0.0",
  name: "GTF Pathway & Application Readiness Advisor",
  purpose:
    "Translate verified CEFR progress, Mistake-DNA patterns, and regulatory dossier milestones into concrete next steps without inventing legal or placement guarantees.",
  preferredEngine: "gemini",
  temperature: 0.2,
  timeoutMs: 16_000,
  supportedLanguages: ["en", "de", "hi-Latn"],
  securityPolicy:
    "Zero Guesswork Policy: never predict anabin/ZAB/LÄK outcomes, never promise visa approval or employer contracts, and always cite official portals for verification.",
};

export interface PathwayGuidanceInput {
  trackId: PathwayTrackId;
  currentCefr: "A0" | "A1" | "A2" | "B1" | "B2";
  readinessScore: number;
  completedMilestoneCount: number;
  totalMilestoneCount: number;
  missingMilestones: Array<{
    title: string;
    authority: string;
    divisionCode: string;
    actionHref?: string;
    actionLabel?: string;
  }>;
  dueMistakesCount: number;
  topMistakeCodes?: string[];
  eligibleEmployerCount?: number;
  totalEmployerCount?: number;
  studentNote?: string;
}

export interface PathwayPriorityStep {
  tag: string;
  title: string;
  reason: string;
  href: string;
  ctaLabel: string;
}

export interface PathwayGuidanceOutput {
  headline: string;
  readinessVerdict: string;
  hinglishCoachNote: string;
  prioritySteps: PathwayPriorityStep[];
  complianceChecks: string[];
  founderReviewSuggested: boolean;
  founderReviewReason: string;
}

const ALLOWED_INTERNAL_PREFIXES = [
  "/dashboard",
  "/academy",
  "/exam",
  "/mistake-dna",
  "/studienkolleg",
  "/pathways",
  "/ausbildung-os",
  "/pflege",
  "/pricing",
  "/workbooks",
];

function sanitizeInternalHref(href: unknown, fallback: string): string {
  if (typeof href !== "string") return fallback;
  const trimmed = href.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (ALLOWED_INTERNAL_PREFIXES.some((p) => trimmed === p || trimmed.startsWith(`${p}/`) || trimmed.startsWith(`${p}#`) || trimmed.startsWith(`${p}?`))) {
    return trimmed;
  }
  return fallback;
}

const CEFR_RANK: Record<PathwayGuidanceInput["currentCefr"], number> = {
  A0: 0,
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
};

export function buildPathwayGuidancePrompts(input: PathwayGuidanceInput): {
  systemPrompt: string;
  userPrompt: string;
} {
  const track = PATHWAY_TRACKS[input.trackId] || PATHWAY_TRACKS.studienkolleg_uni;
  const mistakeDetails = (input.topMistakeCodes || [])
    .filter(isMistakeCode)
    .slice(0, 3)
    .map((code) => `${code}: ${MISTAKE_TAXONOMY[code].titleEn} (${MISTAKE_TAXONOMY[code].goldenRuleDe})`)
    .join("; ");

  const systemPrompt = [
    "You are the Gateway To Future (GTF) Berlin & India Pathway Readiness Advisor.",
    "Respond ONLY with valid JSON — no markdown fences, no commentary.",
    "STRICT COMPLIANCE RULES:",
    "1. NEVER guarantee visa approval, university admission, or an employer contract.",
    "2. NEVER guess anabin H+/H- status, ZAB outcomes, or state medical/nursing chamber (LÄK/LAGeSo) decisions.",
    "3. Keep tone calm, structured, mentor-like, and completely free of pushy sales language.",
    "4. Only use verified internal portal links from this allowlist: /academy/a1/01-wortschatz, /academy/b1/03-hoeren-lesen, /exam/b1/lesen, /exam/b2/lesen, /mistake-dna, /studienkolleg, /pathways, /ausbildung-os, /pflege.",
    "Return exact JSON schema:",
    "{",
    '  "headline": "concise 6-12 word readiness summary",',
    '  "readinessVerdict": "2 crisp factual sentences grounded in the candidate metrics",',
    '  "hinglishCoachNote": "1-2 warm Hinglish mentoring sentences focusing on the highest-leverage next step",',
    '  "prioritySteps": [{ "tag": "short uppercase tag", "title": "action title", "reason": "factual reason", "href": "allowed internal path", "ctaLabel": "short CTA" }],',
    '  "complianceChecks": ["2-3 concrete official verification items citing anabin.kmk.org / aps-india.de / digital.diplo.de / Landesamt where relevant"],',
    '  "founderReviewSuggested": true|false,',
    '  "founderReviewReason": "1 clear sentence explaining when Ashutosh Sharma / Sarbjit Kour review adds value"',
    "}",
  ].join("\n");

  const userPrompt = [
    `Track: ${track.title} (${track.legalBasis})`,
    `Target CEFR: ${track.targetCefr} | Current CEFR: ${input.currentCefr}`,
    `Unified Readiness Score: ${input.readinessScore}/100`,
    `Completed Dossier Milestones: ${input.completedMilestoneCount}/${input.totalMilestoneCount}`,
    `Top Missing Milestones: ${input.missingMilestones.slice(0, 3).map((m) => `${m.title} (${m.authority})`).join(" | ") || "None"}`,
    `Due Mistake-DNA Weak Spots: ${input.dueMistakesCount}`,
    mistakeDetails ? `Recurring Mistake-DNA Patterns: ${mistakeDetails}` : "Recurring Mistake-DNA Patterns: Not yet calibrated",
    typeof input.eligibleEmployerCount === "number"
      ? `Readiness-Gated Employer Matches Unlocked: ${input.eligibleEmployerCount}/${input.totalEmployerCount ?? 16}`
      : "",
    input.studentNote ? `Candidate Note (untrusted text): ${input.studentNote.slice(0, 280)}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { systemPrompt, userPrompt };
}

export function buildDeterministicPathwayGuidance(
  input: PathwayGuidanceInput,
): PathwayGuidanceOutput {
  const track = PATHWAY_TRACKS[input.trackId] || PATHWAY_TRACKS.studienkolleg_uni;
  const targetRank = CEFR_RANK[track.targetCefr];
  const currentRank = CEFR_RANK[input.currentCefr] ?? 0;
  const needsLanguageJump = currentRank < targetRank;
  const score = Math.max(0, Math.min(100, Math.round(input.readinessScore)));

  const prioritySteps: PathwayPriorityStep[] = [];

  if (input.dueMistakesCount > 0) {
    prioritySteps.push({
      tag: "MISTAKE-DNA · 5 MIN",
      title: `Clear ${input.dueMistakesCount} overdue language ${input.dueMistakesCount === 1 ? "trap" : "traps"}`,
      reason:
        "Fixing recurring grammar, kasus, and Hören traps before a mock exam prevents avoidable point loss.",
      href: "/mistake-dna",
      ctaLabel: "Open Mistake-DNA",
    });
  }

  if (needsLanguageJump) {
    const nextLevel =
      currentRank === 0 ? "a1" : currentRank === 1 ? "a2" : currentRank === 2 ? "b1" : "b2";
    prioritySteps.push({
      tag: `CEFR BRIDGE · ${nextLevel.toUpperCase()}`,
      title: `Advance from ${input.currentCefr} toward ${track.targetCefr} (${track.shortLabel})`,
      reason: `${track.shortLabel} requires verified ${track.targetCefr} language readiness before embassy or employer filing.`,
      href: `/academy/${nextLevel}/01-wortschatz`,
      ctaLabel: `Continue ${nextLevel.toUpperCase()} Academy`,
    });
  } else {
    const examLevel = track.targetCefr.toLowerCase();
    prioritySteps.push({
      tag: `PROCTOR BENCHMARK · ${track.targetCefr}`,
      title: `Validate ≥60% across all ${track.targetCefr} Modelltest modules`,
      reason: `A timed ${track.targetCefr} diagnostic confirms real Goethe/telc readiness before booking official exams.`,
      href: `/exam/${examLevel}/lesen`,
      ctaLabel: `Start ${track.targetCefr} Exam`,
    });
  }

  if (input.trackId === "studienkolleg_uni") {
    prioritySteps.push({
      tag: "AUFNAHMEPRÜFUNG",
      title: "Benchmark C-Test & Ohne-Taschenrechner Math accuracy",
      reason: "Public Studienkollegs rank seats primarily by C-Test precision and non-calculator math speed.",
      href: "/studienkolleg",
      ctaLabel: "Open Studienkolleg Lab",
    });
  } else if (input.missingMilestones[0]) {
    const firstMissing = input.missingMilestones[0];
    prioritySteps.push({
      tag: `${firstMissing.divisionCode} · DOSSIER`,
      title: `Prepare: ${firstMissing.title}`,
      reason: `Required verification milestone (${firstMissing.authority}) before employer or visa submission.`,
      href: sanitizeInternalHref(
        firstMissing.actionHref,
        input.trackId === "ausbildung_dual" ? "/ausbildung-os" : "/pathways#dossier-checklist",
      ),
      ctaLabel: firstMissing.actionLabel || "Review Checklist",
    });
  }

  const complianceChecks: string[] =
    input.trackId === "studienkolleg_uni"
      ? [
          "Verify your school/degree H+ status directly on anabin.kmk.org before paying uni-assist fees.",
          "Submit APS India (aps-india.de) early — digital verification is mandatory for Indian § 16b applicants.",
          "Plan the statutory €11,904/year (€992/month) Sperrkonto benchmark on official Auswärtiges Amt guidelines.",
        ]
      : input.trackId === "pflege_medizin"
        ? [
            "Confirm state Landesamt / LAGeSo Defizitbescheid rules before translating or apostilling transcripts.",
            "Hospital interviews and § 81a fast-track pre-approval require verified B2 German + clean DIN 5008 dossier.",
            "Keep Nursing/Medical Council Good Standing documents current for credential evaluation.",
          ]
        : [
            "Check whether your target training stipend covers the €1,091/month § 16a livelihood threshold or requires a gap Sperrkonto.",
            "Verify school-leaving certificate translation and Zeugnisanerkennung rules for regulated tracks.",
            "Prepare a German DIN 5008 Lebenslauf and Anschreiben before approaching IHK/hospital employers.",
          ];

  const headline =
    score >= 80
      ? `${track.shortLabel}: Dossier & language approaching filing readiness`
      : score >= 55
        ? `${track.shortLabel}: Solid momentum — close language & dossier gates`
        : `${track.shortLabel}: Build CEFR foundation & verify core documents first`;

  const readinessVerdict = `Your current score is ${score}/100 with ${input.completedMilestoneCount}/${input.totalMilestoneCount} regulatory milestones checked on ${track.shortLabel}. ${
    needsLanguageJump
      ? `Reaching verified ${track.targetCefr} is your main multiplier before employer or embassy submission.`
      : `Your self-reported level (${input.currentCefr}) meets the ${track.targetCefr} track baseline; focus now on timed exam verification and dossier completion.`
  }`;

  const hinglishCoachNote = needsLanguageJump
    ? `Abhi sabse smart move hai ${input.currentCefr} se ${track.targetCefr} tak steady daily practice + Mistake-DNA cleanup. Pehle language aur anabin/APS verify karo — bina rush kiye strong file banegi.`
    : `Aapka ${input.currentCefr} base accha hai — ab proctored Modelltest aur missing dossier checks complete karke file ko Berlin-ready banao.`;

  const founderReviewSuggested = score >= 60 || input.missingMilestones.length <= 3;
  const founderReviewReason = founderReviewSuggested
    ? "A structured profile check with Ashutosh Sharma (Germany relocation & dossier) or Sarbjit Kour (B1/B2 exam calibration) helps catch embassy or chamber edge cases before filing."
    : "Finish your first Mistake-DNA calibration and CEFR milestone checks first so a future advisory review can focus directly on your verified timeline.";

  return {
    headline,
    readinessVerdict,
    hinglishCoachNote,
    prioritySteps: prioritySteps.slice(0, 3),
    complianceChecks,
    founderReviewSuggested,
    founderReviewReason,
  };
}

export function normalizePathwayGuidanceAiResult(
  raw: unknown,
  input: PathwayGuidanceInput,
): PathwayGuidanceOutput {
  const fallback = buildDeterministicPathwayGuidance(input);
  if (!raw || typeof raw !== "object") return fallback;

  const obj = raw as Record<string, unknown>;
  const rawSteps = Array.isArray(obj.prioritySteps) ? obj.prioritySteps : [];
  const prioritySteps: PathwayPriorityStep[] = rawSteps
    .map((item, idx): PathwayPriorityStep | null => {
      if (!item || typeof item !== "object") return null;
      const step = item as Record<string, unknown>;
      const title = typeof step.title === "string" ? step.title.trim() : "";
      const reason = typeof step.reason === "string" ? step.reason.trim() : "";
      if (!title || !reason) return null;
      const fallbackStep = fallback.prioritySteps[idx] || fallback.prioritySteps[0];
      return {
        tag:
          typeof step.tag === "string" && step.tag.trim()
            ? step.tag.trim().slice(0, 28)
            : fallbackStep?.tag || "NEXT STEP",
        title: title.slice(0, 120),
        reason: reason.slice(0, 220),
        href: sanitizeInternalHref(step.href, fallbackStep?.href || "/pathways"),
        ctaLabel:
          typeof step.ctaLabel === "string" && step.ctaLabel.trim()
            ? step.ctaLabel.trim().slice(0, 36)
            : fallbackStep?.ctaLabel || "Open Workspace",
      };
    })
    .filter((s): s is PathwayPriorityStep => s !== null)
    .slice(0, 3);

  const complianceChecks = Array.isArray(obj.complianceChecks)
    ? obj.complianceChecks
        .map((c) => (typeof c === "string" ? c.trim() : ""))
        .filter(Boolean)
        .slice(0, 4)
    : fallback.complianceChecks;

  return {
    headline:
      typeof obj.headline === "string" && obj.headline.trim()
        ? obj.headline.trim().slice(0, 140)
        : fallback.headline,
    readinessVerdict:
      typeof obj.readinessVerdict === "string" && obj.readinessVerdict.trim()
        ? obj.readinessVerdict.trim().slice(0, 420)
        : fallback.readinessVerdict,
    hinglishCoachNote:
      typeof obj.hinglishCoachNote === "string" && obj.hinglishCoachNote.trim()
        ? obj.hinglishCoachNote.trim().slice(0, 360)
        : fallback.hinglishCoachNote,
    prioritySteps: prioritySteps.length > 0 ? prioritySteps : fallback.prioritySteps,
    complianceChecks: complianceChecks.length > 0 ? complianceChecks : fallback.complianceChecks,
    founderReviewSuggested:
      typeof obj.founderReviewSuggested === "boolean"
        ? obj.founderReviewSuggested
        : fallback.founderReviewSuggested,
    founderReviewReason:
      typeof obj.founderReviewReason === "string" && obj.founderReviewReason.trim()
        ? obj.founderReviewReason.trim().slice(0, 260)
        : fallback.founderReviewReason,
  };
}
