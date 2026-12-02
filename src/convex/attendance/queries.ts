import { ConvexError, v } from "convex/values";
import { query } from "../_generated/server";
import { getInInstitute, isStaff, requireMember } from "../model/access";
import { childrenOf, requireBatch } from "../model/batches";
import { namesOf } from "../model/people";

/** Active students of the session's batch with their current mark, if any. */
export const roster = query({
  args: { instituteId: v.id("institutes"), sessionId: v.id("sessions") },
  handler: async (ctx, { instituteId, sessionId }) => {
    const session = await getInInstitute(ctx, "sessions", sessionId, instituteId);
    await requireBatch(ctx, session.batchId, "assist");
    const students = await ctx.db
      .query("enrollments")
      .withIndex("by_batch", (q) => q.eq("batchId", session.batchId).eq("status", "active"))
      .take(500);
    const marks = await ctx.db
      .query("attendance")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .take(500);
    const byStudent = new Map(marks.map((m) => [m.studentUserId, m]));
    const names = await namesOf(ctx, students.map((s) => s.studentUserId));
    return students
      .map((s) => ({
        studentUserId: s.studentUserId,
        name: names.get(s.studentUserId)!,
        status: byStudent.get(s.studentUserId)?.status ?? null,
        markedAt: byStudent.get(s.studentUserId)?.markedAt ?? null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
});

/** Attendance totals for a student: the student, their parent, or staff (F-09). */
export const summary = query({
  args: { instituteId: v.id("institutes"), studentUserId: v.optional(v.string()) },
  handler: async (ctx, { instituteId, studentUserId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const student = studentUserId ?? userId;
    const allowed =
      student === userId ||
      isStaff(roles) ||
      (roles.includes("parent") && (await childrenOf(ctx, instituteId, userId)).includes(student));
    if (!allowed) throw new ConvexError("Not found");

    const rows = await ctx.db
      .query("attendance")
      .withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", student))
      .take(2000);
    const count = { present: 0, late: 0, absent: 0, excused: 0 };
    for (const r of rows) count[r.status]++;
    const counted = rows.length - count.excused;
    return {
      ...count,
      total: rows.length,
      percent: counted ? Math.round(((count.present + count.late) / counted) * 100) : null,
    };
  },
});
