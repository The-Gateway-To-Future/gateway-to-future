"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Flame, ShieldCheck, Sparkles, Trophy, X } from "lucide-react";
import {
  GTF_GAMIFICATION_TOAST_EVENT,
  type GamificationToastPayload,
} from "@/lib/gamification/store";

export function MilestoneUnlockToast() {
  const [toast, setToast] = useState<GamificationToastPayload | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const onToast = (ev: Event) => {
      const payload = (ev as CustomEvent<GamificationToastPayload>).detail;
      if (!payload) return;

      setToast(payload);

      // Subtle tactile haptic pulse on mobile devices when motion is permitted
      if (!prefersReducedMotion) {
        try {
          if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
            navigator.vibrate(25);
          }
        } catch {
          // ignore if blocked by browser policy
        }
      }

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(
        () => {
          setToast(null);
        },
        payload.kind === "milestone" || payload.kind === "level_up" ? 5000 : 3600,
      );
    };

    window.addEventListener(GTF_GAMIFICATION_TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(GTF_GAMIFICATION_TOAST_EVENT, onToast);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [prefersReducedMotion]);

  if (!toast) return null;

  const isMajor =
    toast.kind === "milestone" ||
    toast.kind === "level_up" ||
    toast.kind === "quest" ||
    toast.kind === "streak_freeze";

  const Icon =
    toast.kind === "milestone"
      ? Trophy
      : toast.kind === "level_up"
        ? Award
        : toast.kind === "quest"
          ? CheckCircle2
          : toast.kind === "streak_freeze"
            ? ShieldCheck
            : Sparkles;

  const accentBadgeClass =
    toast.kind === "milestone" || toast.kind === "level_up"
      ? "border-amber-300/35 bg-amber-400/15 text-amber-200"
      : toast.kind === "quest"
        ? "border-emerald-300/35 bg-emerald-400/15 text-emerald-200"
        : toast.kind === "streak_freeze"
          ? "border-sky-300/35 bg-sky-400/15 text-sky-200"
          : "border-white/15 bg-white/10 text-slate-100";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print fixed right-3 sm:right-6 top-[calc(env(safe-area-inset-top,0px)+4.25rem)] z-50 w-[calc(100vw-1.5rem)] max-w-sm pointer-events-auto ${
        prefersReducedMotion
          ? "opacity-100"
          : "animate-in fade-in slide-in-from-top-2 duration-200"
      }`}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.14] bg-[#060B16]/95 p-3.5 text-white shadow-[0_20px_50px_-12px_rgba(2,6,23,0.78)] backdrop-blur-xl">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,209,102,0.16),transparent_62%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-2.5">
          <Link
            href="/milestones"
            onClick={() => setToast(null)}
            className="flex items-center gap-3 min-w-0 flex-1 rounded-xl focus:outline-none"
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accentBadgeClass}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {toast.xpGained > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#FFD166] tabular-nums">
                    <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>+{toast.xpGained} XP</span>
                  </span>
                )}
                {isMajor && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    {toast.kind === "milestone"
                      ? "Trophy Unlocked"
                      : toast.kind === "level_up"
                        ? "Level Up"
                        : toast.kind === "quest"
                          ? "Daily Quest"
                          : "Streak Shield"}
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-xs sm:text-sm font-bold text-white truncate">
                {toast.headline}
              </p>
              {toast.subline && (
                <p className="text-[11px] text-slate-300 truncate">{toast.subline}</p>
              )}
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
