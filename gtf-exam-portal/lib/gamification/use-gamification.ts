"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { resolveProgressUid, USER_PROGRESS_EVENT } from "@/lib/firebase/progress";
import { MISTAKE_DNA_EVENT } from "@/lib/mistake-dna/store";
import { PREFERRED_LEVEL_EVENT } from "@/lib/preferred-level";
import {
  GTF_GAMIFICATION_EVENT,
  getLocalGamificationView,
  loadGamificationView,
  type GamificationViewModel,
} from "./store";

const lastCloudSyncByUid = new Map<string, number>();
const CLOUD_SYNC_TTL_MS = 15_000;

export function useGamification(options?: {
  uidOverride?: string;
  syncCloud?: boolean;
}): {
  view: GamificationViewModel | null;
  syncedFromCloud: boolean;
  uid: string;
} {
  const { user } = useAuth();
  const uid = useMemo(
    () => options?.uidOverride || resolveProgressUid(user),
    [options?.uidOverride, user],
  );
  const syncCloud = options?.syncCloud ?? false;

  const [view, setView] = useState<GamificationViewModel | null>(null);
  const [syncedFromCloud, setSyncedFromCloud] = useState(false);

  useEffect(() => {
    let active = true;

    // 1. Synchronous 0ms local read after hydration (avoids SSR mismatch)
    const initial = getLocalGamificationView(uid, user?.course);
    setView(initial);

    // 2. Cloud Firestore hydration (deduped across components within 15s)
    const now = Date.now();
    const lastSync = lastCloudSyncByUid.get(uid) || 0;
    if (syncCloud && now - lastSync > CLOUD_SYNC_TTL_MS) {
      lastCloudSyncByUid.set(uid, now);
      loadGamificationView(uid, user?.course)
        .then((res) => {
          if (!active) return;
          setView(res.view);
          setSyncedFromCloud(res.syncedFromCloud);
        })
        .catch(() => {
          // retain optimistic local view
        });
    }

    const refreshLocal = () => {
      if (!active) return;
      setView(getLocalGamificationView(uid, user?.course));
    };

    const onGamificationUpdated = (ev: Event) => {
      if (!active) return;
      const detail = (ev as CustomEvent<GamificationViewModel>).detail;
      if (detail && detail.summary?.uid === initial.summary.uid) {
        setView(detail);
      } else {
        refreshLocal();
      }
    };

    window.addEventListener(GTF_GAMIFICATION_EVENT, onGamificationUpdated);
    window.addEventListener(USER_PROGRESS_EVENT, refreshLocal);
    window.addEventListener(MISTAKE_DNA_EVENT, refreshLocal);
    window.addEventListener(PREFERRED_LEVEL_EVENT, refreshLocal);

    return () => {
      active = false;
      window.removeEventListener(GTF_GAMIFICATION_EVENT, onGamificationUpdated);
      window.removeEventListener(USER_PROGRESS_EVENT, refreshLocal);
      window.removeEventListener(MISTAKE_DNA_EVENT, refreshLocal);
      window.removeEventListener(PREFERRED_LEVEL_EVENT, refreshLocal);
    };
  }, [uid, user?.course, syncCloud]);

  return { view, syncedFromCloud, uid };
}
