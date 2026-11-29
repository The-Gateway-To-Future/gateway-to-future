"use client";

import { useEffect, useState } from "react";
import { SignalLow, WifiOff, X } from "lucide-react";

type ConnectionLike = {
  effectiveType?: string;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

function readNetworkMode(): "online" | "slow" | "offline" {
  if (typeof window === "undefined") return "online";
  if (navigator.onLine === false) return "offline";
  const conn = (navigator as Navigator & { connection?: ConnectionLike }).connection;
  if (conn) {
    if (conn.saveData) return "slow";
    const eff = (conn.effectiveType || "").toLowerCase();
    if (eff === "slow-2g" || eff === "2g" || eff === "3g") {
      return "slow";
    }
  }
  return "online";
}

export function NetworkStatusBanner() {
  const [mode, setMode] = useState<"online" | "slow" | "offline">("online");
  const [dismissedSlow, setDismissedSlow] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = readNetworkMode();
      setMode(next);
      if (next === "offline") setDismissedSlow(false);
    };

    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);

    const conn = (navigator as Navigator & { connection?: ConnectionLike }).connection;
    conn?.addEventListener?.("change", sync);

    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      conn?.removeEventListener?.("change", sync);
    };
  }, []);

  if (mode === "online") return null;
  if (mode === "slow" && dismissedSlow) return null;

  const isOffline = mode === "offline";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`sticky top-0 z-50 w-full border-b px-4 py-2 text-xs font-semibold backdrop-blur-md transition-colors ${
        isOffline
          ? "border-rose-300 bg-rose-50/95 text-rose-900"
          : "border-amber-300 bg-amber-50/95 text-amber-950"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {isOffline ? (
            <WifiOff className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
          ) : (
            <SignalLow className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          )}
          <p className="leading-snug">
            {isOffline ? (
              <>
                <span className="font-extrabold">Offline Mode:</span> Cached workbooks, Mistake-DNA
                drills, and local exam drafts stay saved on this device and sync once reconnected.
              </>
            ) : (
              <>
                <span className="font-extrabold">Low-Bandwidth (2G/3G) Detected:</span> Audio and
                AI grading remain available with local fallback if a request times out.
              </>
            )}
          </p>
        </div>

        {!isOffline && (
          <button
            type="button"
            onClick={() => setDismissedSlow(true)}
            aria-label="Dismiss low-bandwidth notice"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-amber-800 hover:bg-amber-200/60 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
