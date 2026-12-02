import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember, requireUser } from "../model/access";
import { hashToken } from "../model/tokens";

/** Invites not yet accepted or revoked. The page hides expired ones (queries can't read the clock). */
export const pending = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "members.manage");
    const rows = await ctx.db
      .query("invites")
      .withIndex("by_institute", (q) => q.eq("instituteId", instituteId))
      .order("desc")
      .take(100);
    return rows
      .filter((i) => !i.revoked && !i.acceptedBy)
      .map((i) => ({ _id: i._id, role: i.role, label: i.label, expiresAt: i.expiresAt }));
  },
});

/** What an invite link is for, shown before accepting. Null when it isn't valid. */
export const preview = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx);
    const tokenHash = await hashToken(token);
    const invite = await ctx.db
      .query("invites")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!invite || invite.revoked || invite.acceptedBy) return null;
    const institute = await ctx.db.get("institutes", invite.instituteId);
    return institute
      ? { instituteName: institute.name, role: invite.role, expiresAt: invite.expiresAt }
      : null;
  },
});
