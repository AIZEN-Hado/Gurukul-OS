import { v } from "convex/values";
import { query } from "../_generated/server";
import { allows, requireMember } from "../model/access";
import { enrollmentsOf, readableBatchIds, requireBatch } from "../model/batches";
import { namesOf } from "../model/people";

/**
 * Batches the caller can see: all for owner and admin, assigned ones for staff, enrolled ones for
 * students (including those waiting for consent, so they see why), children's for parents.
 */
export const list = query({
  args: { instituteId: v.id("institutes"), includeArchived: v.optional(v.boolean()) },
  handler: async (ctx, { instituteId, includeArchived }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const readable = await readableBatchIds(ctx, instituteId, userId, roles);
    const pending = roles.includes("student")
      ? (await enrollmentsOf(ctx, instituteId, userId)).filter((e) => e.status === "pending_consent")
      : [];

    const batches = [];
    if (readable === "all") {
      for (const archived of includeArchived ? [false, true] : [false]) {
        batches.push(
          ...(await ctx.db
            .query("batches")
            .withIndex("by_institute", (q) => q.eq("instituteId", instituteId).eq("archived", archived))
            .take(200)),
        );
      }
    } else {
      for (const id of [...readable, ...pending.map((e) => e.batchId)]) {
        const b = await ctx.db.get("batches", id);
        if (b && (includeArchived || !b.archived)) batches.push(b);
      }
    }
    const waiting = new Set(pending.map((e) => e.batchId));
    return batches.map((b) => ({
      _id: b._id,
      name: b.name,
      exam: b.exam,
      subjects: b.subjects,
      archived: b.archived,
      waitingForConsent: waiting.has(b._id) && (readable === "all" || !readable.has(b._id)),
    }));
  },
});

/** One batch. Staff also get the join code, the staff list and whether they can manage it. */
export const get = query({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    const { batch, roles, userId } = await requireBatch(ctx, batchId, "read");
    const staffRows = await ctx.db
      .query("batchStaff")
      .withIndex("by_batch", (q) => q.eq("batchId", batchId))
      .take(100);
    const names = await namesOf(ctx, staffRows.map((s) => s.userId));
    const canManage = allows(roles, "batches.manage");
    const canTeach = canManage || (roles.includes("educator") && staffRows.some((s) => s.userId === userId));
    const canAssist = canTeach || (roles.includes("assistant") && staffRows.some((s) => s.userId === userId));
    return {
      ...batch,
      inviteCode: canAssist ? batch.inviteCode : undefined,
      staff: staffRows.map((s) => ({ _id: s._id, userId: s.userId, subject: s.subject, name: names.get(s.userId)! })),
      canManage,
      canTeach,
      canAssist,
    };
  },
});

/** Students in the batch with their enrollment status (staff of the batch). */
export const students = query({
  args: { batchId: v.id("batches") },
  handler: async (ctx, { batchId }) => {
    await requireBatch(ctx, batchId, "assist");
    const rows = [];
    for (const status of ["active", "pending_consent"] as const) {
      rows.push(
        ...(await ctx.db
          .query("enrollments")
          .withIndex("by_batch", (q) => q.eq("batchId", batchId).eq("status", status))
          .take(500)),
      );
    }
    const names = await namesOf(ctx, rows.map((e) => e.studentUserId));
    return rows.map((e) => ({
      enrollmentId: e._id,
      userId: e.studentUserId,
      status: e.status,
      name: names.get(e.studentUserId)!,
    }));
  },
});
