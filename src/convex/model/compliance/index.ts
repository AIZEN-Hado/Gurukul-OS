// Compliance profiles (ADR-0011, docs/compliance/privacy-core.md). Code never checks a country
// directly: it asks the institute's profile. Countries without a module get the default.

export type ComplianceProfile = {
  id: string;
  minorAgeThreshold: number; // under this, guardian consent is required
  guardianConsentRequired: boolean;
  noticeLocales: string[];
  breachAuthorityDeadlineHours: number | null;
  breachAuthorityName: string | null;
  minLogRetentionDays: number;
  preErasureNoticeHours: number | null;
};

const DEFAULT_PROFILE: ComplianceProfile = {
  id: "default",
  minorAgeThreshold: 18,
  guardianConsentRequired: true,
  noticeLocales: ["en"],
  breachAuthorityDeadlineHours: null,
  breachAuthorityName: null,
  minLogRetentionDays: 365,
  preErasureNoticeHours: null,
};

const PROFILES: Record<string, ComplianceProfile> = {
  IN: {
    ...DEFAULT_PROFILE,
    id: "IN",
    noticeLocales: ["en", "hi"],
    breachAuthorityDeadlineHours: 72,
    breachAuthorityName: "Data Protection Board of India",
    preErasureNoticeHours: 48,
  },
};

export const profileFor = (country: string): ComplianceProfile =>
  PROFILES[country] ?? DEFAULT_PROFILE;

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A real calendar date written as YYYY-MM-DD. */
export const isIsoDate = (value: string): boolean => {
  const m = DATE.exec(value);
  if (!m) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
};

/** Today's date (UTC) for a timestamp. Call it in mutations only: queries can't read the clock. */
export const isoDay = (now: number): string => new Date(now).toISOString().slice(0, 10);

/** Whole years between two YYYY-MM-DD dates. */
export const ageOn = (dateOfBirth: string, day: string): number => {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number);
  const [ty, tm, td] = day.split("-").map(Number);
  const hadBirthday = tm > bm || (tm === bm && td >= bd);
  return ty - by - (hadBirthday ? 0 : 1);
};

export const isMinor = (dateOfBirth: string, day: string, profile: ComplianceProfile) =>
  ageOn(dateOfBirth, day) < profile.minorAgeThreshold;
