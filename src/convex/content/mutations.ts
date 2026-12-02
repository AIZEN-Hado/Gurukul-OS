import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { getInInstitute, text } from "../model/access";
import { requireBatch } from "../model/batches";
import { contentKind } from "../model/validators";

const ALLOWED_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 25 * 1024 * 1024;

/** An upload URL for a file in the batch's library (staff who teach the batch). */
export const uploadUrl = mutation({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    await requireBatch(ctx, batchId, "teach");
    return ctx.storage.generateUploadUrl();
  },
});

/**
 * Adds a file, link, unlisted video link or note to a batch (F-10). An uploaded file is checked
 * against the type and size rules here, since the upload URL doesn't enforce them; a file that
 * fails is deleted.
 */
export const create = mutation({
  args: {
    batchId: v.id("batches"),
    kind: contentKind,
    title: v.string(),
    fileId: v.optional(v.id("_storage")),
    url: v.optional(v.string()),
    bodyMd: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { batch, userId } = await requireBatch(ctx, args.batchId, "teach");
    const item = {
      instituteId: batch.instituteId,
      batchId: batch._id,
      kind: args.kind,
      title: text(args.title, "Title", 200),
      createdBy: userId,
    };
    if (args.kind === "file") {
      if (!args.fileId) throw new ConvexError("Upload a file first");
      const meta = await ctx.db.system.get("_storage", args.fileId);
      if (!meta) throw new ConvexError("Upload a file first");
      if (!ALLOWED_TYPES.includes(meta.contentType ?? "") || meta.size > MAX_BYTES) {
        await ctx.storage.delete(args.fileId);
        throw new ConvexError("Only PDF, PNG, JPEG or WebP files up to 25 MB");
      }
      return ctx.db.insert("contentItems", { ...item, fileId: args.fileId });
    }
    if (args.kind === "note") {
      return ctx.db.insert("contentItems", { ...item, bodyMd: text(args.bodyMd ?? "", "Note", 20000) });
    }
    const url = text(args.url ?? "", "Link", 2000);
    if (!/^https:\/\//i.test(url)) throw new ConvexError("Links must start with https://");
    return ctx.db.insert("contentItems", { ...item, url });
  },
});

export const remove = mutation({
  args: { instituteId: v.id("institutes"), contentId: v.id("contentItems") },
  handler: async (ctx, { instituteId, contentId }) => {
    const item = await getInInstitute(ctx, "contentItems", contentId, instituteId);
    await requireBatch(ctx, item.batchId, "teach");
    if (item.fileId) await ctx.storage.delete(item.fileId);
    await ctx.db.delete("contentItems", contentId);
  },
});
