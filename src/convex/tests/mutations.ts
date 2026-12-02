import { ConvexError, v } from "convex/values";
import { mutation, type MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { getInInstitute, requireMember, text } from "../model/access";
import { audit } from "../model/audit";
import { marksFor } from "../model/marking";
import { marks as marksValidator, markingPreset } from "../model/validators";

const draftTest = async (ctx: MutationCtx, instituteId: Id<"institutes">, testId: Id<"tests">) => {
  const t = await getInInstitute(ctx, "tests", testId, instituteId);
  if (t.status !== "draft") throw new ConvexError("A published test can't be changed");
  return t;
};

export const create = mutation({
  args: {
    instituteId: v.id("institutes"),
    title: v.string(),
    durationMin: v.number(),
    opensAt: v.number(),
    closesAt: v.number(),
    batchIds: v.array(v.id("batches")),
    preset: markingPreset,
  },
  handler: async (ctx, { instituteId, ...args }) => {
    const { userId } = await requireMember(ctx, instituteId, "questions.manage");
    if (!Number.isInteger(args.durationMin) || args.durationMin < 5 || args.durationMin > 360) {
      throw new ConvexError("Duration is 5 to 360 minutes");
    }
    if (args.closesAt <= args.opensAt) throw new ConvexError("The test must close after it opens");
    if (args.batchIds.length === 0) throw new ConvexError("Pick at least one batch");
    for (const id of args.batchIds) await getInInstitute(ctx, "batches", id, instituteId);
    return ctx.db.insert("tests", {
      instituteId,
      ...args,
      title: text(args.title, "Title", 200),
      status: "draft",
      createdBy: userId,
    });
  },
});

/** Adds an approved question; marks come from the test's preset unless `custom` is given. */
export const addQuestion = mutation({
  args: {
    instituteId: v.id("institutes"),
    testId: v.id("tests"),
    questionId: v.id("questions"),
    section: v.string(),
    custom: v.optional(marksValidator),
  },
  handler: async (ctx, { instituteId, testId, questionId, section, custom }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    const test = await draftTest(ctx, instituteId, testId);
    const question = await getInInstitute(ctx, "questions", questionId, instituteId);
    if (question.status !== "approved") throw new ConvexError("Approve the question first");
    const existing = await ctx.db
      .query("testQuestions")
      .withIndex("by_test", (q) => q.eq("testId", testId))
      .take(300);
    if (existing.some((e) => e.questionId === questionId)) throw new ConvexError("Already in this test");
    if (custom && (custom.correct <= 0 || custom.wrong > 0)) throw new ConvexError("Right marks above 0, wrong marks 0 or less");
    return ctx.db.insert("testQuestions", {
      instituteId,
      testId,
      questionId,
      section: text(section, "Section", 50),
      position: existing.length,
      marks: marksFor(test.preset, question.type, custom),
    });
  },
});

export const removeQuestion = mutation({
  args: { instituteId: v.id("institutes"), testId: v.id("tests"), testQuestionId: v.id("testQuestions") },
  handler: async (ctx, { instituteId, testId, testQuestionId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    await draftTest(ctx, instituteId, testId);
    const tq = await getInInstitute(ctx, "testQuestions", testQuestionId, instituteId);
    if (tq.testId !== testId) throw new ConvexError("Not found");
    await ctx.db.delete("testQuestions", testQuestionId);
    const rest = await ctx.db
      .query("testQuestions")
      .withIndex("by_test", (q) => q.eq("testId", testId))
      .take(300);
    for (const [i, r] of rest.entries()) if (r.position !== i) await ctx.db.patch("testQuestions", r._id, { position: i });
  },
});

/** Freezes each question into the test, then opens it for the batches. Needs at least one question. */
export const publish = mutation({
  args: { instituteId: v.id("institutes"), testId: v.id("tests") },
  handler: async (ctx, { instituteId, testId }) => {
    const { userId } = await requireMember(ctx, instituteId, "questions.manage");
    await draftTest(ctx, instituteId, testId);
    const tqs = await ctx.db
      .query("testQuestions")
      .withIndex("by_test", (q) => q.eq("testId", testId))
      .take(300);
    if (tqs.length === 0) throw new ConvexError("Add at least one question first");
    for (const tq of tqs) {
      const q = (await ctx.db.get("questions", tq.questionId))!;
      await ctx.db.patch("testQuestions", tq._id, {
        snapshot: { type: q.type, stemMd: q.stemMd, options: q.options, answer: q.answer, solutionMd: q.solutionMd, topicId: q.topicId },
      });
    }
    await ctx.db.patch("tests", testId, { status: "published" });
    await audit(ctx, { instituteId, actorUserId: userId, action: "test.publish", entityType: "test", entityId: testId });
  },
});

export const close = mutation({
  args: { instituteId: v.id("institutes"), testId: v.id("tests") },
  handler: async (ctx, { instituteId, testId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    const t = await getInInstitute(ctx, "tests", testId, instituteId);
    if (t.status === "published") await ctx.db.patch("tests", testId, { status: "closed", closesAt: Math.min(t.closesAt, Date.now()) });
  },
});
