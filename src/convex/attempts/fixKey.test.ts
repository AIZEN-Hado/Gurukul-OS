import { expect, test } from "vitest";
import { api } from "../_generated/api";
import { world } from "../harness.testutils";

test("correcting a key re-marks submitted attempts, once, and only for the owning institute", async () => {
  const { t, a, b, inA, ownerB } = await world();
  const { testQuestionId, attemptId } = await t.run(async (ctx) => {
    const questionId = await ctx.db.insert("questions", { instituteId: a, type: "integer", stemMd: "q", answer: { value: 3 }, difficulty: 1, status: "approved", stemHash: "q", createdBy: "x" });
    const testId = await ctx.db.insert("tests", { instituteId: a, title: "T", durationMin: 30, opensAt: 0, closesAt: 1, batchIds: [], preset: "jee_main", status: "closed", createdBy: "x" });
    const testQuestionId = await ctx.db.insert("testQuestions", { instituteId: a, testId, questionId, section: "A", position: 0, marks: { correct: 4, wrong: -1, partial: false }, snapshot: { type: "integer", stemMd: "q", answer: { value: 3 } } });
    const attemptId = await ctx.db.insert("attempts", { instituteId: a, testId, studentUserId: inA.student.userId, startedAt: 0, deadlineAt: 1, submittedAt: 1, score: -1 });
    await ctx.db.insert("attemptAnswers", { instituteId: a, attemptId, testQuestionId, response: { value: 4 }, marks: -1, isCorrect: false, graded: true });
    return { testQuestionId, attemptId };
  });
  const score = () => t.run(async (ctx) => (await ctx.db.get("attempts", attemptId))!.score);
  const args = { testQuestionId, answer: { value: 4 } };

  await expect(ownerB.mutation(api.attempts.mutations.fixKey, { instituteId: b, ...args })).rejects.toThrow("Not found");
  await inA.owner.mutation(api.attempts.mutations.fixKey, { instituteId: a, ...args });
  expect(await score()).toBe(4);
  await inA.owner.mutation(api.attempts.mutations.fixKey, { instituteId: a, ...args });
  expect(await score()).toBe(4);
});
