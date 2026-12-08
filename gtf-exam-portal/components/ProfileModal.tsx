"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarCheck2,
  Check,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  User,
  X,
} from "lucide-react";
import { FREE_ACCESS_MODE } from "@/lib/access";
import { BRAND } from "@/lib/config";
import { getActiveUserEmail, setActiveUserEmail } from "@/lib/client-storage";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEmailChanged?: (newEmail: string) => void;
}

export function ProfileModal({ isOpen, onClose, onEmailChanged }: ProfileModalProps) {
  const [email, setEmail] = useState(() => getActiveUserEmail());
  const [editing, setEditing] = useState(false);
  const [draftEmail, setDraftEmail] = useState(email);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = () => {
    const clean = draftEmail.trim().toLowerCase() || "demo@gatewaytofuture.com";
    setActiveUserEmail(clean);
    setEmail(clean);
    setEditing(false);
    setSavedSuccess(true);
    onEmailChanged?.(clean);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-gtf-dark/70 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/[0.08] ring-1 ring-slate-200/90 bg-white shadow-glass-modal overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Header with iOS Grabber bar on mobile */}
            <div className="flex sm:hidden justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#0A1628] to-slate-900 text-gtf-gold shadow-sm">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="gtf-display text-base font-bold tracking-[-0.03em] text-slate-900">
                    Student Profile
                  </h3>
                  <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                    GTF German Academy &amp; Relocation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Active Student Account Card */}
              <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/60 via-amber-100/20 to-white p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-amber-800">
                    Active Student License
                  </span>
                  {savedSuccess && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <Check className="h-3 w-3" /> Updated
                    </span>
                  )}
                </div>

                {editing ? (
                  <div className="space-y-2 mt-2">
                    <input
                      type="email"
                      value={draftEmail}
                      onChange={(e) => setDraftEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleSave}
                        className="flex-1 rounded-xl bg-gtf-primary py-2 text-xs font-semibold text-white shadow-sm hover:bg-gtf-dark active:scale-[0.98] transition-all duration-150 cursor-pointer"
                      >
                        Save Email
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftEmail(email);
                          setEditing(false);
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 mt-1">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <Mail className="h-4 w-4 text-amber-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-900 truncate">{email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftEmail(email);
                        setEditing(true);
                      }}
                      className="shrink-0 rounded-xl border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 shadow-xs hover:bg-amber-50 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                    >
                      Switch
                    </button>
                  </div>
                )}
                <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
                  Enrolled courses and workbooks are tied to this verified email address.
                </p>
              </div>

              {/* Quick Navigation Links */}
              <div className="space-y-2">
                <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Academy Hub
                </p>
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 overflow-hidden bg-white">
                  <Link
                    href="/pathways"
                    onClick={onClose}
                    className="flex items-center justify-between p-3.5 hover:bg-slate-50 active:scale-[0.99] transition-all duration-150"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-gtf-primary">
                        <GraduationCap className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">German Academic &amp; Career Roadmap</p>
                        <p className="text-[11px] text-slate-500">CEFR A1–B2, University &amp; Visa Stages</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>
                </div>
              </div>

              {/* Advisory & Mentorship Desk */}
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/gtf-logo.jpg"
                    alt="Gateway To Future — Berlin & India Advisory Team"
                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover shrink-0"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-900">{BRAND.mentorshipDeskTitle}</p>
                    <p className="text-[11px] font-semibold text-amber-700">{BRAND.advisoryTeamTitle}</p>
                  </div>
                </div>
                <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-gtf-primary shrink-0" />
                    <span>{BRAND.headquarters}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                    <a href={`mailto:${BRAND.supportEmail}`} className="font-medium text-slate-800 hover:underline">
                      {BRAND.supportEmail}
                    </a>
                  </div>
                  {FREE_ACCESS_MODE ? (
                    <div className="flex items-center gap-2 text-[11px] text-emerald-700 font-medium">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>100% Free Student Access · Live Cohorts &amp; Counseling Available</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <Lock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span>Direct Berlin Desk phone &amp; WhatsApp unlocked after paid consultation booking.</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <Link
                    href={FREE_ACCESS_MODE ? "/pricing" : "/pricing#consultation-booking"}
                    onClick={onClose}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 active:scale-[0.98] transition-all duration-150"
                  >
                    <CalendarCheck2 className="h-3.5 w-3.5" />
                    <span>{FREE_ACCESS_MODE ? "Free Access & Cohorts" : "Book Paid Consultation"}</span>
                  </Link>
                  <a
                    href={BRAND.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all duration-150"
                  >
                    <span>Website</span>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
