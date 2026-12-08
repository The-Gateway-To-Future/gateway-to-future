"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { HEADER_IMAGES } from "@/components/BreadcrumbHeader";
import {
  StudentHubHeroSlider,
  type ActiveCefrLevel,
} from "@/components/StudentHubHeroSlider";
import { SubdivisionCard } from "@/components/SubdivisionCard";
import { GamificationHubCard } from "@/components/GamificationHubCard";
import { PathwayReadinessEngine } from "@/components/PathwayReadinessEngine";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";

const MistakeDnaRadarCard = dynamic(
  () => import("@/components/MistakeDnaRadarCard").then((m) => m.MistakeDnaRadarCard),
  { ssr: false },
);

const DiagnosticSnapshotFlow = dynamic(
  () => import("@/components/DiagnosticSnapshotFlow").then((m) => m.DiagnosticSnapshotFlow),
  { ssr: false },
);
import { FREE_ACCESS_MODE } from "@/lib/access";
import { useAuth } from "@/lib/auth-context";
import { BRAND, LEVEL_META } from "@/lib/config";
import {
  getUserProgress,
  resolveProgressUid,
  USER_PROGRESS_EVENT,
  type UserProgress,
} from "@/lib/firebase/progress";
import {
  adoptPreferredLevelFromSteps,
  getAcademyHref,
  resolvePreferredLevel,
  withoutPreferenceMarkers,
} from "@/lib/preferred-level";
import { usePreferredLevel } from "@/lib/use-preferred-level";

const LEVEL_RESUME_BADGE: Record<ActiveCefrLevel, string> = {
  a1: "START DEUTSCH 1",
  a2: "ELEMENTAR A2",
  b1: "VISA & AUSBILDUNG",
  b2: "PROFESSIONAL B2",
  c1: "TELC C1 HOCHSCHULE",
};

