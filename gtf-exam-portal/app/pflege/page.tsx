import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { BreadcrumbHeader, HEADER_IMAGES } from "@/components/BreadcrumbHeader";
import { SubdivisionCard } from "@/components/SubdivisionCard";
import { BottomNavigationBar } from "@/components/BottomNavigationBar";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { BRAND } from "@/lib/config";

export default function PflegePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar activeDivision="fachsprache_medizin" />

      <main className="flex-1 pb-24 lg:pb-12">
        <BreadcrumbHeader
          breadcrumbs={[
            { label: "Home", href: "/dashboard" },
            { label: "Pflege & Medizin" },
          ]}
          eyebrow="DIVISION 03 · FACHSPRACHE PFLEGE & MEDIZIN"
          title="Clinical German & Anerkennung."
          subtitle="Choose your clinical pathway below for ward dialogues, ISBAR shift handovers, hospital vocabulary decks, and Fachsprachenprüfung simulations."
          theme="pflege"
          backgroundImage={HEADER_IMAGES.pflege}
          backHref="/dashboard"
          backLabel="Hub"
        />

        <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-5 pb-10 sm:py-9 space-y-5 sm:space-y-7">
          <div className="rounded-3xl border border-amber-200/90 bg-amber-50/90 p-5 sm:p-6 text-slate-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-amber-800">
                CURRICULUM NOTICE · A1–B2 PRIORITY
              </span>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                Clinical hospital modules are paused while prioritizing Core German CEFR A1, A2, B1, and B2 certification.
              </p>
            </div>
            <Link
              href="/academy"
              className="relative z-20 shrink-0 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-slate-800 active:scale-[0.98] transition-all duration-150 shadow-sm cursor-pointer"
            >
              Go to Language Academy
            </Link>
          </div>

          <div className="flex items-end justify-between gap-3 border-b border-slate-200/80 pb-3 sm:pb-4">
            <div className="space-y-1">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                LEVEL 02 · CLINICAL TRACKS
              </p>
              <h2 className="gtf-section-title">
                Healthcare &amp; Dual Ausbildung Pathways
              </h2>
            </div>
            <span className="hidden sm:inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 shadow-2xs">
              Charité · Vivantes · LÄK
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <SubdivisionCard
              indexLabel="TRACK 01 · PFLEGE B1–B2"
              title="Pflege B1–B2 Clinical Track"
              subtitle="Specialized subdivision folder for international nurses and generalistische Pflegeausbildung — launching after A1–B2 rollout."
              href="/academy/ausbildung_pflege"
              ctaLabel="Coming Soon"
              theme="pflege"
              imageUrl={HEADER_IMAGES.pflege}
              badge="COMING SOON · A1–B2 FOCUS"
              metaItems={["Coming Soon", "A1–B2 Priority"]}
              comingSoon
            />

            <SubdivisionCard
              indexLabel="TRACK 02 · B2 FACHSPRACHE"
              title="B2 Anerkennung & Fachsprache"
              subtitle="B2 medical communication, Tarifvertrag & labor law reading labs, 122 Säulen grammar mastery, and state recognition preparation."
              href="/academy/b2"
              ctaLabel="Open B2 Subdivisions"
              theme="pflege"
              accentTone="emerald"
              imageUrl={HEADER_IMAGES.b2}
              badge="APPROBATION · FSP"
              metaItems={["B2 Grammar", "Clinical Audio", "telc B2"]}
            />
          </div>
        </section>

        {/* Dedicated Clinical ISBAR Simulator */}
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-12 space-y-5 sm:space-y-6">
          <div className="border-b border-slate-200/80 pb-3 sm:pb-4 space-y-1">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
              DEDICATED SIMULATOR
            </p>
            <h2 className="gtf-section-title">
              Interactive Clinical Dialogue &amp; ISBAR Handover Lab
            </h2>
          </div>

          <SubdivisionCard
            indexLabel="CLINICAL LAB · WARD TRAINING"
            title="ISBAR Handover & Patientenaufnahme Simulator"
            subtitle="Interactive clinical workspace for hospital case dialogues (KHK, Appendizitis, Apoplex), structured ISBAR reporting, and clinical Redemittel — coming soon."
            href="/academy/ausbildung_pflege/03-hoeren-lesen/pflege-clinical-hub"
            ctaLabel="Coming Soon"
            theme="pflege"
            imageUrl={HEADER_IMAGES.pflege}
            badge="COMING SOON · ISBAR"
            metaItems={["Case Dialogues", "Handover Form", "Redemittel"]}
            aspectClassName="min-h-[220px]"
            comingSoon
          />
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-10 pb-24 lg:pb-10 px-4 sm:px-8">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-semibold tracking-wide text-slate-900">
            {BRAND.name} · {BRAND.headquarters}
          </p>
          <div className="flex flex-wrap items-center gap-6 font-semibold uppercase tracking-[0.14em] text-[11px]">
            <Link href="/dashboard" className="text-slate-600 hover:text-slate-900 transition">
              Hub
            </Link>
            <Link href="/academy" className="text-slate-600 hover:text-slate-900 transition">
              Academy
            </Link>
            <Link href="/studienkolleg" className="text-slate-600 hover:text-slate-900 transition">
              Studienkolleg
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
