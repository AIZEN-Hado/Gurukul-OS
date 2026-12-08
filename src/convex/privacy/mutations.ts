import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import { mutation } from "../_generated/server";
import { activeRoles, requireMember, requireUser, text } from "../model/access";
import { audit } from "../model/audit";
import { dataRequestStatus, dataRequestType } from "../model/validators";

/**
 * Access, correction, erasure, grievance or nomination (F-13). Sent to an institute's owner, or to
 * the GurukulOS operator when no institute is named. The owner carries out an erasure with `erase`.
 */
export const createRequest = mutation({
  args: { instituteId: v.optional(v.id("institutes")), type: dataRequestType, details: v.string() },
  handler: async (ctx, { instituteId, type, details }) => {
    const user = await requireUser(ctx);
    if (instituteId) await requireMember(ctx, instituteId, "institute.read");
    const requestId = await ctx.db.insert("dataRequests", {
      instituteId,
      userId: user._id,
      type,
      details: text(details, "Details", 5000),
      status: "open",
    });
    await audit(ctx, { instituteId, actorUserId: user._id, action: `dataRequest.${type}`, entityType: "dataRequest", entityId: requestId });
    return requestId;
  },
});

export const resolve = mutation({
  args: {
    instituteId: v.id("institutes"),
    requestId: v.id("dataRequests"),
    status: dataRequestStatus,
    note: v.string(),
  },
  handler: async (ctx, { instituteId, requestId, status, note }) => {
    const { userId } = await requireMember(ctx, instituteId, "dataRequests.manage");
    const request = await ctx.db.get("dataRequests", requestId);
    if (!request || request.instituteId !== instituteId) throw new ConvexError("Not found");
    await ctx.db.patch("dataRequests", requestId, {
      status,
      resolutionNote: text(note, "Note", 2000, 0) || undefined,
      resolvedAt: status === "done" || status === "rejected" ? Date.now() : undefined,
    });
    await audit(ctx, { instituteId, actorUserId: userId, action: "dataRequest.resolve", entityType: "dataRequest", entityId: requestId, metadata: { status } });
  },
});


/**
 * Carries out an erasure request (F-13): deletes the person's learning records in this institute.
 * Fee, consent, data-request and audit rows stay for their legal period.
 */
export const erase = mutation({
  args: { instituteId: v.id("institutes"), requestId: v.id("dataRequests") },
  handler: async (ctx, { instituteId, requestId }) => {
    const { userId } = await requireMember(ctx, instituteId, "dataRequests.manage");
    const request = await ctx.db.get("dataRequests", requestId);
    if (!request || request.instituteId !== instituteId) throw new ConvexError("Not found");
    if (request.type !== "erasure" || request.status === "done" || request.status === "rejected") {
      throw new ConvexError("Only an open erasure request can be carried out");
    }
    if ((await activeRoles(ctx, instituteId, request.userId)).includes("owner")) {
      throw new ConvexError("An owner can't be erased from their own institute");
    }
    await ctx.db.patch("dataRequests", requestId, { status: "done", resolvedAt: Date.now() });
    await audit(ctx, { instituteId, actorUserId: userId, action: "dataRequest.erase", entityType: "dataRequest", entityId: requestId });
    await ctx.scheduler.runAfter(0, internal.privacy.internal.eraseRecords, { instituteId, userId: request.userId });
  },
});
