import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { allows, getInInstitute } from "../model/access";
import { audit } from "../model/audit";
import { requireBatch } from "../model/batches";
import { DAY_MS } from "../model/tokens";
import { attendanceStatus } from "../model/validators";

/** After this, only an owner or admin can change a mark, and the change is audited (F-09). */
const EDIT_WINDOW_MS = 2 * DAY_MS;

/** Marks a session's attendance in one call: the page defaults everyone to present (F-09). */
export const mark = mutation({
  args: {
    instituteId: v.id("institutes"),
    sessionId: v.id("sessions"),
    marks: v.array(v.object({ studentUserId: v.string(), status: attendanceStatus })),
  },
  handler: async (ctx, { instituteId, sessionId, marks }) => {
    const session = await getInInstitute(ctx, "sessions", sessionId, instituteId);
    const { userId, roles } = await requireBatch(ctx, session.batchId, "assist");
    if (session.cancelled) throw new ConvexError("This session was cancelled");
    if (marks.length > 500) throw new ConvexError("Too many students in one call");

    const enrolled = new Set(
      (
        await ctx.db
          .query("enrollments")
          .withIndex("by_batch", (q) => q.eq("batchId", session.batchId).eq("status", "active"))
          .take(500)
      ).map((e) => e.studentUserId),
    );
    const now = Date.now();
    const manager = allows(roles, "batches.manage");
    for (const { studentUserId, status } of marks) {
      if (!enrolled.has(studentUserId)) throw new ConvexError("A student isn't in this batch");
      const existing = await ctx.db
        .query("attendance")
        .withIndex("by_session", (q) => q.eq("sessionId", sessionId).eq("studentUserId", studentUserId))
        .unique();
      if (!existing) {
        await ctx.db.insert("attendance", {
          instituteId,
          sessionId,
          batchId: session.batchId,
          studentUserId,
          status,
          markedBy: userId,
          markedAt: now,
        });
        continue;
      }
      if (existing.status === status) continue;
      const late = now - existing.markedAt > EDIT_WINDOW_MS;
      if (late && !manager) throw new ConvexError("After 48 hours only an admin can change attendance");
      await ctx.db.patch("attendance", existing._id, { status, markedBy: userId, markedAt: now });
      if (late) {
        await audit(ctx, {
          instituteId,
          actorUserId: userId,
          action: "attendance.late_edit",
          entityType: "attendance",
          entityId: existing._id,
          metadata: { from: existing.status, to: status },
        });
      }
    }
  },
});
