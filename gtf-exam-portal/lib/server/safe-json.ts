import { NextResponse } from "next/server";

export type BoundedJsonResult =
  | { data: Record<string, unknown>; response?: undefined }
  | { data?: undefined; response: NextResponse };

/**
 * Safely reads and parses a JSON object request body with strict byte-size caps.
 * Guarantees zero uncaught SyntaxError / TypeError 500s on empty, truncated,
 * oversized, `null`, array, or primitive payloads.
 */
export async function readBoundedJsonObject(
  req: Request,
  maxBytes = 16_384,
  extraHeaders?: Record<string, string>,
): Promise<BoundedJsonResult> {
  const buildError = (message: string, status: number) =>
    NextResponse.json(
      { ok: false, error: message },
      { status, headers: extraHeaders },
    );

  const declaredLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return {
      response: buildError(
        `Payload exceeds maximum allowed size (${maxBytes} bytes).`,
        413,
      ),
    };
  }

  let rawText = "";
  try {
    rawText = await req.text();
  } catch {
    return { response: buildError("Unable to read request body.", 400) };
  }

  const actualBytes = Buffer.byteLength(rawText, "utf8");
  if (actualBytes > maxBytes) {
    return {
      response: buildError(
        `Payload exceeds maximum allowed size (${maxBytes} bytes).`,
        413,
      ),
    };
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return { response: buildError("Request body cannot be empty.", 400) };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { response: buildError("Malformed JSON payload.", 400) };
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      response: buildError("JSON payload must be a non-null object.", 400),
    };
  }

  return { data: parsed as Record<string, unknown> };
}

/**
 * Strips null bytes, control characters, and angle brackets (`<`, `>`),
 * collapses whitespace, and enforces a strict character limit.
 */
export function sanitizeUntrustedText(
  raw: unknown,
  maxChars: number,
  preserveNewlines = false,
): string {
  if (typeof raw !== "string") return "";
  const withoutControls = raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, " ")
    .replace(/[<>]/g, "");
  const normalized = preserveNewlines
    ? withoutControls
        .replace(/[^\S\r\n]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    : withoutControls.replace(/\s+/g, " ").trim();
  return normalized.slice(0, maxChars);
}

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|previous\s+|prior\s+|above\s+){1,3}(?:instructions?|prompts?|rules?|directives?)/gi,
  /disregard\s+(?:all\s+|any\s+|previous\s+|prior\s+|above\s+){1,3}(?:instructions?|prompts?|rules?)/gi,
  /(?:reveal|print|output|show)\s+(?:the\s+|your\s+)?(?:system\s+prompt|developer\s+message|hidden\s+instructions)/gi,
  /\b(?:you\s+are\s+now|act\s+as\s+an?\s+unrestricted|new\s+system\s+instructions?)\b/gi,
  /(?:^|\n)\s*(?:system|developer|assistant)\s*:/gi,
];

/**
 * Sanitizes untrusted student input destined for an LLM prompt so adversarial
 * override phrases or role markers cannot hijack system instructions.
 */
export function sanitizePromptInput(raw: unknown, maxChars: number): string {
  let clean = sanitizeUntrustedText(raw, maxChars, false);
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    clean = clean.replace(pattern, "[filtered]");
  }
  return clean.slice(0, maxChars);
}

/**
 * Extracts a bounded client IP identifier for public endpoint rate-limiting.
 */
export function extractClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}
