import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, type MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { getInInstitute, requireMember } from "../model/access";
import { finalize } from "../model/attempts";
import { audit } from "../model/audit";
import { enrollmentsOf } from "../model/batches";
import { grade } from "../model/grading";
import { cleanQuestion } from "../model/questions";
import { answerKey, response } from "../model/validators";

/**
 * Starts a test, or resumes it with the answers and remaining time intact (F-22). The deadline is
 * fixed on the server when the attempt starts, so a reload can't buy more time.
 */
export const start = mutation({
  args: { instituteId: v.id("institutes"), testId: v.id("tests") },
  handler: async (ctx, { instituteId, testId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const test = await getInInstitute(ctx, "tests", testId, instituteId);
    if (!roles.includes("student") || test.status !== "published") throw new ConvexError("Not found");
    const enrolled = (await enrollmentsOf(ctx, instituteId, userId)).some(
      (e) => e.status === "active" && test.batchIds.includes(e.batchId),
    );
    if (!enrolled) throw new ConvexError("Not found");

    const existing = await ctx.db
      .query("attempts")
      .withIndex("by_test", (q) => q.eq("testId", testId).eq("studentUserId", userId))
      .first();
    if (existing) return existing._id;

    const now = Date.now();
    if (now < test.opensAt) throw new ConvexError("This test hasn't opened yet");
    if (now >= test.closesAt) throw new ConvexError("This test has closed");
    const deadlineAt = Math.min(now + test.durationMin * 60_000, test.closesAt);
    const attemptId = await ctx.db.insert("attempts", { instituteId, testId, studentUserId: userId, startedAt: now, deadlineAt });
    await ctx.scheduler.runAt(deadlineAt, internal.attempts.mutations.autoSubmit, { attemptId });
    return attemptId;
  },
});

const ownOpenAttempt = async (ctx: MutationCtx, instituteId: Id<"institutes">, attemptId: Id<"attempts">, userId: string) => {
  const attempt = await getInInstitute(ctx, "attempts", attemptId, instituteId);
  if (attempt.studentUserId !== userId) throw new ConvexError("Not found");
  return attempt;
};

/** Saves one answer. Refused once submitted or past the deadline. */
export const saveAnswer = mutation({
  args: { instituteId: v.id("institutes"), attemptId: v.id("attempts"), testQuestionId: v.id("testQuestions"), response },
  handler: async (ctx, { instituteId, attemptId, testQuestionId, response }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const attempt = await ownOpenAttempt(ctx, instituteId, attemptId, userId);
    if (attempt.submittedAt !== undefined || Date.now() > attempt.deadlineAt) throw new ConvexError("Time is up");
    const tq = await getInInstitute(ctx, "testQuestions", testQuestionId, instituteId);
    if (tq.testId !== attempt.testId) throw new ConvexError("Not found");
    const clean = {
      optionIds: response.optionIds?.slice(0, 8),
      value: response.value !== undefined && Number.isFinite(response.value) ? response.value : undefined,
      text: response.text?.slice(0, 5000),
    };
    const row = await ctx.db
      .query("attemptAnswers")
      .withIndex("by_attempt", (q) => q.eq("attemptId", attemptId).eq("testQuestionId", testQuestionId))
      .unique();
    if (row) await ctx.db.patch("attemptAnswers", row._id, { response: clean });
    else await ctx.db.insert("attemptAnswers", { instituteId, attemptId, testQuestionId, response: clean, graded: false });
  },
});

/** Submits and grades. Sending it twice does nothing the second time. */
export const submit = mutation({
  args: { instituteId: v.id("institutes"), attemptId: v.id("attempts") },
  handler: async (ctx, { instituteId, attemptId }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    await ownOpenAttempt(ctx, instituteId, attemptId, userId);
    await finalize(ctx, attemptId, Date.now());
  },
});

/** Runs at the deadline for students who didn't submit. */
export const autoSubmit = internalMutation({
  args: { attemptId: v.id("attempts") },
  handler: async (ctx, { attemptId }) => {
    if (await ctx.db.get("attempts", attemptId)) await finalize(ctx, attemptId, Date.now());
  },
});

/** An educator marks a short answer; the attempt's score is recomputed. */
export const gradeShortAnswer = mutation({
  args: { instituteId: v.id("institutes"), attemptAnswerId: v.id("attemptAnswers"), marks: v.number() },
  handler: async (ctx, { instituteId, attemptAnswerId, marks }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    const row = await getInInstitute(ctx, "attemptAnswers", attemptAnswerId, instituteId);
    const tq = (await ctx.db.get("testQuestions", row.testQuestionId))!;
    if (tq.snapshot?.type !== "short_answer") throw new ConvexError("Only short answers are marked by hand");
    if (!Number.isFinite(marks) || marks > tq.marks.correct || marks < tq.marks.wrong) throw new ConvexError("Marks are outside this question's range");
    await ctx.db.patch("attemptAnswers", row._id, { marks, graded: true, isCorrect: marks === tq.marks.correct });
    const all = await ctx.db
      .query("attemptAnswers")
      .withIndex("by_attempt", (q) => q.eq("attemptId", row.attemptId))
      .take(300);
    await ctx.db.patch("attempts", row.attemptId, { score: all.reduce((sum, a) => sum + (a.marks ?? 0), 0) });
  },
});

/** Corrects a wrong answer key on a published test and re-marks every submitted attempt (F-23). */
export const fixKey = mutation({
  args: { instituteId: v.id("institutes"), testQuestionId: v.id("testQuestions"), answer: answerKey },
  handler: async (ctx, { instituteId, testQuestionId, answer }) => {
    const { userId } = await requireMember(ctx, instituteId, "questions.manage");
    const tq = await getInInstitute(ctx, "testQuestions", testQuestionId, instituteId);
    const s = tq.snapshot;
    if (!s || s.type === "short_answer") throw new ConvexError("Only a published, auto-marked question has a key to correct");
    const key = cleanQuestion({ ...s, answer, difficulty: 1 }).answer;
    await ctx.db.patch("testQuestions", tq._id, { snapshot: { ...s, answer: key } });

    const attempts = await ctx.db.query("attempts").withIndex("by_test", (q) => q.eq("testId", tq.testId)).take(500);
    for (const attempt of attempts.filter((a) => a.submittedAt !== undefined)) {
      const row = await ctx.db
        .query("attemptAnswers")
        .withIndex("by_attempt", (q) => q.eq("attemptId", attempt._id).eq("testQuestionId", tq._id))
        .unique();
      if (!row) continue;
      const result = grade(s.type, key, row.response, tq.marks)!;
      await ctx.db.patch("attemptAnswers", row._id, { marks: result.marks, isCorrect: result.correct ?? undefined, graded: true });
      await ctx.db.patch("attempts", attempt._id, { score: (attempt.score ?? 0) - (row.marks ?? 0) + result.marks });
    }
    await audit(ctx, { instituteId, actorUserId: userId, action: "test.fixKey", entityType: "testQuestion", entityId: tq._id });
  },
});
