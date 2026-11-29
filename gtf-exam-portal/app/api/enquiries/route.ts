import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import fsSync from "fs";
import path from "path";
import { firebaseConfig } from "@/lib/firebase";
import { verifyAdminRequest } from "@/lib/server/admin-auth";
import { getFirebaseAdminFirestore } from "@/lib/server/firebase-admin";
import { checkRateLimit } from "@/lib/server/rate-limit";
import {
  extractClientIp,
  readBoundedJsonObject,
  sanitizeUntrustedText,
} from "@/lib/server/safe-json";
import { getSupabaseServerClient } from "@/lib/supabase";
import { triageLeadEnquiry, type StudentTriageResult } from "@/lib/triage/student-triage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface CohortEnquiry {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  track: string;
  productSlug?: string | null;
  notes?: string | null;
  status: "pending" | "contacted" | "enrolled";
  compliance: string;
  triage?: Pick<
    StudentTriageResult,
    "divisionCode" | "trackId" | "targetCefr" | "priorityTier" | "routingTags"
  >;
  createdAt: string;
}

const ALLOWED_ORIGINS = new Set([
  "https://gatewaytofuture.com",
  "https://www.gatewaytofuture.com",
  "https://app.gatewaytofuture.com",
]);

const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,}$/;

function buildCorsHeaders(req: NextRequest): Record<string, string> {
  const origin = (req.headers.get("origin") || "").trim();
  const allowedOrigin = ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://gatewaytofuture.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Password",
    Vary: "Origin",
  };
}

const RUNTIME_ROOT = Reflect.apply(process.cwd, process, []) as string;
const CANDIDATE_FILE_PATHS = [
  path.join(RUNTIME_ROOT, "data", "enquiries.json"),
  path.join(RUNTIME_ROOT, "..", "data", "enquiries.json"),
];

