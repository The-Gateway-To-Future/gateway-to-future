/**
 * Gateway To Future (GTF) — Single Deduplicated Automation Dispatcher
 *
 * Replaces duplicate / un-deduplicated n8n & welcome webhook fetches across
 * /api/auth/register, /api/auth/welcome, /api/webhooks/unlock-pack,
 * /api/admin/manual-unlock, and /api/catalog with strict TTL idempotency.
 */

export interface AutomationDispatchResult {
  dispatched: boolean;
  deduplicated?: boolean;
  status?: number;
  target?: "n8n" | "welcome_fallback" | "none";
  error?: string;
}

const WELCOME_TTL_MS = 10 * 60 * 1000; // 10 minutes
const UNLOCK_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_CACHE_ENTRIES = 1000;

const recentDispatches = new Map<string, number>();

function pruneAndCheckIdempotency(key: string, ttlMs: number): boolean {
  const now = Date.now();
  const prev = recentDispatches.get(key);
  if (typeof prev === "number" && now - prev < ttlMs) {
    return true; // already dispatched recently
  }

  if (recentDispatches.size >= MAX_CACHE_ENTRIES) {
    for (const [k, ts] of recentDispatches.entries()) {
      if (now - ts >= UNLOCK_TTL_MS) {
        recentDispatches.delete(k);
      }
    }
  }
  recentDispatches.set(key, now);
  return false;
}

function resolveAutomationUrl(preferredEnv: "N8N_WEBHOOK_URL" | "GTF_WELCOME_WEBHOOK_URL"): {
  url: string;
  target: "n8n" | "welcome_fallback" | "none";
} {
  const primary = (process.env.N8N_WEBHOOK_URL || "").trim();
  const fallback = (process.env.GTF_WELCOME_WEBHOOK_URL || "").trim();

  if (preferredEnv === "GTF_WELCOME_WEBHOOK_URL") {
    if (primary) return { url: primary, target: "n8n" };
    if (fallback) return { url: fallback, target: "welcome_fallback" };
    return { url: "", target: "none" };
  }

  if (primary) return { url: primary, target: "n8n" };
  return { url: "", target: "none" };
}

export async function dispatchStudentWelcomeAutomation(params: {
  studentId?: string;
  name: string;
  email: string;
  phone?: string;
  course?: string;
  source?: "register" | "welcome_api" | "login";
}): Promise<AutomationDispatchResult> {
  const cleanEmail = (params.email || "").trim().toLowerCase();
  if (!cleanEmail) {
    return { dispatched: false, target: "none", error: "Missing email" };
  }

  const idempotencyKey = `welcome:${cleanEmail}`;
  if (pruneAndCheckIdempotency(idempotencyKey, WELCOME_TTL_MS)) {
    return { dispatched: false, deduplicated: true, target: "n8n" };
  }

  const { url, target } = resolveAutomationUrl("GTF_WELCOME_WEBHOOK_URL");
  if (!url) {
    return {
      dispatched: false,
      target: "none",
      error: "No automation webhook configured",
    };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-GTF-Source": "gtf-exam-portal",
        "X-GTF-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        event: "student_registered",
        source: params.source || "register",
        studentId: params.studentId || "",
        fullName: params.name,
        name: params.name,
        email: cleanEmail,
        phone: params.phone || "",
        course: params.course || "A1",
        portal_url: "https://app.gatewaytofuture.com/dashboard",
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(5000),
    });
    return { dispatched: res.ok, status: res.status, target };
  } catch (err) {
    return {
      dispatched: false,
      target,
      error: err instanceof Error ? err.message : "Automation webhook unreachable",
    };
  }
}

export interface PackUnlockAutomationPayload {
  student_name: string;
  email: string;
  whatsapp_phone: string;
  product_title: string;
  product_slug?: string;
  access_link: string;
  payment_provider?: string;
  payment_reference?: string;
  currency?: string;
  amount_paid?: number;
}

export async function dispatchPackUnlockAutomation(
  payload: PackUnlockAutomationPayload,
): Promise<AutomationDispatchResult> {
  const cleanEmail = (payload.email || "").trim().toLowerCase();
  const slug = (payload.product_slug || payload.product_title || "pack").trim().toLowerCase();
  const ref = (payload.payment_reference || "direct").trim();
  const idempotencyKey = `unlock:${cleanEmail}:${slug}:${ref}`;

  if (pruneAndCheckIdempotency(idempotencyKey, UNLOCK_TTL_MS)) {
    return { dispatched: false, deduplicated: true, target: "n8n" };
  }

  const { url, target } = resolveAutomationUrl("N8N_WEBHOOK_URL");
  if (!url) {
    return {
      dispatched: false,
      target: "none",
      error: "N8N_WEBHOOK_URL is not configured",
    };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-GTF-Source": "gtf-exam-portal",
        "X-GTF-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        event: "pack_unlocked",
        student_name: payload.student_name,
        email: cleanEmail,
        whatsapp_phone: payload.whatsapp_phone,
        product_title: payload.product_title,
        product_slug: payload.product_slug,
        access_link: payload.access_link,
        payment_provider: payload.payment_provider || "gtf-checkout",
        payment_reference: payload.payment_reference || `GTF-${Date.now()}`,
        currency: payload.currency || "INR",
        amount_paid: payload.amount_paid ?? 0,
        triggered_at: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(6000),
    });
    return { dispatched: res.ok, status: res.status, target };
  } catch (err) {
    return {
      dispatched: false,
      target,
      error: err instanceof Error ? err.message : "n8n webhook unreachable",
    };
  }
}
