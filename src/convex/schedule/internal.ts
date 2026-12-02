import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { generateSessions } from "../model/schedule";

/**
 * Runs daily: tops every weekly class up to 12 weeks of sessions (T-117). Works through the
 * schedules a page at a time so it never reads the whole table in one transaction.
 */
export const extendSessions = internalMutation({
  args: { cursor: v.optional(v.union(v.string(), v.null())) },
  handler: async (ctx, { cursor }) => {
    const page = await ctx.db.query("schedules").paginate({ numItems: 50, cursor: cursor ?? null });
    const now = Date.now();
    for (const schedule of page.page) {
      const institute = await ctx.db.get("institutes", schedule.instituteId);
      if (!institute) continue;
      const last = await ctx.db
        .query("sessions")
        .withIndex("by_schedule_start", (q) => q.eq("scheduleId", schedule._id))
        .order("desc")
        .first();
      await generateSessions(ctx, schedule, institute.timezone, last?.startsAt ?? 0, now);
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.schedule.internal.extendSessions, { cursor: page.continueCursor });
    }
  },
});
