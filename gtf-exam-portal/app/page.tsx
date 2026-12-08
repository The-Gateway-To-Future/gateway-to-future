import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, HEADER_IMAGES } from "@/components/BreadcrumbHeader";
import { SubdivisionCard } from "@/components/SubdivisionCard";
import { CeoPortraitCard } from "@/components/CeoPortraitCard";
import { DiagnosticSnapshotFlow } from "@/components/DiagnosticSnapshotFlow";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import { WebOnly } from "@/components/ReaderAppNotice";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { BRAND } from "@/lib/config";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 pb-24 lg:pb-12">
        <BreadcrumbHeader
          breadcrumbs={[{ label: "Home" }, { label: "GTF Ecosystem" }]}
          eyebrow="THE GATEWAY TO FUTURE · BERLIN ECOSYSTEM"
          title="Your Gateway to Germany."
          subtitle="An engineered learning architecture for German language mastery, public Studienkolleg admission, and clinical Pflege recognition — built in Berlin for precision, clarity, and career placement."
          theme="hub"
          backgroundImage={HEADER_IMAGES.hub}
        >
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-white px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-950 shadow-sm hover:bg-slate-100 transition"
            >
              Enter Student Hub
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/30 bg-white/10 px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md transition hover:bg-white/20 hover:border-white/45"
            >
              Log In
            </Link>
          </div>
        </BreadcrumbHeader>

        {/* Level 1: The 3 Core Divisions */}
        <section className="mx-auto max-w-6xl px-4 sm:px-8 py-12 sm:py-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                LEVEL 01 · ENTERPRISE DIVISIONS
              </p>
              <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-slate-900">
                Select Your Preparation Division
              </h2>
            </div>
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              3 Core Tracks · Drill-Down Architecture
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <SubdivisionCard
              indexLabel="01 · LANGUAGE ACADEMY (ACTIVE)"
              title="German Language Academy"
              subtitle="Master CEFR A1 through B2 German across structured vocabulary decks, 122 Säulen grammar pillars, Hören labs, and Goethe/telc Modelltests."
              href="/academy"
              ctaLabel="Open Academy"
              theme="academy"
              imageUrl={HEADER_IMAGES.b1}
              badge="LIVE · CEFR A1 – B2"
              metaItems={["4 Levels Live", "122 Säulen", "Studio Audio"]}
            />

            <SubdivisionCard
              indexLabel="02 · UNIVERSITY BRIDGE (LIVE)"
              title="Studienkolleg Hub"
              subtitle="Live Aufnahmeprüfung preparation across T, M, W, and G-Kurs tracks with 6 university C-Tests, 18 Ohne-Taschenrechner math drills, and Formelsammlung."
              href="/studienkolleg"
              ctaLabel="Open Studienkolleg"
              theme="studienkolleg"
              imageUrl={HEADER_IMAGES.studienkolleg}
              badge="LIVE · 4 TRACKS"
              metaItems={["6 C-Tests", "18 Math Drills", "T · M · W · G"]}
            />

            <SubdivisionCard
              indexLabel="03 · CLINICAL HEALTHCARE"
              title="Fachsprache Pflege & Medizin"
              subtitle="Start B2 Anerkennung & Fachsprache modules today; full clinical ward ISBAR simulator and hospital cases are rolling out next."
              href="/pflege"
              ctaLabel="Open Pflege Hub"
              theme="pflege"
              imageUrl={HEADER_IMAGES.pflege}
              badge="B2 LIVE · ISBAR PREVIEW"
              metaItems={["B2 Track Live", "Anerkennung", "ISBAR Preview"]}
            />
          </div>
        </section>

        {/* Diagnostic-First Entry Flow: Readiness & Mistake Snapshot -> Recommended Next Step */}
        <DiagnosticSnapshotFlow variant="entry" />

        {/* Level 2: Institutional Advisory & About Us */}
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-12 sm:pb-16 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                INSTITUTIONAL ADVISORY · ABOUT US
              </p>
              <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-slate-900">
                {BRAND.advisoryTeamTitle}
              </h2>
            </div>
            <Link
              href="/about"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-700 hover:text-slate-950 transition"
            >
              About Gateway To Future →
            </Link>
          </div>

          <CeoPortraitCard />
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-10 pb-24 lg:pb-10 px-4 sm:px-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-semibold tracking-wide text-slate-900">
              {BRAND.name} · {BRAND.headquarters}
            </p>
            <p className="text-[11px] text-slate-600">
              {BRAND.name} — {BRAND.advisoryTeamTitle} ·{" "}
              <a href={`mailto:${BRAND.supportEmail}`} className="underline hover:text-slate-900">
                {BRAND.supportEmail}
              </a>
            </p>
            <p className="text-[10px] text-slate-500 max-w-xl leading-relaxed">
              All third-party exam boards and institutions are trademarks of their respective owners. Gateway To Future is an independent training and guidance provider.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 font-semibold uppercase tracking-[0.14em] text-[11px]">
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
            <WebOnly>
              <Link href="/pricing" className="text-slate-600 hover:text-slate-900 transition">
                {FREE_ACCESS_MODE ? "Free Access" : "Pricing"}
              </Link>
            </WebOnly>
            <Link href="/delete-account" className="text-slate-600 hover:text-slate-900 transition">
              Delete Account
            </Link>
            <Link href="/impressum" className="text-slate-600 hover:text-slate-900 transition">
              Impressum
            </Link>
            <Link href="/privacy" className="text-slate-600 hover:text-slate-900 transition">
              Privacy
            </Link>
            <Link href="/terms" className="text-slate-600 hover:text-slate-900 transition">
              Terms
            </Link>
          </div>
        </div>
      </footer>

      <BottomNavigationBar />
      
    </div>
  );
}
