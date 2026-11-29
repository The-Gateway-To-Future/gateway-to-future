/**
 * Gateway To Future (GTF) — Modular AI Skill Contracts
 *
 * Strictly uses our existing Google AI Pro / Gemini API and optional Groq stack
 * with deterministic local fallback — zero new paid third-party subscriptions.
 */

import type { MistakeCode } from "@/lib/mistake-dna/taxonomy";

export type AiSkillId =
  | "mistake_dna_schreiben_coach"
  | "speaking_examiner_coach"
  | "shadowing_phonetics_coach"
  | "pathway_readiness_advisor";

export type ResolvedAiEngine = "gemini" | "groq" | "offline-heuristic";

export interface AiSkillDefinition {
  id: AiSkillId;
  version: string;
  name: string;
  purpose: string;
  preferredEngine: "gemini" | "groq";
  temperature: number;
  timeoutMs: number;
  supportedLanguages: readonly string[];
  securityPolicy: string;
}

export interface StructuredSkillInvocationResult<T> {
  ok: boolean;
  engine: ResolvedAiEngine;
  data: T | null;
  latencyMs: number;
  error?: string;
}

export interface MistakeCoachingNote {
  code: MistakeCode;
  ruleDe: string;
  tipHinglish: string;
  nextDrillHref: string;
}
