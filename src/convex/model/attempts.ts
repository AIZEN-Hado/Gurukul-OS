import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { grade } from "./grading";

/** Grades every answer that can be graded by code and totals the score. Safe to run twice. */
export const finalize = async (ctx: MutationCtx, attemptId: Id<"attempts">, now: number) => {
  const attempt = (await ctx.db.get("attempts", attemptId))!;
  if (attempt.submittedAt !== undefined) return attempt;
  const tqs = await ctx.db
    .query("testQuestions")
    .withIndex("by_test", (q) => q.eq("testId", attempt.testId))
    .take(300);
  const saved = await ctx.db
    .query("attemptAnswers")
    .withIndex("by_attempt", (q) => q.eq("attemptId", attemptId))
    .take(300);
  const byQuestion = new Map(saved.map((a) => [a.testQuestionId, a]));

  let score = 0;
  for (const tq of tqs) {
    const snap = tq.snapshot!;
    const row = byQuestion.get(tq._id);
    const result = grade(snap.type, snap.answer, row?.response, tq.marks);
    if (result) score += result.marks;
    const fields = { marks: result?.marks, isCorrect: result?.correct ?? undefined, graded: !!result };
    if (row) await ctx.db.patch("attemptAnswers", row._id, fields);
    else await ctx.db.insert("attemptAnswers", { instituteId: attempt.instituteId, attemptId, testQuestionId: tq._id, response: {}, ...fields });
  }
  await ctx.db.patch("attempts", attemptId, { submittedAt: now, score });
  return { ...attempt, submittedAt: now, score } as Doc<"attempts">;
};