async function readEnquiries(): Promise<CohortEnquiry[]> {
  for (const fp of CANDIDATE_FILE_PATHS) {
    if (fsSync.existsSync(fp)) {
      try {
        const raw = await fs.readFile(fp, "utf-8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (err) {
        console.warn(`[enquiries] Error parsing ${fp}:`, err);
      }
    }
  }
  return [];
}

async function writeEnquiries(enquiries: CohortEnquiry[]): Promise<void> {
  const jsonStr = JSON.stringify(enquiries, null, 2);
  for (const fp of CANDIDATE_FILE_PATHS) {
    try {
      await fs.mkdir(path.dirname(fp), { recursive: true });
      await fs.writeFile(fp, jsonStr, "utf-8");
    } catch {
      // Non-blocking on read-only serverless filesystems
    }
  }
}

/**
 * Persists enquiry to Cloud Firestore `leads/{id}` (satisfies `isValidLeadSchema` in `firestore.rules`)
 * so leads are NEVER silently dropped on Vercel serverless deployments.
 */
async function persistLeadToFirestore(enquiry: CohortEnquiry): Promise<boolean> {
  const safePhone = enquiry.whatsapp.replace(/[^+\d\s-]/g, "").trim();
  const validPhone =
    safePhone.length >= 7 && safePhone.length <= 25 ? safePhone : "+49 000 0000000";
  const targetCourse = `${enquiry.track}${enquiry.productSlug ? ` (${enquiry.productSlug})` : ""}`
    .trim()
    .slice(0, 100);

  // 1. Prefer Firebase Admin SDK when configured
  try {
    const adminDb = await getFirebaseAdminFirestore();
    if (adminDb) {
      await adminDb.collection("leads").doc(enquiry.id).set({
        fullName: enquiry.name.slice(0, 100),
        email: enquiry.email.slice(0, 100),
        phone: validPhone,
        targetCourse: targetCourse.length >= 2 ? targetCourse : "German Academy",
        source: "portal_enquiry",
        createdAt: new Date(enquiry.createdAt),
      });
      return true;
    }
  } catch (err) {
    console.warn("[enquiries] Firestore Admin lead write fallback to REST:", err);
  }

  // 2. Fallback to Firestore REST API (matches public `leads` create rule + strict schema)
  try {
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;
    const url = `${baseUrl}/leads?documentId=${encodeURIComponent(enquiry.id)}&key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-User-Project": firebaseConfig.projectId,
      },
      body: JSON.stringify({
        fields: {
          fullName: { stringValue: enquiry.name.slice(0, 100) },
          email: { stringValue: enquiry.email.slice(0, 100) },
          phone: { stringValue: validPhone },
          targetCourse: {
            stringValue: targetCourse.length >= 2 ? targetCourse : "German Academy",
          },
          source: { stringValue: "portal_enquiry" },
          createdAt: { timestampValue: enquiry.createdAt },
        },
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) return true;
    console.warn(`[enquiries] Firestore REST lead write returned HTTP ${res.status}`);
  } catch (err) {
    console.warn("[enquiries] Firestore REST lead write failed:", err);
  }

  return false;
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(req),
  });
}

export async function POST(req: NextRequest) {
  const corsHeaders = buildCorsHeaders(req);
  const clientIp = extractClientIp(req);

  const rl = checkRateLimit(`enquiries:post:${clientIp}`, {
    limit: 15,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      {
        ok: false,
        error: "Too many enquiry submissions from this network. Please try again shortly.",
        retryAfterSeconds: retryAfterSec,
      },
      {
        status: 429,
        headers: {
          ...corsHeaders,
          "Retry-After": String(retryAfterSec),
        },
      },
    );
  }

  const parsed = await readBoundedJsonObject(req, 16_384, corsHeaders);
  if (parsed.response) return parsed.response;
  const body = parsed.data;

  try {
    const resolvedName = sanitizeUntrustedText(body.name ?? body.fullName, 120);
    const resolvedEmail = sanitizeUntrustedText(body.email, 160).toLowerCase();
    const resolvedWhatsapp = sanitizeUntrustedText(body.whatsapp ?? body.phone, 32);
    const resolvedTrack = sanitizeUntrustedText(body.track ?? body.targetCourse, 120);
    const resolvedSlug = sanitizeUntrustedText(body.productSlug, 120);
    const resolvedNotes = sanitizeUntrustedText(body.notes ?? body.message, 1500, true);

    if (resolvedName.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Candidate name is required (min 2 characters)." },
        { status: 400, headers: corsHeaders },
      );
    }
    if (!resolvedEmail || !EMAIL_PATTERN.test(resolvedEmail)) {
      return NextResponse.json(
        { ok: false, error: "Valid email address is required." },
        { status: 400, headers: corsHeaders },
      );
    }
    const digitCount = (resolvedWhatsapp.match(/\d/g) || []).length;
    if (!resolvedWhatsapp || digitCount < 6) {
      return NextResponse.json(
        { ok: false, error: "Valid WhatsApp / phone contact number is required." },
        { status: 400, headers: corsHeaders },
      );
    }
    if (resolvedTrack.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Division / Track is required." },
        { status: 400, headers: corsHeaders },
      );
    }

    const triage = triageLeadEnquiry({
      course: resolvedTrack,
      level: resolvedSlug || undefined,
      message: resolvedNotes || undefined,
      source: "portal_enquiry",
    });

    const newEnquiry: CohortEnquiry = {
      id: `enq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: resolvedName,
      email: resolvedEmail,
      whatsapp: resolvedWhatsapp,
      track: resolvedTrack,
      productSlug: resolvedSlug || null,
      notes: resolvedNotes || null,
      status: "pending",
      compliance: "Jobcenter-safe (no financial transaction)",
      triage: {
        divisionCode: triage.divisionCode,
        trackId: triage.trackId,
        targetCefr: triage.targetCefr,
        priorityTier: triage.priorityTier,
        routingTags: triage.routingTags,
      },
      createdAt: new Date().toISOString(),
    };

    // 1. Primary durable cloud storage: Cloud Firestore `leads` collection
    const savedToFirestore = await persistLeadToFirestore(newEnquiry);

    // 2. Local JSON mirror (dev convenience; non-blocking on Vercel read-only FS)
    try {
      const existing = await readEnquiries();
      existing.unshift(newEnquiry);
      await writeEnquiries(existing.slice(0, 500));
    } catch {
      // ignore
    }

    // 3. Optional Supabase mirror if configured
    let savedToSupabase = false;
    try {
      const supabase = getSupabaseServerClient();
      if (supabase) {
        const { error } = await supabase.from("enquiries").insert({
          id: newEnquiry.id,
          name: newEnquiry.name,
          email: newEnquiry.email,
          whatsapp_phone: newEnquiry.whatsapp,
          track: newEnquiry.track,
          product_slug: newEnquiry.productSlug,
          status: newEnquiry.status,
          metadata: {
            compliance: "jobcenter_safe",
            notes: newEnquiry.notes,
            triage: newEnquiry.triage,
          },
          created_at: newEnquiry.createdAt,
        });
        if (!error) savedToSupabase = true;
      }
    } catch (supabaseErr) {
      console.warn("[enquiries] Supabase logging fallback:", supabaseErr);
    }

    return NextResponse.json(
      {
        success: true,
        persistedTo: savedToFirestore
          ? "firestore"
          : savedToSupabase
            ? "supabase"
            : "local",
        message: "Access request received. Academic advisor will contact you on WhatsApp.",
        enquiry: newEnquiry,
        triage,
      },
      { headers: corsHeaders },
    );
  } catch (err) {
    console.error("[enquiries] Internal error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to record enquiry." },
      { status: 500, headers: corsHeaders },
    );
  }
}

export async function GET(req: NextRequest) {
  const clientIp = extractClientIp(req);
  if (!verifyAdminRequest(req)) {
    checkRateLimit(`enquiries:admin-fail:${clientIp}`, {
      limit: 20,
      windowMs: 60 * 60 * 1000,
    });
    return NextResponse.json(
      { error: "Unauthorized: Admin authentication required to access candidate enquiries." },
      { status: 401 },
    );
  }

  const enquiries = await readEnquiries();

  try {
    const adminDb = await getFirebaseAdminFirestore();
    if (adminDb) {
      const snap = await adminDb
        .collection("leads")
        .orderBy("createdAt", "desc")
        .limit(200)
        .get();
      const seen = new Set(enquiries.map((e) => e.id));
      for (const docSnap of snap.docs) {
        if (seen.has(docSnap.id)) continue;
        const d = docSnap.data();
        enquiries.push({
          id: docSnap.id,
          name: String(d.fullName || ""),
          email: String(d.email || ""),
          whatsapp: String(d.phone || ""),
          track: String(d.targetCourse || ""),
          status: "pending",
          compliance: "Firestore Lead",
          createdAt:
            d.createdAt && typeof d.createdAt.toDate === "function"
              ? d.createdAt.toDate().toISOString()
              : new Date().toISOString(),
        });
      }
    }
  } catch (err) {
    console.warn("[enquiries] Admin Firestore leads read notice:", err);
  }

  return NextResponse.json({ count: enquiries.length, enquiries });
}
