import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { activeRoles, getInInstitute, requireMember } from "../model/access";
import { audit } from "../model/audit";

/**
 * Removes one role from a member (F-03). Admins can't remove owners, and the last owner can't be
 * removed. Access stops at the member's next call.
 */
export const revoke = mutation({
  args: { instituteId: v.id("institutes"), membershipId: v.id("memberships") },
  handler: async (ctx, { instituteId, membershipId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "members.manage");
    const target = await getInInstitute(ctx, "memberships", membershipId, instituteId);
    if (target.status !== "active") return;
    if (target.role === "owner") {
      if (!roles.includes("owner")) throw new ConvexError("Only an owner can remove an owner");
      const owners = await ctx.db
        .query("memberships")
        .withIndex("by_institute_role", (q) => q.eq("instituteId", instituteId).eq("role", "owner"))
        .take(20);
      if (owners.filter((o) => o.status === "active").length <= 1) {
        throw new ConvexError("The last owner can't be removed");
      }
    }
    await ctx.db.patch("memberships", membershipId, { status: "revoked" });
    if (target.role === "educator" || target.role === "assistant") {
      const stillStaff = (await activeRoles(ctx, instituteId, target.userId)).some(
        (r) => r === "educator" || r === "assistant",
      );
      if (!stillStaff) {
        const assignments = await ctx.db
          .query("batchStaff")
          .withIndex("by_institute_user", (q) => q.eq("instituteId", instituteId).eq("userId", target.userId))
          .take(200);
        for (const a of assignments) await ctx.db.delete("batchStaff", a._id);
      }
    }
    await audit(ctx, {
      instituteId,
      actorUserId: userId,
      action: "member.revoke",
      entityType: "membership",
      entityId: membershipId,
      metadata: { role: target.role },
    });
  },
});
