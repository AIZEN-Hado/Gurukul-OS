import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { getInInstitute, requireMember } from "../model/access";
import { cleanQuestion, stemFingerprint } from "../model/questions";
import { answerKey, questionOption, questionType } from "../model/validators";

const body = {
  type: questionType,
  stemMd: v.string(),
  options: v.optional(v.array(questionOption)),
  answer: answerKey,
  solutionMd: v.optional(v.string()),
  difficulty: v.number(),
  topicId: v.optional(v.id("topics")),
};

/**
 * Saves a draft (F-20). Returns the id and, when another question has the same wording, its id so
 * the page can warn without blocking.
 */
export const create = mutation({
  args: { instituteId: v.id("institutes"), ...body },
  handler: async (ctx, { instituteId, ...args }) => {
    const { userId } = await requireMember(ctx, instituteId, "questions.manage");
    const clean = cleanQuestion(args);
    const stemHash = stemFingerprint(clean.stemMd);
    const duplicate = await ctx.db
      .query("questions")
      .withIndex("by_stemHash", (q) => q.eq("instituteId", instituteId).eq("stemHash", stemHash))
      .first();
    const questionId = await ctx.db.insert("questions", {
      instituteId,
      type: args.type,
      ...clean,
      solutionMd: args.solutionMd?.trim() || undefined,
      difficulty: args.difficulty,
      topicId: args.topicId,
      status: "draft",
      stemHash,
      createdBy: userId,
    });
    return { questionId, duplicateOf: duplicate?._id ?? null };
  },
});

/** Edits a draft. Approved questions are retired by copying, so published tests never shift. */
export const update = mutation({
  args: { instituteId: v.id("institutes"), questionId: v.id("questions"), ...body },
  handler: async (ctx, { instituteId, questionId, ...args }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    const q = await getInInstitute(ctx, "questions", questionId, instituteId);
    if (q.status !== "draft") throw new ConvexError("Only drafts can be edited");
    const clean = cleanQuestion(args);
    await ctx.db.patch("questions", questionId, {
      type: args.type,
      ...clean,
      solutionMd: args.solutionMd?.trim() || undefined,
      difficulty: args.difficulty,
      topicId: args.topicId,
      stemHash: stemFingerprint(clean.stemMd),
    });
  },
});

/** Only approved questions can go in a test. */
export const approve = mutation({
  args: { instituteId: v.id("institutes"), questionId: v.id("questions") },
  handler: async (ctx, { instituteId, questionId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    await getInInstitute(ctx, "questions", questionId, instituteId);
    await ctx.db.patch("questions", questionId, { status: "approved" });
  },
});

export const remove = mutation({
  args: { instituteId: v.id("institutes"), questionId: v.id("questions") },
  handler: async (ctx, { instituteId, questionId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    await getInInstitute(ctx, "questions", questionId, instituteId);
    const used = await ctx.db
      .query("testQuestions")
      .withIndex("by_question", (q) => q.eq("questionId", questionId))
      .first();
    if (used) throw new ConvexError("This question is in a test");
    await ctx.db.delete("questions", questionId);
  },
});
