"use client";

import { useEffect, useState } from "react";
import {
  PREFERRED_LEVEL_EVENT,
  PREFERRED_LEVEL_STORAGE_KEY,
  getPreferredLevel,
  type PreferredCefrLevel,
} from "@/lib/preferred-level";

/**
 * Live preferred CEFR level for client components. Returns `null` during SSR / first paint
 * (avoids hydration mismatches), then the stored choice, and updates instantly when the
 * student switches level in this tab or another tab.
 */
export function usePreferredLevel(): PreferredCefrLevel | null {
  const [level, setLevel] = useState<PreferredCefrLevel | null>(null);

  useEffect(() => {
    setLevel(getPreferredLevel());
    const onChange = (ev: Event) => {
      const detail = (ev as CustomEvent<PreferredCefrLevel>).detail;
      setLevel(detail || getPreferredLevel());
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === PREFERRED_LEVEL_STORAGE_KEY) setLevel(getPreferredLevel());
    };
    window.addEventListener(PREFERRED_LEVEL_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(PREFERRED_LEVEL_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return level;
}
