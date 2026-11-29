/**
 * Gateway To Future (GTF) — Unified Server AI Provider Helper
 *
 * Centralizes Gemini (Google AI Pro / Gemini API) and Groq structured-JSON
 * and multimodal audio invocations with strict timeouts, clean JSON fence
 * stripping, and zero slow/redundant retry loops.
 *
 * Server-only: never import from client components.
 */

import { serverEnv } from "@/lib/server/env";
import type { StructuredSkillInvocationResult } from "./types";

const DEFAULT_TIMEOUT_MS = 18000;

/**
 * Extracts a JSON object safely even if a model wraps output in ```json fences
 * or prepends brief whitespace.
 */
export function parseModelJsonSafe<T = Record<string, unknown>>(raw: string): T | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;

  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const firstBrace = unfenced.indexOf("{");
    const lastBrace = unfenced.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(unfenced.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callGeminiJson<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  timeoutMs: number;
}): Promise<T> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    serverEnv.geminiModel,
  )}:generateContent?key=${encodeURIComponent(serverEnv.geminiApiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: params.systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
      generationConfig: {
        temperature: params.temperature,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(params.timeoutMs),
  });

  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const parsed = parseModelJsonSafe<T>(rawText);
  if (!parsed) {
    throw new Error("Gemini returned unparseable JSON");
  }
  return parsed;
}

async function callGroqJson<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  timeoutMs: number;
}): Promise<T> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serverEnv.groqApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: serverEnv.groqModel,
      temperature: params.temperature,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(params.timeoutMs),
  });

  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const rawText = payload?.choices?.[0]?.message?.content || "";
  const parsed = parseModelJsonSafe<T>(rawText);
  if (!parsed) {
    throw new Error("Groq returned unparseable JSON");
  }
  return parsed;
}

/**
 * Invokes a structured-JSON AI skill preferring Gemini (Google AI Pro stack)
 * or Groq based on configuration, with bounded single-pass latency.
 */
export async function invokeStructuredJsonSkill<T = Record<string, unknown>>(params: {
  systemPrompt: string;
  userPrompt: string;
  preferredEngine?: "gemini" | "groq";
  temperature?: number;
  timeoutMs?: number;
}): Promise<StructuredSkillInvocationResult<T>> {
  const startedAt = Date.now();
  const temperature = params.temperature ?? 0.25;
  const timeoutMs = params.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const preferred = params.preferredEngine ?? "gemini";

  const order: ("gemini" | "groq")[] =
    preferred === "groq" ? ["groq", "gemini"] : ["gemini", "groq"];

  let lastError: string | undefined;

  for (const engine of order) {
    if (engine === "gemini" && !serverEnv.geminiApiKey) continue;
    if (engine === "groq" && !serverEnv.groqApiKey) continue;

    try {
      const data =
        engine === "gemini"
          ? await callGeminiJson<T>({
              systemPrompt: params.systemPrompt,
              userPrompt: params.userPrompt,
              temperature,
              timeoutMs,
            })
          : await callGroqJson<T>({
              systemPrompt: params.systemPrompt,
              userPrompt: params.userPrompt,
              temperature,
              timeoutMs,
            });
      return {
        ok: true,
        engine,
        data,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`[gtf-ai] ${engine} structured skill fallback:`, lastError);
    }
  }

  return {
    ok: false,
    engine: "offline-heuristic",
    data: null,
    latencyMs: Date.now() - startedAt,
    error: lastError,
  };
}

/**
 * Native multimodal audio evaluation via Gemini (Google AI Pro stack).
 * Bounded timeout prevents hung serverless functions on poor connections.
 */
export async function invokeGeminiAudioJsonSkill<T = Record<string, unknown>>(params: {
  systemPrompt?: string;
  userPrompt: string;
  audioBuffer: Buffer;
  mimeType: string;
  temperature?: number;
  timeoutMs?: number;
}): Promise<StructuredSkillInvocationResult<T>> {
  const startedAt = Date.now();
  if (!serverEnv.geminiApiKey) {
    return {
      ok: false,
      engine: "offline-heuristic",
      data: null,
      latencyMs: 0,
      error: "GEMINI_API_KEY not configured",
    };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    serverEnv.geminiModel,
  )}:generateContent?key=${encodeURIComponent(serverEnv.geminiApiKey)}`;

  try {
    const requestBody: Record<string, unknown> = {
      contents: [
        {
          role: "user",
          parts: [
            { text: params.userPrompt },
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.audioBuffer.toString("base64"),
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: params.temperature ?? 0.2,
        responseMimeType: "application/json",
      },
    };

    if (params.systemPrompt) {
      requestBody.systemInstruction = { parts: [{ text: params.systemPrompt }] };
    }

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(params.timeoutMs ?? 22000),
    });

    if (!res.ok) {
      throw new Error(`Gemini multimodal HTTP ${res.status}`);
    }

    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = parseModelJsonSafe<T>(rawText);
    if (!parsed) {
      throw new Error("Gemini multimodal returned unparseable JSON");
    }

    return {
      ok: true,
      engine: "gemini",
      data: parsed,
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn("[gtf-ai] Gemini multimodal audio fallback:", message);
    return {
      ok: false,
      engine: "offline-heuristic",
      data: null,
      latencyMs: Date.now() - startedAt,
      error: message,
    };
  }
}

/**
 * Optional Groq Whisper transcription helper (used only when GROQ_API_KEY is present).
 */
export async function transcribeAudioWithGroqWhisper(
  audioFile: File,
  timeoutMs = 18000,
): Promise<string | null> {
  if (!serverEnv.groqApiKey) return null;
  const form = new FormData();
  form.append("file", audioFile, audioFile.name || "sprechen.webm");
  form.append("model", serverEnv.groqWhisperModel);
  form.append("language", "de");
  form.append("response_format", "json");

  try {
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serverEnv.groqApiKey}`,
      },
      body: form,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    const text = (data.text || "").trim();
    return text || null;
  } catch {
    return null;
  }
}
