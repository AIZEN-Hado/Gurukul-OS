import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireUser } from "../model/access";
import { audit } from "../model/audit";
import { isMinor, isoDay, profileFor } from "../model/compliance";
import { NOTICES } from "../model/compliance/notices";
import { currentConsent, syncEnrollments } from "../model/consent";
import { consentPurpose } from "../model/validators";

/**
 * Gives or withdraws one purpose, for yourself (as an adult) or for your child (F-06). Withdrawing
 * `service` closes the student's batches at once.
 */
export const decide = mutation({
  args: {
    instituteId: v.id("institutes"),
    subjectUserId: v.string(),
    purpose: consentPurpose,
    granted: v.boolean(),
  },
  handler: async (ctx, { instituteId, subjectUserId, purpose, granted }) => {
    const user = await requireUser(ctx);
    const institute = await ctx.db.get("institutes", instituteId);
    if (!institute) throw new ConvexError("Not found");

    let method: "self" | "parent_online";
    if (subjectUserId === user._id) {
      const profile = await ctx.db
        .query("profiles")
        .withIndex("by_userId", (q) => q.eq("userId", user._id))
        .unique();
      if (!profile || isMinor(profile.dateOfBirth, isoDay(Date.now()), profileFor(institute.country))) {
        throw new ConvexError("A parent decides this for you");
      }
      method = "self";
    } else {
      const links = await ctx.db
        .query("guardianships")
        .withIndex("by_institute_parent", (q) => q.eq("instituteId", instituteId).eq("parentUserId", user._id))
        .take(20);
      if (!links.some((g) => g.studentUserId === subjectUserId)) throw new ConvexError("Not found");
      method = "parent_online";
    }

    const current = await currentConsent(ctx, instituteId, subjectUserId, purpose);
    if (!granted && current?.granted && !current.withdrawnAt) {
      await ctx.db.patch("consents", current._id, { withdrawnAt: Date.now() });
    } else if (granted) {
      await ctx.db.insert("consents", {
        instituteId,
        subjectUserId,
        grantedByUserId: user._id,
        purpose,
        noticeVersion: NOTICES[purpose].version,
        method,
        granted: true,
      });
    }
    await syncEnrollments(ctx, instituteId, subjectUserId);
    await audit(ctx, {
      instituteId,
      actorUserId: user._id,
      action: granted ? "consent.grant" : "consent.withdraw",
      entityType: "consent",
      entityId: subjectUserId,
      metadata: { purpose },
    });
  },
});
