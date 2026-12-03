/**
 * Gateway To Future (GTF) — Persistent Preferred CEFR Level
 *
 * Single source of truth for "which CEFR level is this student working on":
 *  1. Instant device memory in `localStorage["gtf_preferred_level"]` (a1 | a2 | b1 | b2 | c1).
 *  2. Cross-device sync via a `PREFERRED_CEFR_<LEVEL>` marker inside the user's existing
 *     `user_progress.completedSteps` list (same pattern as `PATHWAY_TRACK_*` markers), so no
 *     Firestore schema or security-rule change is required.
 *  3. A window event (`gtf:preferred-level-changed`) keeps Navbar, Bottom Nav, Dashboard,
 *     and the 3-Ring widget in sync without reloads.
 *
 * Fallback order everywhere: explicit choice → profile course → highest completed level → a1.
 */

import {
  getUserProgress,
  resolveProgressUid,
  updateUserProgress,
} from "@/lib/firebase/progress";

export const PREFERRED_LEVEL_STORAGE_KEY = "gtf_preferred_level";
export const PREFERRED_LEVEL_EVENT = "gtf:preferred-level-changed";
export const PREFERRED_LEVEL_STEP_PREFIX = "PREFERRED_CEFR_";

export const PREFERRED_CEFR_LEVELS = ["a1", "a2", "b1", "b2", "c1"] as const;
export type PreferredCefrLevel = (typeof PREFERRED_CEFR_LEVELS)[number];

export function isPreferredCefrLevel(value: unknown): value is PreferredCefrLevel {
  return (
    typeof value === "string" &&
    (PREFERRED_CEFR_LEVELS as readonly string[]).includes(value.trim().toLowerCase())
  );
}

export function normalizePreferredLevel(value: unknown): PreferredCefrLevel | null {
  if (typeof value !== "string") return null;
  const clean = value.trim().toLowerCase();
  return isPreferredCefrLevel(clean) ? clean : null;
}

/** Reads the device-local preferred level (null if never chosen on this device). */
export function getPreferredLevel(): PreferredCefrLevel | null {
  if (typeof window === "undefined") return null;
  try {
    return normalizePreferredLevel(window.localStorage.getItem(PREFERRED_LEVEL_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Extracts a synced `PREFERRED_CEFR_<LEVEL>` marker from a completedSteps list. */
export function getPreferredLevelFromSteps(steps?: readonly string[] | null): PreferredCefrLevel | null {
  if (!Array.isArray(steps)) return null;
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    if (typeof s === "string" && s.startsWith(PREFERRED_LEVEL_STEP_PREFIX)) {
      return normalizePreferredLevel(s.slice(PREFERRED_LEVEL_STEP_PREFIX.length));
    }
  }
  return null;
}

/** Strips preference markers so they never count as "completed steps" in UI counters. */
export function withoutPreferenceMarkers(steps?: readonly string[] | null): string[] {
  return (Array.isArray(steps) ? steps : []).filter(
    (s) => typeof s === "string" && !s.startsWith(PREFERRED_LEVEL_STEP_PREFIX),
  );
}

/** Highest CEFR level with at least one completed `<LEVEL>-Step*` entry. */
export function getHighestLevelFromSteps(steps?: readonly string[] | null): PreferredCefrLevel | null {
  const list = withoutPreferenceMarkers(steps).map((s) => s.toLowerCase());
  for (const lvl of [...PREFERRED_CEFR_LEVELS].reverse()) {
    if (list.some((s) => s.startsWith(`${lvl}-step`))) return lvl;
  }
  return null;
}

/**
 * Resolves the level a student should land on.
 * explicit device choice → synced marker → profile course → highest completed level → a1.
 */
export function resolvePreferredLevel(params: {
  course?: string | null;
  completedSteps?: readonly string[] | null;
  /** Skip the device-local read (use during render to avoid SSR hydration mismatches). */
  skipLocal?: boolean;
}): PreferredCefrLevel {
  return (
    (params.skipLocal ? null : getPreferredLevel()) ||
    getPreferredLevelFromSteps(params.completedSteps) ||
    normalizePreferredLevel(params.course) ||
    getHighestLevelFromSteps(params.completedSteps) ||
    "a1"
  );
}

let pendingSyncTimer: ReturnType<typeof setTimeout> | null = null;

async function syncPreferredLevelToProgress(level: PreferredCefrLevel, uidOverride?: string): Promise<void> {
  try {
    const uid = resolveProgressUid(uidOverride ? { firebaseUid: uidOverride } : undefined);
    if (!uid || uid === "gtf-guest-candidate") return;
    const progress = await getUserProgress(uid);
    const marker = `${PREFERRED_LEVEL_STEP_PREFIX}${level.toUpperCase()}`;
    const current = getPreferredLevelFromSteps(progress.completedSteps);
    if (current === level) return;
    await updateUserProgress(uid, {
      completedSteps: [...withoutPreferenceMarkers(progress.completedSteps), marker],
    });
  } catch {
    // Cloud sync is best-effort; the device-local preference is already saved.
  }
}

/**
 * Persists the student's CEFR choice locally (instant) and syncs it to their cloud
 * progress profile (debounced, only when it actually changed).
 */
export function setPreferredLevel(
  rawLevel: unknown,
  options: { sync?: boolean; uid?: string } = {},
): PreferredCefrLevel | null {
  const level = normalizePreferredLevel(rawLevel);
  if (!level || typeof window === "undefined") return level;

  let changed = false;
  try {
    changed = window.localStorage.getItem(PREFERRED_LEVEL_STORAGE_KEY) !== level;
    if (changed) window.localStorage.setItem(PREFERRED_LEVEL_STORAGE_KEY, level);
  } catch {
    // storage unavailable (private mode) — still broadcast for this session
    changed = true;
  }

  if (changed) {
    try {
      window.dispatchEvent(new CustomEvent<PreferredCefrLevel>(PREFERRED_LEVEL_EVENT, { detail: level }));
    } catch {
      // ignore
    }
  }

  if (options.sync !== false) {
    if (pendingSyncTimer) clearTimeout(pendingSyncTimer);
    pendingSyncTimer = setTimeout(() => {
      pendingSyncTimer = null;
      void syncPreferredLevelToProgress(level, options.uid);
    }, 1200);
  }

  return level;
}

/** Adopts a cloud-synced choice on a fresh device without overriding a local choice. */
export function adoptPreferredLevelFromSteps(steps?: readonly string[] | null): void {
  if (getPreferredLevel()) return;
  const synced = getPreferredLevelFromSteps(steps);
  if (synced) setPreferredLevel(synced, { sync: false });
}

/** `/academy` deep link honoring the student's choice (falls back to the level picker). */
export function getAcademyHref(level?: PreferredCefrLevel | null): string {
  return level ? `/academy/${level}` : "/academy";
}
