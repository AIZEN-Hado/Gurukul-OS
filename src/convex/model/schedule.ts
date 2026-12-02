// Turns a weekly class into dated sessions in the institute's timezone (F-08).
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { addDays, localDay, zonedToUtc } from "./time";

export const WEEKS_AHEAD = 12;

/** Creates the schedule's sessions after `after` up to 12 weeks from now. Returns how many. */
export const generateSessions = async (
  ctx: MutationCtx,
  schedule: Doc<"schedules">,
  timezone: string,
  after: number,
  now: number,
) => {
  let created = 0;
  const today = localDay(now, timezone).date;
  for (let i = 0; i < WEEKS_AHEAD * 7; i++) {
    const date = addDays(today, i);
    if (new Date(`${date}T00:00:00Z`).getUTCDay() !== schedule.weekday) continue;
    const startsAt = zonedToUtc(date, schedule.startTime, timezone);
    if (startsAt <= Math.max(now, after)) continue;
    await ctx.db.insert("sessions", {
      instituteId: schedule.instituteId,
      batchId: schedule.batchId,
      scheduleId: schedule._id,
      startsAt,
      durationMin: schedule.durationMin,
      subject: schedule.subject,
      educatorUserId: schedule.educatorUserId,
      mode: schedule.mode,
      location: schedule.location,
      cancelled: false,
    });
    created++;
  }
  return created;
};
