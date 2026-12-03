/**
 * Gateway To Future (GTF) — Structured Content Expansion & Workflow Layer
 *
 * Provides typed schemas for expanding Studienkolleg drills, Hören comprehension
 * depth coaching (without altering SHA-verified audio bindings), and Guided Track
 * blueprints across CEFR, Studienkolleg, Ausbildung, and Pflege pathways.
 */

import type { MistakeCode } from "@/lib/mistake-dna/taxonomy";
import type { PathwayTrackId } from "@/lib/pathway-readiness";

export type ContentWorkflowStatus = "verified_live" | "staged_pack" | "needs_audio_render";

export interface ContentPackMeta {
  packId: string;
  divisionCode: "DIV-01" | "DIV-03" | "DIV-04" | "DIV-05";
  title: string;
  status: ContentWorkflowStatus;
  itemCount: number;
  verifiedAgainst: string;
}

export interface HoerenDistractorRule {
  id: string;
  labelDe: string;
  patternTitle: string;
  exampleTrapDe: string;
  hinglishDecode: string;
  linkedMistakeCode: MistakeCode;
}

export interface HoerenComprehensionGuide {
  level: "a1" | "a2" | "b1" | "b2" | "c1";
  examFormat: string;
  playbackRule: string;
  highFrequencySignals: string[];
  distractorRules: HoerenDistractorRule[];
  preListenChecklist: string[];
}

export interface GuidedTrackMilestone {
  stage: number;
  title: string;
  focusArea: string;
  targetMetric: string;
  href: string;
  ctaLabel: string;
}

export interface GuidedTrackBlueprint {
  id: PathwayTrackId;
  code: string;
  title: string;
  legalBasis: string;
  targetCefr: "B1" | "B2";
  typicalPrepFocus: string;
  stages: GuidedTrackMilestone[];
  linkedMistakeCodes: MistakeCode[];
}
