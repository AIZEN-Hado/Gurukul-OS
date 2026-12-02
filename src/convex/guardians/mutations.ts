import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { activeRoles, requireAdult, requireMember, requireUser, text } from "../model/access";
import { audit } from "../model/audit";
import { decisionsArg, recordDecisions } from "../model/consent";
import { DAY_MS, hashToken, newToken } from "../model/tokens";

const REQUEST_DAYS = 7;

/** A minor makes a link to send to a parent (F-06). Returns the token once. */
export const createRequest = mutation({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    if (!roles.includes("student")) throw new ConvexError("Only students can ask a parent");
    const token = newToken();
    await ctx.db.insert("guardianRequests", {
      instituteId,
      studentUserId: userId,
      tokenHash: await hashToken(token),
      expiresAt: Date.now() + REQUEST_DAYS * DAY_MS,
    });
    return token;
  },
});

/**
 * A parent opens the link, signed in as an adult, confirms the relationship and decides on each
 * purpose. `service` opens the student's batches.
 */
export const confirm = mutation({
  args: { token: v.string(), relationship: v.string(), decisions: decisionsArg },
  handler: async (ctx, { token, relationship, decisions }) => {
    const user = await requireUser(ctx);
    const tokenHash = await hashToken(token);
    const request = await ctx.db
      .query("guardianRequests")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!request || request.acceptedBy || request.expiresAt < Date.now()) {
      throw new ConvexError("This link is no longer valid. Ask the student for a new one.");
    }
    if (request.studentUserId === user._id) throw new ConvexError("A parent must open this link");
    const institute = (await ctx.db.get("institutes", request.instituteId))!;
    await requireAdult(ctx, user._id, institute.country);

    const existing = await ctx.db
      .query("guardianships")
      .withIndex("by_institute_parent", (q) => q.eq("instituteId", institute._id).eq("parentUserId", user._id))
      .take(20);
    if (!existing.some((g) => g.studentUserId === request.studentUserId)) {
      await ctx.db.insert("guardianships", {
        instituteId: institute._id,
        parentUserId: user._id,
        studentUserId: request.studentUserId,
        relationship: text(relationship, "Relationship", 50),
        method: "link_adult_account",
      });
    }
    if (!(await activeRoles(ctx, institute._id, user._id)).includes("parent")) {
      await ctx.db.insert("memberships", { instituteId: institute._id, userId: user._id, role: "parent", status: "active" });
    }
    await recordDecisions(ctx, {
      instituteId: institute._id,
      subjectUserId: request.studentUserId,
      grantedByUserId: user._id,
      method: "parent_online",
      decisions,
    });
    await ctx.db.patch("guardianRequests", request._id, { acceptedBy: user._id });
    await audit(ctx, {
      instituteId: institute._id,
      actorUserId: user._id,
      action: "consent.guardian",
      entityType: "guardianRequest",
      entityId: request._id,
      metadata: { service: decisions.service, communications: decisions.communications, ai_improvement: decisions.ai_improvement },
    });
    return institute._id;
  },
});
