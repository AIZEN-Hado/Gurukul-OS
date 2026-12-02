import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { activeRoles, getInInstitute, requireMember, requireUser, text } from "../model/access";
import { audit } from "../model/audit";
import { DAY_MS, hashToken, newToken } from "../model/tokens";
import { staffRole } from "../model/validators";

const INVITE_DAYS = 7;

/**
 * A single-use staff invite link, valid for 7 days (F-03). Returns the token once; the page turns
 * it into a link to share on WhatsApp or by email.
 */
export const create = mutation({
  args: { instituteId: v.id("institutes"), role: staffRole, label: v.string() },
  handler: async (ctx, { instituteId, role, label }) => {
    const { userId } = await requireMember(ctx, instituteId, "members.manage");
    const token = newToken();
    const inviteId = await ctx.db.insert("invites", {
      instituteId,
      role,
      label: text(label, "Who it's for", 100),
      tokenHash: await hashToken(token),
      expiresAt: Date.now() + INVITE_DAYS * DAY_MS,
      createdBy: userId,
      revoked: false,
    });
    await audit(ctx, {
      instituteId,
      actorUserId: userId,
      action: "invite.create",
      entityType: "invite",
      entityId: inviteId,
      metadata: { role },
    });
    return token;
  },
});

export const revoke = mutation({
  args: { instituteId: v.id("institutes"), inviteId: v.id("invites") },
  handler: async (ctx, { instituteId, inviteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "members.manage");
    await getInInstitute(ctx, "invites", inviteId, instituteId);
    await ctx.db.patch("invites", inviteId, { revoked: true });
    await audit(ctx, {
      instituteId,
      actorUserId: userId,
      action: "invite.revoke",
      entityType: "invite",
      entityId: inviteId,
    });
  },
});

/** The signed-in person accepts an invite and gets the role. */
export const accept = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await requireUser(ctx);
    const tokenHash = await hashToken(token);
    const invite = await ctx.db
      .query("invites")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!invite || invite.revoked || invite.acceptedBy || invite.expiresAt < Date.now()) {
      throw new ConvexError("This invite link is no longer valid. Ask for a new one.");
    }
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    if (!profile) throw new ConvexError("Complete your profile first");

    const roles = await activeRoles(ctx, invite.instituteId, user._id);
    if (!roles.includes(invite.role)) {
      await ctx.db.insert("memberships", {
        instituteId: invite.instituteId,
        userId: user._id,
        role: invite.role,
        status: "active",
      });
    }
    await ctx.db.patch("invites", invite._id, { acceptedBy: user._id });
    await audit(ctx, {
      instituteId: invite.instituteId,
      actorUserId: user._id,
      action: "invite.accept",
      entityType: "invite",
      entityId: invite._id,
      metadata: { role: invite.role },
    });
    return invite.instituteId;
  },
});
