import { ConvexError, v } from "convex/values";
import { mutation, type MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { getInInstitute, text } from "../model/access";
import { requireBatch } from "../model/batches";
import { grade } from "../model/grading";
import { checkPhoto } from "../model/photos";
import { response } from "../model/validators";

const ONE_MARK = { correct: 1, wrong: 0, partial: false };

/** Sets homework from approved bank questions, each with an optional hint ladder (F-33). */
export const create = mutation({
  args: {
    batchIds: v.array(v.id("batches")),
    title: v.string(),
    dueAt: v.number(),
    items: v.array(v.object({ questionId: v.id("questions"), hints: v.array(v.string()) })),
  },
  handler: async (ctx, args) => {
    if (args.batchIds.length === 0) throw new ConvexError("Pick at least one batch");
    if (args.items.length === 0 || args.items.length > 50) throw new ConvexError("1 to 50 questions");
    let instituteId;
    let userId = "";
    for (const id of new Set(args.batchIds)) {
      const access = await requireBatch(ctx, id, "teach");
      if (instituteId && access.batch.instituteId !== instituteId) throw new ConvexError("Not found");
      instituteId = access.batch.instituteId;
      userId = access.userId;
    }
    const homeworkId = await ctx.db.insert("homework", {
      instituteId: instituteId!,
      title: text(args.title, "Title", 200),
      dueAt: args.dueAt,
      batchIds: [...new Set(args.batchIds)],
      createdBy: userId,
    });
    for (const [position, item] of args.items.entries()) {
      const q = await getInInstitute(ctx, "questions", item.questionId, instituteId!);
      if (q.status !== "approved") throw new ConvexError("Approve every question first");
      const hints = item.hints.map((h) => h.trim()).filter(Boolean);
      if (hints.length > 5) throw new ConvexError("At most 5 hints per question");
      await ctx.db.insert("homeworkItems", {
        instituteId: instituteId!,
        homeworkId,
        position,
        question: { type: q.type, stemMd: q.stemMd, options: q.options, answer: q.answer, solutionMd: q.solutionMd, topicId: q.topicId },
        hints: hints.map((h) => text(h, "Hint", 2000)),
      });
    }
    return homeworkId;
  },
});

/** The student's access to an item: enrolled in one of the homework's batches. */
const studentItem = async (ctx: MutationCtx, instituteId: Id<"institutes">, homeworkItemId: Id<"homeworkItems">) => {
  const item = await getInInstitute(ctx, "homeworkItems", homeworkItemId, instituteId);
  const hw = (await ctx.db.get("homework", item.homeworkId))!;
  for (const batchId of hw.batchIds) {
    try {
      const access = await requireBatch(ctx, batchId, "read");
      if (access.roles.includes("student")) return { item, hw, userId: access.userId };
    } catch {
      // not this batch
    }
  }
  throw new ConvexError("Not found");
};

/** Saves an answer (typed, numeric or options). Objective answers are checked at once. */
export const submit = mutation({
  args: { instituteId: v.id("institutes"), homeworkItemId: v.id("homeworkItems"), response, imageId: v.optional(v.id("_storage")) },
  handler: async (ctx, { instituteId, homeworkItemId, response, imageId }) => {
    const { item, hw, userId } = await studentItem(ctx, instituteId, homeworkItemId);
    const result = grade(item.question.type, item.question.answer, response, ONE_MARK);
    const existing = await ctx.db
      .query("homeworkSubmissions")
      .withIndex("by_item", (q) => q.eq("homeworkItemId", homeworkItemId).eq("studentUserId", userId))
      .unique();
    const now = Date.now();
    const fields = {
      response: { optionIds: response.optionIds?.slice(0, 8), value: response.value, text: response.text?.slice(0, 5000) },
      imageId: (await checkPhoto(ctx, imageId)) ?? existing?.imageId,
      submittedAt: now,
      isLate: now > hw.dueAt,
      autoCorrect: result ? result.correct === true : undefined,
    };
    if (existing) await ctx.db.patch("homeworkSubmissions", existing._id, fields);
    else {
      await ctx.db.insert("homeworkSubmissions", { instituteId, homeworkId: hw._id, homeworkItemId, studentUserId: userId, hintsUsed: 0, ...fields });
    }
  },
});

/** Unlocks the next hint. Only after an attempt is saved, and only in order (F-33). */
export const nextHint = mutation({
  args: { instituteId: v.id("institutes"), homeworkItemId: v.id("homeworkItems") },
  handler: async (ctx, { instituteId, homeworkItemId }) => {
    const { item, userId } = await studentItem(ctx, instituteId, homeworkItemId);
    const sub = await ctx.db
      .query("homeworkSubmissions")
      .withIndex("by_item", (q) => q.eq("homeworkItemId", homeworkItemId).eq("studentUserId", userId))
      .unique();
    if (!sub) throw new ConvexError("Try the question first, then ask for a hint");
    if (sub.hintsUsed >= item.hints.length) throw new ConvexError("No more hints");
    await ctx.db.patch("homeworkSubmissions", sub._id, { hintsUsed: sub.hintsUsed + 1 });
  },
});

/** An educator marks one answer in the column view (F-34). Each decision is kept as a label. */
export const mark = mutation({
  args: { instituteId: v.id("institutes"), submissionId: v.id("homeworkSubmissions"), mark: v.number(), comment: v.optional(v.string()) },
  handler: async (ctx, { instituteId, submissionId, mark, comment }) => {
    const sub = await getInInstitute(ctx, "homeworkSubmissions", submissionId, instituteId);
    const hw = (await ctx.db.get("homework", sub.homeworkId))!;
    let userId = "";
    for (const batchId of hw.batchIds) {
      try {
        userId = (await requireBatch(ctx, batchId, "assist")).userId;
        break;
      } catch {
        // try the next batch
      }
    }
    if (!userId) throw new ConvexError("Not found");
    if (!(mark >= 0 && mark <= 1)) throw new ConvexError("Mark is 0 to 1");
    await ctx.db.patch("homeworkSubmissions", submissionId, {
      educatorMark: mark,
      educatorComment: comment?.trim() ? text(comment, "Comment", 1000) : undefined,
      checkedBy: userId,
    });
  },
});
