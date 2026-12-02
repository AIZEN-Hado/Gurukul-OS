import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember, requireUser } from "../model/access";
import { childrenOf } from "../model/batches";
import { NOTICES } from "../model/compliance/notices";
import { namesOf } from "../model/people";
import { hashToken } from "../model/tokens";

/** What a guardian link is for: the institute, the student, and the notices. */
export const preview = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx);
    const tokenHash = await hashToken(token);
    const request = await ctx.db
      .query("guardianRequests")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!request || request.acceptedBy) return null;
    const institute = await ctx.db.get("institutes", request.instituteId);
    if (!institute) return null;
    const names = await namesOf(ctx, [request.studentUserId]);
    return {
      instituteName: institute.name,
      studentName: names.get(request.studentUserId)!,
      expiresAt: request.expiresAt,
      notices: Object.values(NOTICES),
    };
  },
});

/** The caller's children in an institute (for parents' fee and attendance pages). */
export const myChildren = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const ids = await childrenOf(ctx, instituteId, userId);
    const names = await namesOf(ctx, ids);
    return ids.map((id) => ({ userId: id, name: names.get(id)! }));
  },
});