export default function DashboardHubPage() {
  const { user, isAuthenticated } = useAuth();
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const preferredLevel = usePreferredLevel();

  const progressUid = resolveProgressUid(user);
  const studentDisplayName =
    user?.fullName?.split(" ")[0] ||
    user?.userEmail?.split("@")[0] ||
    "Candidate";

  useEffect(() => {
    let active = true;
    getUserProgress(progressUid).then((data) => {
      if (!active) return;
      setProgress(data);
      adoptPreferredLevelFromSteps(data?.completedSteps);
    });

    const onUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<UserProgress>).detail;
      if (detail && detail.uid === progressUid) {
        setProgress(detail);
      }
    };

    window.addEventListener(USER_PROGRESS_EVENT, onUpdate);
    return () => {
      active = false;
      window.removeEventListener(USER_PROGRESS_EVENT, onUpdate);
    };
  }, [progressUid]);

  // Student's explicit choice wins; otherwise synced marker → profile course → highest level → A1.
  const activeCefrLevel: ActiveCefrLevel = useMemo(
    () =>
      preferredLevel ||
      resolvePreferredLevel({
        course: user?.course,
        completedSteps: progress?.completedSteps,
        skipLocal: true,
      }),
    [preferredLevel, user?.course, progress?.completedSteps],
  );
  const activeLevelMeta = LEVEL_META[activeCefrLevel];
  const realCompletedSteps = useMemo(
    () => withoutPreferenceMarkers(progress?.completedSteps),
    [progress?.completedSteps],
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 pb-24 lg:pb-12">
        <StudentHubHeroSlider
          studentDisplayName={studentDisplayName}
          streakCount={progress?.currentStreak ?? 1}
          completedStepsCount={realCompletedSteps.length}
          masteredCardsCount={progress?.masteredFlashcards?.length ?? 0}
          activeLevel={activeCefrLevel}
          isAuthenticated={isAuthenticated}
        />

        {/* Daily Goal Ring, 3 Rotating Daily Quests, Level XP & Milestones Unlocked */}
        <GamificationHubCard uid={progressUid} />

        {/* Level 1: The 3 Core Divisions — Positioned Immediately Above the Fold on Mobile & Desktop */}
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-5 pb-6 sm:pt-8 sm:pb-9 space-y-4 sm:space-y-6">
          <div className="flex items-end justify-between gap-3 border-b border-slate-200/80 pb-3 sm:pb-4">
            <div className="space-y-1">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
                01 / CORE DIVISIONS
              </p>
              <h2 className="gtf-section-title">
                Choose Your Division
              </h2>
            </div>
            <span className="hidden sm:inline-block text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
              One Workspace at a Time
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            <SubdivisionCard
              indexLabel="01 · LANGUAGE"
              title="German Language Academy"
              subtitle="Master A1 through C1 German with sequential lessons, word + sentence audio flashcards, step-by-step English grammar guides, and Goethe/telc practice exams."
              href={getAcademyHref(preferredLevel)}
              ctaLabel="Open Academy"
              theme="academy"
              accentTone="amber"
              imageUrl={HEADER_IMAGES.b1}
              badge="CEFR A1 – C1"
              metaItems={["5 Levels", "A1 – C1", "Goethe / telc"]}
            />

            <SubdivisionCard
              indexLabel="02 · ACADEMICS"
              title="Studienkolleg Hub"
              subtitle="Prepare for German public university Aufnahmeprüfung across M-, T-, W-, and G-Kurs with Formelsammlung, C-Tests, and TU Berlin / LMU / KIT archives."
              href="/studienkolleg"
              ctaLabel="Open Studienkolleg"
              theme="studienkolleg"
              accentTone="sky"
              imageUrl={HEADER_IMAGES.studienkolleg}
              badge="M · T · W · G-KURS"
              metaItems={["4 Live Tracks", "C-Test", "Ohne Taschenrechner"]}
            />

            <SubdivisionCard
              indexLabel="03 · HEALTHCARE"
              title="Fachsprache Pflege & Medizin"
              subtitle="Start B2 Anerkennung & Fachsprache modules today; full clinical ward ISBAR simulator and hospital cases are rolling out next."
              href="/pflege"
              ctaLabel="Open Pflege Status"
              theme="pflege"
              accentTone="emerald"
              imageUrl={HEADER_IMAGES.pflege}
              badge="B2 LIVE · ISBAR"
              metaItems={["B2 Track Live", "Anerkennung", "ISBAR Preview"]}
            />
          </div>
        </section>

        {/* Live 0–100 Germany Pathway Readiness Score & Next Action Banner */}
        <PathwayReadinessEngine mode="compact" />

        {/* Mistake-DNA Radar & 5-Min Daily Weak-Spot Remediation */}
        <MistakeDnaRadarCard mode="dashboard" uid={progressUid} />

        {/* Diagnostic-First Readiness & Mistake Snapshot */}
        <DiagnosticSnapshotFlow variant="dashboard" />

        {/* Secondary Navigation Cards: Dedicated Plan & Quick Resume */}
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-7 sm:pt-9 pb-12 space-y-4 sm:space-y-6">
          <div className="border-b border-slate-200/80 pb-3 sm:pb-4 space-y-1">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
              02 / DIRECT NAVIGATION
            </p>
            <h2 className="gtf-section-title">
              Guided Pathways &amp; Active Track
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <SubdivisionCard
              indexLabel={FREE_ACCESS_MODE ? "STUDY ROADMAP" : "MY PLAN · ROADMAP"}
              title={FREE_ACCESS_MODE ? "Study & Career Roadmap" : "My Plan & Career Roadmap"}
              subtitle="Inspect each milestone from A1 Foundations through Studienkolleg, University Admission, and Berlin Hospital Settlement."
              href="/pathways"
              ctaLabel={FREE_ACCESS_MODE ? "Open Roadmap" : "Open My Plan"}
              theme="hub"
              imageUrl={HEADER_IMAGES.hub}
              badge="8 MILESTONES"
              aspectClassName="min-h-[210px] sm:min-h-[230px]"
            />

            <SubdivisionCard
              indexLabel={`RECOMMENDED · ${activeLevelMeta.label}`}
              title={`Resume Track: ${activeLevelMeta.label} ${activeLevelMeta.cefr}`}
              subtitle={`Continue directly into the ${activeLevelMeta.label} subdivision folder grid — Vocabulary, Grammar, Hören & Lesen Lab, and Official Modelltests.`}
              href={`/academy/${activeCefrLevel}`}
              ctaLabel={`Open ${activeLevelMeta.label} Folder`}
              theme="academy"
              accentTone="amber"
              imageUrl={HEADER_IMAGES[activeCefrLevel]}
              badge={LEVEL_RESUME_BADGE[activeCefrLevel]}
              aspectClassName="min-h-[210px] sm:min-h-[230px]"
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-10 pb-24 lg:pb-10 px-4 sm:px-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-semibold tracking-wide text-slate-900">
              {BRAND.name} · {BRAND.headquarters}
            </p>
            <p className="text-[11px] text-slate-600">
              {BRAND.name} — {BRAND.advisoryTeamTitle} · {BRAND.supportEmail}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 font-semibold uppercase tracking-[0.14em] text-[11px]">
            <Link href="/" className="text-slate-600 hover:text-slate-900 transition">
              Home
            </Link>
            <Link href="/about" className="text-slate-600 hover:text-slate-900 transition">
              About
            </Link>
            <Link href="/academy" className="text-slate-600 hover:text-slate-900 transition">
              Academy
            </Link>
            <Link href="/studienkolleg" className="text-slate-600 hover:text-slate-900 transition">
              Studienkolleg
            </Link>
            <Link href="/pflege" className="text-slate-600 hover:text-slate-900 transition">
              Pflege
            </Link>
            <Link href="/pathways" className="text-slate-600 hover:text-slate-900 transition">
              {FREE_ACCESS_MODE ? "Roadmap" : "My Plan"}
            </Link>
          </div>
        </div>
      </footer>

      <BottomNavigationBar />
    </div>
  );
}
