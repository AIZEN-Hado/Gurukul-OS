import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireBatch } from "../model/batches";
import { doubtTargetType } from "../model/validators";

/**
 * Past replies worth reusing for a doubt group (F-35): the same target first, then replies whose
 * wording matches the doubt. Only from this institute, each with the reason it matched.
 */
export const suggestions = query({
  args: { batchId: v.id("batches"), targetType: doubtTargetType, targetId: v.string(), text: v.string() },
  handler: async (ctx, { batchId, targetType, targetId, text }) => {
    const { batch } = await requireBatch(ctx, batchId, "assist");
    const same = await ctx.db
      .query("answerBank")
      .withIndex("by_target", (q) => q.eq("instituteId", batch.instituteId).eq("targetType", targetType).eq("targetId", targetId))
      .take(5);
    const out = same.map((a) => ({ _id: a._id, bodyMd: a.bodyMd, timesReused: a.timesReused, why: `already answered for ${a.targetLabel}` }));
    if (text.trim().length >= 4) {
      const worded = await ctx.db
        .query("answerBank")
        .withSearchIndex("search_body", (q) => q.search("bodyMd", text).eq("instituteId", batch.instituteId))
        .take(5);
      for (const a of worded) {
        if (!out.some((o) => o._id === a._id)) out.push({ _id: a._id, bodyMd: a.bodyMd, timesReused: a.timesReused, why: `similar wording (answered for ${a.targetLabel})` });
      }
    }
    return out.slice(0, 6);
  },
});
