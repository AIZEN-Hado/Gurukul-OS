import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { readableBatchIds } from "../model/batches";
import { namesOf } from "../model/people";

/** Recent announcements for the batches the caller can see. */
export const list = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const readable = await readableBatchIds(ctx, instituteId, userId, roles);
    const rows = (
      await ctx.db
        .query("announcements")
        .withIndex("by_institute", (q) => q.eq("instituteId", instituteId))
        .order("desc")
        .take(200)
    )
      .filter((a) => readable === "all" || a.batchIds.some((id) => readable.has(id)))
      .slice(0, 50);
    const names = await namesOf(ctx, rows.map((a) => a.createdBy));
    return rows.map((a) => ({
      _id: a._id,
      title: a.title,
      bodyMd: a.bodyMd,
      at: a._creationTime,
      by: names.get(a.createdBy)!,
    }));
  },
});
