import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireBatch } from "../model/batches";

/**
 * The batch's library. File URLs don't expire, so they are only handed to people who can read the
 * batch (ADR-0012, docs/architecture/security.md).
 */
export const list = query({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    await requireBatch(ctx, batchId, "read");
    const items = await ctx.db
      .query("contentItems")
      .withIndex("by_batch", (q) => q.eq("batchId", batchId))
      .order("desc")
      .take(200);
    return Promise.all(
      items.map(async (i) => ({
        _id: i._id,
        kind: i.kind,
        title: i.title,
        url: i.fileId ? await ctx.storage.getUrl(i.fileId) : i.url,
        bodyMd: i.bodyMd,
        createdAt: i._creationTime,
      })),
    );
  },
});
