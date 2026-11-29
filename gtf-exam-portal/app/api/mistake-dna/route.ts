import { NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/server/auth-session";
import {
  applySm2ReviewAdmin,
  listMistakeDnaAdmin,
  recordMistakeOccurrencesAdmin,
} from "@/lib/server/mistake-dna-admin";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/server/rate-limit";
import { readBoundedJsonObject, sanitizeUntrustedText } from "@/lib/server/safe-json";
import { isMistakeCode } from "@/lib/mistake-dna/taxonomy";
import type {
  MistakeOccurrenceInput,
  MistakeSource,
  Sm2Quality,
} from "@/lib/mistake-dna/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_SOURCES = new Set<MistakeSource>([
  "lesen",
  "hoeren",
  "schreiben",
  "sprechen",
  "workbook",
  "drill",
]);

function isSm2Quality(v: unknown): v is Sm2Quality {
  return v === 1 || v === 3 || v === 4 || v === 5;
}

export async function GET(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`mistake-dna:get:${auth.session.uid}`, {
    limit: 120,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  try {
    const records = await listMistakeDnaAdmin(auth.session.uid);
    return NextResponse.json(
      {
        ok: true,
        uid: auth.session.uid,
        records,
      },
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to load Mistake-DNA profile right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireVerifiedSession(req);
  if (auth.response) return auth.response;

  const rl = checkRateLimit(`mistake-dna:post:${auth.session.uid}`, {
    limit: 90,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.resetAt);

  const parsed = await readBoundedJsonObject(req, 32_768);
  if (parsed.response) return parsed.response;
  const body = parsed.data;

  try {
    if (body.action === "review") {
      if (!isMistakeCode(body.errorKey)) {
        return NextResponse.json(
          { ok: false, error: "Invalid Mistake-DNA errorKey." },
          { status: 400 },
        );
      }
      const qNum = typeof body.quality === "number" ? body.quality : Number(body.quality);
      if (!isSm2Quality(qNum)) {
        return NextResponse.json(
          { ok: false, error: "Invalid SM-2 review quality (expected 1, 3, 4, or 5)." },
          { status: 400 },
        );
      }

      const updated = await applySm2ReviewAdmin(auth.session.uid, body.errorKey, qNum);
      return NextResponse.json({ ok: true, record: updated });
    }

    if (body.action === "record") {
      if (!Array.isArray(body.occurrences)) {
        return NextResponse.json(
          { ok: false, error: "occurrences must be an array." },
          { status: 400 },
        );
      }

      const rawList = body.occurrences.slice(0, 40);
      const sanitized: MistakeOccurrenceInput[] = [];
      for (const item of rawList) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        const obj = item as Record<string, unknown>;
        if (!isMistakeCode(obj.errorKey)) continue;
        const rawSource =
          typeof obj.source === "string" ? (obj.source as MistakeSource) : "drill";
        const source: MistakeSource = ALLOWED_SOURCES.has(rawSource) ? rawSource : "drill";
        const prompt = sanitizeUntrustedText(obj.prompt, 180);
        const wrong = sanitizeUntrustedText(obj.wrong, 140);
        const right = sanitizeUntrustedText(obj.right, 140);

        sanitized.push({
          errorKey: obj.errorKey,
          source,
          prompt: prompt || undefined,
          wrong: wrong || undefined,
          right: right || undefined,
        });
      }

      if (sanitized.length === 0) {
        return NextResponse.json({ ok: true, recorded: 0 });
      }

      const persisted = await recordMistakeOccurrencesAdmin(auth.session.uid, sanitized);
      return NextResponse.json({ ok: true, recorded: sanitized.length, persisted });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported action (expected 'record' or 'review')." },
      { status: 400 },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to update Mistake-DNA profile." },
      { status: 500 },
    );
  }
}
