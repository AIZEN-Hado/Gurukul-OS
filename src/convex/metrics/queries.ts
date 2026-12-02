import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { median } from "../model/signals";

/**
 * Teaching metrics for the owner (T-401, roadmap Phase 4): measure first, then tune the rules.
 * Counts cover the institute's recent activity, capped so the page stays fast.
 */
export const overview = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "audit.read");
    const batches = [
      ...(await ctx.db.query("batches").withIndex("by_institute", (q) => q.eq("instituteId", instituteId).eq("archived", false)).take(100)),
    ];
    let doubts = 0;
    let stillConfused = 0;
    const hoursToFirstReply: number[] = [];
    let replies = 0;
    let reusedReplies = 0;
    for (const b of batches) {
      for (const status of ["open", "in_class", "meet_in_person", "answered", "resolved", "reopened"] as const) {
        const rows = await ctx.db.query("doubts").withIndex("by_batch_status", (q) => q.eq("batchId", b._id).eq("status", status)).take(300);
        for (const d of rows) {
          doubts++;
          if (d.stillConfused) stillConfused++;
          const first = await ctx.db.query("doubtReplies").withIndex("by_doubt", (q) => q.eq("doubtId", d._id)).first();
          if (first) hoursToFirstReply.push((first._creationTime - d._creationTime) / 3_600_000);
        }
      }
    }
    const bank = await ctx.db.query("answerBank").withIndex("by_target", (q) => q.eq("instituteId", instituteId)).take(2000);
    for (const a of bank) {
      replies += 1 + a.timesReused;
      reusedReplies += a.timesReused;
    }
    const subs = await ctx.db.query("homeworkSubmissions").withIndex("by_student", (q) => q.eq("instituteId", instituteId)).take(5000);
    const med = median(hoursToFirstReply);
    return {
      doubts,
      medianHoursToFirstReply: med === null ? null : Math.round(med * 10) / 10,
      stillConfusedPercent: doubts ? Math.round((stillConfused / doubts) * 100) : null,
      answerBankReusePercent: replies ? Math.round((reusedReplies / replies) * 100) : null,
      homeworkAnswers: subs.length,
      homeworkWithHintsPercent: subs.length ? Math.round((subs.filter((s) => s.hintsUsed > 0).length / subs.length) * 100) : null,
    };
  },
});
