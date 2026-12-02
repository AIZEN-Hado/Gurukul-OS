import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireMember } from "../model/access";

/** An upload URL for a photo of a student's working. The doubt or answer that uses it checks it. */
export const uploadUrl = mutation({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "institute.read");
    return ctx.storage.generateUploadUrl();
  },
});
