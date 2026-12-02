import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { text } from "../model/access";
import { requireBatch } from "../model/batches";

/**
 * Posts an announcement to one or more batches the caller teaches (F-11). Email to students and
 * parents comes later with the Resend key (Q-6); the page offers a WhatsApp share link meanwhile.
 */
export const post = mutation({
  args: { batchIds: v.array(v.id("batches")), title: v.string(), bodyMd: v.string() },
  handler: async (ctx, { batchIds, title, bodyMd }) => {
    if (batchIds.length === 0 || batchIds.length > 50) throw new ConvexError("Pick 1 to 50 batches");
    let instituteId;
    let userId = "";
    for (const id of new Set(batchIds)) {
      const access = await requireBatch(ctx, id, "teach");
      if (instituteId && access.batch.instituteId !== instituteId) throw new ConvexError("Not found");
      instituteId = access.batch.instituteId;
      userId = access.userId;
    }
    return ctx.db.insert("announcements", {
      instituteId: instituteId!,
      batchIds: [...new Set(batchIds)],
      title: text(title, "Title", 200),
      bodyMd: text(bodyMd, "Message", 5000),
      createdBy: userId,
    });
  },
});
