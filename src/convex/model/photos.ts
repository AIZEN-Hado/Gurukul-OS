// Photos of a student's working (doubts and homework, T-312). The upload URL doesn't enforce type
// or size, so the save checks them and deletes a file that fails.
import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024;

export const checkPhoto = async (ctx: MutationCtx, fileId: Id<"_storage"> | undefined) => {
  if (!fileId) return undefined;
  const meta = await ctx.db.system.get("_storage", fileId);
  if (!meta) throw new ConvexError("Upload the photo again");
  if (!TYPES.includes(meta.contentType ?? "") || meta.size > MAX_BYTES) {
    await ctx.storage.delete(fileId);
    throw new ConvexError("Photos must be JPEG, PNG or WebP, up to 8 MB");
  }
  return fileId;
};
