// Student signals (F-36) and next-class brief rules (F-32). Plain thresholds, each flag with its
// reason. Thresholds are defaults until institutes can change them (T-402 tunes them with data).

export const THRESHOLDS = { attendancePercent: 75, missedHomework: 3 };

export type StudentFacts = {
  userId: string;
  name: string;
  attendancePercent: number | null;
  missedHomework: number;
  lastScore: number | null; // the latest test this batch took
  openDoubts: number;
  everAskedDoubt: boolean;
};

export const median = (values: number[]) => {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** The reasons a student needs attention; empty means none. */
export const atRiskReasons = (f: StudentFacts, scoreMedian: number | null) => {
  const reasons: string[] = [];
  if (f.attendancePercent !== null && f.attendancePercent < THRESHOLDS.attendancePercent) reasons.push(`attendance ${f.attendancePercent}%`);
  if (f.missedHomework >= THRESHOLDS.missedHomework) reasons.push(`${f.missedHomework} homework questions missed`);
  if (f.lastScore !== null && scoreMedian !== null && f.lastScore < scoreMedian) reasons.push(`last test ${f.lastScore}, batch median ${scoreMedian}`);
  return reasons;
};

/** Quiet strugglers: asked no doubts, scoring below the median, and missing classes. */
export const isQuietStruggler = (f: StudentFacts, scoreMedian: number | null) =>
  !f.everAskedDoubt &&
  f.lastScore !== null &&
  scoreMedian !== null &&
  f.lastScore < scoreMedian &&
  f.attendancePercent !== null &&
  f.attendancePercent < THRESHOLDS.attendancePercent;
