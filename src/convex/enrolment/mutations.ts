import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { activeRoles, requireUser } from "../model/access";
import { audit } from "../model/audit";
import { isMinor, isoDay, profileFor } from "../model/compliance";
import { decisionsArg, hasService, recordDecisions, syncEnrollments } from "../model/consent";

/**
 * A student joins a batch with its code (F-05). An adult decides on the notices here and starts at
 * once. A minor (by the institute's compliance profile) waits for a parent's consent (F-06): their
 * decisions are ignored and the batch stays closed until a guardian grants `service`.
 */
export const join = mutation({
  args: { code: v.string(), decisions: v.optional(decisionsArg) },
  handler: async (ctx, { code, decisions }) => {
    const user = await requireUser(ctx);
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    if (!profile) throw new ConvexError("Complete your profile first");

    const batch = await ctx.db
      .query("batches")
      .withIndex("by_inviteCode", (q) => q.eq("inviteCode", code.trim().toUpperCase()))
      .unique();
    if (!batch || batch.archived) throw new ConvexError("That code doesn't match a batch");
    const institute = (await ctx.db.get("institutes", batch.instituteId))!;
    const minor = isMinor(profile.dateOfBirth, isoDay(Date.now()), profileFor(institute.country));

    if (!(await activeRoles(ctx, institute._id, user._id)).includes("student")) {
      await ctx.db.insert("memberships", { instituteId: institute._id, userId: user._id, role: "student", status: "active" });
    }
    const existing = (
      await ctx.db
        .query("enrollments")
        .withIndex("by_institute_student", (q) => q.eq("instituteId", institute._id).eq("studentUserId", user._id))
        .take(100)
    ).find((e) => e.batchId === batch._id);
    if (existing && existing.status !== "left") {
      return { instituteId: institute._id, batchId: batch._id, status: existing.status, minor };
    }
    if (existing) await ctx.db.patch("enrollments", existing._id, { status: "pending_consent" });
    else {
      await ctx.db.insert("enrollments", { instituteId: institute._id, batchId: batch._id, studentUserId: user._id, status: "pending_consent" });
    }

    if (!minor && !(await hasService(ctx, institute._id, user._id))) {
      if (!decisions?.service) throw new ConvexError("Accept the service notice to join");
      await recordDecisions(ctx, {
        instituteId: institute._id,
        subjectUserId: user._id,
        grantedByUserId: user._id,
        method: "self",
        decisions,
      });
    } else {
      await syncEnrollments(ctx, institute._id, user._id);
    }
    await audit(ctx, { instituteId: institute._id, actorUserId: user._id, action: "enrollment.join", entityType: "batch", entityId: batch._id });

    const status = (await hasService(ctx, institute._id, user._id)) ? "active" : "pending_consent";
    return { instituteId: institute._id, batchId: batch._id, status, minor };
  },
});
