/**
 * Reversible Free-Access Mode Switch for `gtf-exam-portal`.
 *
 * Flip `FREE_ACCESS_MODE` back to `false` (1 line) to restore paid tiers,
 * pack locks, checkout flows, and Pro gates without losing monetization code.
 */
export const FREE_ACCESS_MODE = true;

export function isFreeAccessEnabled(): boolean {
  return FREE_ACCESS_MODE || process.env.NEXT_PUBLIC_FREE_LAUNCH_MODE === "true";
}

export function hasFullStudentAccess(options: {
  isSignedIn: boolean;
  isAdmin?: boolean;
  hasPaidEntitlement?: boolean;
}): boolean {
  if (options.isAdmin) return true;
  if (FREE_ACCESS_MODE) return options.isSignedIn;
  return Boolean(options.hasPaidEntitlement);
}

export function isFeatureUnlocked(options: {
  isFreeItem?: boolean;
  isSignedIn?: boolean;
  isAdmin?: boolean;
  unlockedSlugs?: ReadonlySet<string> | readonly string[];
  requiredSlugs?: readonly string[];
}): boolean {
  if (options.isAdmin || options.isFreeItem) return true;
  if (FREE_ACCESS_MODE) return options.isSignedIn !== false;
  if (process.env.NEXT_PUBLIC_FREE_LAUNCH_MODE === "true") return true;

  const required = options.requiredSlugs || [];
  if (required.length === 0) return false;

  const unlockedSet =
    options.unlockedSlugs instanceof Set
      ? options.unlockedSlugs
      : new Set(options.unlockedSlugs || []);

  return required.some((slug) => unlockedSet.has(slug));
}
