import { v } from "convex/values";
import { query } from "../_generated/server";
import { getInInstitute, requireMember } from "../model/access";
import { namesOf } from "../model/people";

/**
 * The student's attempt: questions without the key, their saved answers and the deadline. Once the
 * attempt is submitted and the test has closed, the key and solutions are included.
 */
export const mine = query({
  args: { instituteId: v.id("institutes"), testId: v.id("tests"), now: v.number() },
  handler: async (ctx, { instituteId, testId, now }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const test = await getInInstitute(ctx, "tests", testId, instituteId);
    const attempt = await ctx.db.query("attempts").withIndex("by_test", (q) => q.eq("testId", testId).eq("studentUserId", userId)).first();
    if (!attempt) return null;
    const tqs = await ctx.db.query("testQuestions").withIndex("by_test", (q) => q.eq("testId", testId)).take(300);
    const saved = await ctx.db.query("attemptAnswers").withIndex("by_attempt", (q) => q.eq("attemptId", attempt._id)).take(300);
    const byQ = new Map(saved.map((a) => [a.testQuestionId, a]));
    const reveal = attempt.submittedAt !== undefined && (test.status === "closed" || now >= test.closesAt);
    return {
      attemptId: attempt._id,
      title: test.title,
      deadlineAt: attempt.deadlineAt,
      submitted: attempt.submittedAt !== undefined,
      score: attempt.submittedAt !== undefined ? attempt.score : undefined,
      questions: tqs.map((tq) => {
        const s = tq.snapshot!;
        const a = byQ.get(tq._id);
        return {
          testQuestionId: tq._id,
          section: tq.section,
          type: s.type,
          stemMd: s.stemMd,
          options: s.options,
          marks: tq.marks,
          response: a?.response ?? {},
          result: reveal ? { marks: a?.marks, isCorrect: a?.isCorrect, key: s.answer, solutionMd: s.solutionMd } : undefined,
        };
      }),
    };
  },
});

/** Scores with rank and percentile for the test's submitted attempts (staff), and short answers to mark. */
export const results = query({
  args: { instituteId: v.id("institutes"), testId: v.id("tests") },
  handler: async (ctx, { instituteId, testId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    await getInInstitute(ctx, "tests", testId, instituteId);
    const attempts = (await ctx.db.query("attempts").withIndex("by_test", (q) => q.eq("testId", testId)).take(500)).filter((a) => a.submittedAt !== undefined);
    const names = await namesOf(ctx, attempts.map((a) => a.studentUserId));
    const scores = attempts.map((a) => a.score ?? 0);
    const rows = attempts
      .map((a) => ({
        attemptId: a._id,
        studentName: names.get(a.studentUserId)!,
        score: a.score ?? 0,
        rank: 1 + scores.filter((s) => s > (a.score ?? 0)).length,
        percentile: Math.round((scores.filter((s) => s < (a.score ?? 0)).length / scores.length) * 100),
      }))
      .sort((a, b) => a.rank - b.rank);

    const tqs = await ctx.db.query("testQuestions").withIndex("by_test", (q) => q.eq("testId", testId)).take(300);
    const stats = new Map(tqs.map((tq) => [tq._id, { correct: 0, wrong: 0 }]));
    const pending = [];
    for (const a of attempts) {
      const answers = await ctx.db.query("attemptAnswers").withIndex("by_attempt", (q) => q.eq("attemptId", a._id)).take(300);
      for (const ans of answers) {
        const stat = stats.get(ans.testQuestionId);
        if (stat && ans.isCorrect === true) stat.correct++;
        else if (stat && ans.isCorrect === false) stat.wrong++;
      }
      for (const ans of answers.filter((x) => !x.graded && x.response.text?.trim())) {
        const tq = (await ctx.db.get("testQuestions", ans.testQuestionId))!;
        pending.push({ attemptAnswerId: ans._id, studentName: names.get(a.studentUserId)!, stemMd: tq.snapshot!.stemMd, rubric: tq.snapshot!.answer.rubric, text: ans.response.text!, max: tq.marks.correct });
      }
    }
    const questions = tqs
      .filter((tq) => tq.snapshot)
      .map((tq) => ({
        testQuestionId: tq._id,
        stemMd: tq.snapshot!.stemMd,
        type: tq.snapshot!.type,
        answer: tq.snapshot!.answer,
        ...stats.get(tq._id)!,
        skipped: attempts.length - stats.get(tq._id)!.correct - stats.get(tq._id)!.wrong,
      }));
    return { rows, pending, questions };
  },
});

/** The caller's rank and percentile once the test has closed. */
export const myRank = query({
  args: { instituteId: v.id("institutes"), testId: v.id("tests"), now: v.number() },
  handler: async (ctx, { instituteId, testId, now }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const test = await getInInstitute(ctx, "tests", testId, instituteId);
    if (!(test.status === "closed" || now >= test.closesAt)) return null;
    const attempts = (await ctx.db.query("attempts").withIndex("by_test", (q) => q.eq("testId", testId)).take(500)).filter((a) => a.submittedAt !== undefined);
    const mine = attempts.find((a) => a.studentUserId === userId);
    if (!mine) return null;
    const scores = attempts.map((a) => a.score ?? 0);
    const s = mine.score ?? 0;
    return { score: s, rank: 1 + scores.filter((x) => x > s).length, of: scores.length, percentile: Math.round((scores.filter((x) => x < s).length / scores.length) * 100) };
  },
});
