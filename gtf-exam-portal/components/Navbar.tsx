"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CalendarCheck2,
  ClipboardCheck,
  Compass,
  Flame,
  GraduationCap,
  Hospital,
  LogOut,
  ShieldCheck,
  Terminal,
  User,
} from "lucide-react";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { BRAND, DIVISIONS, DIVISION_META } from "@/lib/config";
import { useAuth } from "@/lib/auth-context";
import { setActiveDivision } from "@/lib/client-storage";
import {
  adoptPreferredLevelFromSteps,
  getAcademyHref,
  getPreferredLevel,
} from "@/lib/preferred-level";
import {
  getUserProgress,
  resolveProgressUid,
  USER_PROGRESS_EVENT,
  type UserProgress,
} from "@/lib/firebase/progress";
import { useGamification } from "@/lib/gamification/use-gamification";
import { PwaRegistrar } from "./PwaRegistrar";
import { useIsNativeApp } from "@/lib/use-native-platform";
import type { DivisionId } from "@/lib/types";
import { useEffect, useState } from "react";

interface NavbarProps {
  activeDivision?: DivisionId;
  onSelectDivision?: (div: DivisionId) => void;
  onEmailChange?: (newEmail: string) => void;
}

export function Navbar({
  activeDivision,
  onSelectDivision,
}: NavbarProps) {
  const rawPathname = usePathname();
  const pathname = rawPathname || "";
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { isNative, ready: nativeReady } = useIsNativeApp();
  const [progress, setProgress] = useState<UserProgress | null>(null);

  const progressUid = resolveProgressUid(user);
  const { view: gamificationView } = useGamification({
    uidOverride: progressUid,
    syncCloud: true,
  });

  useEffect(() => {
    let mounted = true;
    getUserProgress(progressUid).then((prog) => {
      if (mounted) setProgress(prog);
      // Cross-device: adopt the cloud-synced CEFR choice on a fresh device.
      if (mounted) adoptPreferredLevelFromSteps(prog?.completedSteps);
    });

    const onProgressUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<UserProgress>).detail;
      if (detail && detail.uid === progressUid) {
        setProgress(detail);
      }
    };
    window.addEventListener(USER_PROGRESS_EVENT, onProgressUpdate);
    return () => {
      mounted = false;
      window.removeEventListener(USER_PROGRESS_EVENT, onProgressUpdate);
    };
  }, [progressUid]);

  // Hide in active exam session (Focus Mode)
  if (pathname.includes("/exam/") && !pathname.endsWith("/result")) {
    return null;
  }

  const handleDivisionClick = (divId: DivisionId) => {
    setActiveDivision(divId);
    onSelectDivision?.(divId);
    const targetRoute: Record<DivisionId, string> = {
      // Remember the student's CEFR level — never bounce back to A1 / the picker.
      sprachakademie: getAcademyHref(getPreferredLevel()),
      studienkolleg: "/studienkolleg",
      fachsprache_medizin: "/pflege",
    };
    router.push(targetRoute[divId]);
  };

  const resolvedDivision: DivisionId | null =
    activeDivision ??
    (pathname.startsWith("/academy") || pathname.startsWith("/workbooks")
      ? "sprachakademie"
      : pathname.startsWith("/studienkolleg")
        ? "studienkolleg"
        : pathname.startsWith("/pflege")
          ? "fachsprache_medizin"
          : null);

  const isAusbildungOsActive =
    pathname === "/ausbildung-os" || pathname.startsWith("/ausbildung-os/");
  const isPlanActive = pathname === "/pathways" || pathname.startsWith("/pathways/");
  const isMilestonesActive =
    pathname === "/milestones" || pathname.startsWith("/milestones/");
  const isPricingActive = pathname === "/pricing" || pathname.startsWith("/pricing/");
  const isProfileActive = pathname === "/profile" || pathname.startsWith("/profile/");

  const divisionIcons: Record<DivisionId, typeof GraduationCap> = {
    sprachakademie: GraduationCap,
    studienkolleg: Terminal,
    fachsprache_medizin: Hospital,
  };

  const divisionShortLabels: Record<DivisionId, string> = {
    sprachakademie: "Academy",
    studienkolleg: "Studienkolleg",
    fachsprache_medizin: "Pflege",
  };

  const activeStreak = Math.max(
    progress?.currentStreak ?? 1,
    gamificationView?.summary.currentStreak ?? 1,
  );
  const activeLevel = gamificationView?.levelInfo.level ?? 1;
  const hasFreeze = (gamificationView?.summary.streakFreezeAvailable ?? 0) > 0;
  const showStreakPill =
    isAuthenticated ||
    pathname.startsWith("/milestones") ||
    (gamificationView?.summary.xp ?? 0) > 0;

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 text-slate-900 transition-colors pt-[env(safe-area-inset-top)]"
      style={{ WebkitBackdropFilter: "blur(10px)", backdropFilter: "blur(10px)" }}
    >
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 py-2.5 sm:py-3 overflow-hidden">
        {/* Brand Logo & Compact Tagline */}
        <Link
          href={isAuthenticated ? "/dashboard" : "/"}
          className="flex items-center gap-2.5 group focus:outline-none select-none shrink-0"
        >
          <img
            src="/gtf-logo.jpg"
            alt="Gateway to Future"
            className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg border border-slate-200 object-cover shrink-0 transition duration-300 group-hover:border-slate-300"
          />
          <div className="flex flex-col shrink-0">
            <span className="text-xs sm:text-sm font-bold tracking-[0.12em] uppercase text-slate-900 whitespace-nowrap">
              <span className="sm:hidden">GTF</span>
              <span className="hidden sm:inline">GATEWAY TO FUTURE</span>
            </span>
            <span className="text-[10px] tracking-[0.16em] uppercase text-slate-500 hidden xl:block whitespace-nowrap">
              {BRAND.tagline}
            </span>
          </div>
        </Link>

        {/* 3-Division Pill Switcher + Isolated Ausbildung OS Tab (Desktop >= lg) */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 rounded-2xl bg-slate-100 p-1 border border-slate-200 shrink-0">
            {DIVISIONS.map((divId) => {
              const Icon = divisionIcons[divId];
              const isSelected = resolvedDivision === divId;

              return (
                <button
                  key={divId}
                  type="button"
                  onClick={() => handleDivisionClick(divId)}
                  title={DIVISION_META[divId].shortTitle}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold tracking-wide active:scale-[0.98] transition-all duration-150 select-none ${
                    isSelected
                      ? "!text-white"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="active-division-pill-navbar"
                      className="absolute inset-0 rounded-xl !bg-slate-900 shadow-xs"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        isSelected ? "!text-white" : "text-slate-500"
                      }`}
                    />
                    <span>{divisionShortLabels[divId]}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <Link
            href="/ausbildung-os"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold tracking-wide transition whitespace-nowrap shrink-0 ${
              isAusbildungOsActive
                ? "border-[#FFD166] bg-[#051329] text-[#FFD166] shadow-[0_0_16px_-4px_rgba(255,209,102,0.55)]"
                : "border-amber-500/45 bg-[#0A1628] text-[#FFD166] hover:bg-[#051329] hover:border-[#FFD166]"
            }`}
            title="Ausbildung OS — Document Readiness Checklist"
          >
            <ClipboardCheck className="h-3.5 w-3.5 text-[#FFD166] shrink-0" />
            <span>Ausbildung OS</span>
          </Link>
        </div>

        {/* Right Action Controls & Auth Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {showStreakPill && (
            <Link
              href="/milestones"
              className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1 text-[11px] font-bold tracking-wide shrink-0 shadow-xs transition-colors ${
                isMilestonesActive
                  ? "border-[#060B16] bg-[#060B16] text-[#FFD166]"
                  : "border-slate-200 bg-slate-950 text-white hover:border-slate-400"
              }`}
              title={`Streak ${activeStreak}d · Level ${activeLevel} (${gamificationView?.summary.xp ?? 0} XP)${
                hasFreeze ? " · 1 Streak Freeze Armed" : ""
              } — Open Milestones`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="tabular-nums whitespace-nowrap">{activeStreak}d</span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="text-[#FFD166] tabular-nums whitespace-nowrap">
                Lvl {activeLevel}
              </span>
              {hasFreeze && (
                <ShieldCheck
                  className="hidden md:inline h-3 w-3 text-sky-300 shrink-0"
                  aria-hidden="true"
                />
              )}
            </Link>
          )}

          {isAuthenticated && (
            <>
              {/* Dedicated Roadmap Link */}
              <Link
                href="/pathways"
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition shrink-0 ${
                  isPlanActive
                    ? "border-slate-300 bg-slate-100 text-slate-900"
                    : "border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300"
                }`}
                title={
                  FREE_ACCESS_MODE
                    ? "View Germany Study & Career Roadmap"
                    : "View My Plan & Career Roadmap"
                }
              >
                <Compass className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span>{FREE_ACCESS_MODE ? "Roadmap" : "My Plan"}</span>
              </Link>
            </>
          )}

          {/* Dedicated Pricing Link (Web only — hidden when FREE_ACCESS_MODE is true or in native Reader Mode) */}
          {!FREE_ACCESS_MODE && nativeReady && !isNative && (
            <Link
              href="/pricing"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition shrink-0 ${
                isPricingActive
                  ? "border-slate-300 bg-slate-100 text-slate-900"
                  : "border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300"
              }`}
              title="Membership & Pricing"
            >
              <span>Pricing</span>
            </Link>
          )}

          {/* Gated Paid Consultation Booking Link (Web only — hidden when FREE_ACCESS_MODE is true) */}
          {!FREE_ACCESS_MODE && nativeReady && !isNative && (
            <Link
              href="/pricing#consultation-booking"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-0 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600 hover:text-slate-900 hover:border-slate-300 transition shrink-0"
              title="Book Paid Consultation — Gateway To Future Mentorship Desk"
            >
              <CalendarCheck2 className="h-4 w-4 sm:h-3.5 sm:w-3.5 shrink-0" />
              <span className="hidden md:inline ml-1.5">Consult</span>
            </Link>
          )}

          {/* Auth Pill */}
          {isAuthenticated && user ? (
            <div
              className={`inline-flex items-center gap-1 rounded-xl border px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-xs shrink-0 transition ${
                isProfileActive
                  ? "border-slate-300 bg-slate-100"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-1.5 rounded-lg hover:opacity-85 transition focus:outline-none"
                title={
                  FREE_ACCESS_MODE ? "Open Student Profile" : "Open Profile & Subscription"
                }
              >
                <div className="flex h-7 w-7 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] sm:text-[10px] font-bold text-white shrink-0">
                  {(user.fullName || user.userEmail || "S").charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:flex flex-col text-left max-w-[100px]">
                  <span className="truncate font-semibold text-slate-900 leading-tight text-xs">
                    {(user.fullName || user.userEmail?.split("@")[0] || "Student").split(" ")[0]}
                  </span>
                  {user.studentId && (
                    <span className="text-[9px] font-medium text-slate-500 tracking-wider truncate">
                      {user.studentId}
                    </span>
                  )}
                </div>
              </Link>
              <button
                type="button"
                onClick={() => {
                  if (
                    typeof window === "undefined" ||
                    window.confirm("Sign out of your Gateway To Future account?")
                  ) {
                    void logout();
                  }
                }}
                className="hidden sm:inline-flex items-center justify-center h-8 w-8 text-slate-400 hover:text-red-600 transition ml-0.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-slate-800 transition whitespace-nowrap shrink-0 shadow-xs"
            >
              <User className="h-3.5 w-3.5 text-white" />
              <span>Log In</span>
            </Link>
          )}

          {/* Visible on BOTH mobile and desktop web so mobile learners can install the PWA */}
          <div className="shrink-0">
            <PwaRegistrar />
          </div>
        </div>
      </div>
    </header>
  );
}
