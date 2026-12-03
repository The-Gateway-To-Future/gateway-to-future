"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  PREFERRED_CEFR_LEVELS,
  getPreferredLevel,
  normalizePreferredLevel,
  setPreferredLevel,
  type PreferredCefrLevel,
} from "@/lib/preferred-level";

const LEVEL_SUBLABEL: Record<PreferredCefrLevel, string> = {
  a1: "Ankunft",
  a2: "Alltag",
  b1: "Durchbruch",
  b2: "Karriere",
  c1: "Akademie",
};

/**
 * Remembers the CEFR level of the page being viewed and renders an A1–C1 switcher that
 * jumps to the exact same module on the newly chosen level (never back to A1).
 */
export function CefrLevelSwitcher({
  currentLevel,
  moduleSlug,
}: {
  currentLevel: string;
  moduleSlug?: string;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const active = normalizePreferredLevel(currentLevel);

  // Visiting /academy/<level>/... IS the student's current choice — remember it.
  useEffect(() => {
    if (active) setPreferredLevel(active, { uid: user?.firebaseUid });
  }, [active, user?.firebaseUid]);

  if (!active) return null;

  const targetFor = (lvl: PreferredCefrLevel) =>
    `/academy/${lvl}${moduleSlug ? `/${moduleSlug}` : ""}`;

  return (
    <nav
      aria-label="CEFR-Level wechseln"
      className="mx-auto max-w-6xl px-4 sm:px-8 pt-4 sm:pt-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-2.5 py-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5" role="list">
          {PREFERRED_CEFR_LEVELS.map((lvl) => {
            const isActive = lvl === active;
            return (
              <Link
                key={lvl}
                role="listitem"
                href={targetFor(lvl)}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                onClick={(e) => {
                  setPreferredLevel(lvl, { uid: user?.firebaseUid });
                  if (isActive) {
                    e.preventDefault();
                    return;
                  }
                  e.preventDefault();
                  router.push(targetFor(lvl));
                }}
                className={`inline-flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-xl px-3 py-1 text-center transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="text-xs font-extrabold tracking-tight tabular-nums">
                  {lvl.toUpperCase()}
                </span>
                <span
                  className={`hidden sm:block text-[9px] font-semibold uppercase tracking-[0.08em] ${
                    isActive ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {LEVEL_SUBLABEL[lvl]}
                </span>
              </Link>
            );
          })}
        </div>

        <Link
          href="/academy?choose=1"
          prefetch={false}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Levels</span>
        </Link>
      </div>
    </nav>
  );
}

/**
 * Mounted on `/academy`: sends returning students straight to their chosen level.
 * `?choose=1` (from "All Levels") always shows the picker so they can switch freely.
 */
export function PreferredLevelRedirect() {
  const router = useRouter();

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("choose") === "1") return;
      const stored = getPreferredLevel();
      if (stored) router.replace(`/academy/${stored}`);
    } catch {
      // ignore — the picker stays visible
    }
  }, [router]);

  return null;
}
