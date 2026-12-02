import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { getInInstitute, text } from "../model/access";
import { requireBatch } from "../model/batches";
import { DAILY_LIMIT, doubtsOfGroup, OPEN_STATUSES, resolveTarget } from "../model/doubts";
import { checkPhoto } from "../model/photos";
import { DAY_MS } from "../model/tokens";
import { doubtTargetType } from "../model/validators";

/** A student posts a doubt about a specific target, with what they tried (F-30). */
export const post = mutation({
  args: {
    batchId: v.id("batches"),
    targetType: doubtTargetType,
    targetId: v.string(),
    bodyMd: v.string(),
    whatTriedMd: v.string(),
    imageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const { batch, userId, roles } = await requireBatch(ctx, args.batchId, "read");
    if (!roles.includes("student")) throw new ConvexError("Only students post doubts");
    const targetLabel = await resolveTarget(ctx, batch, args.targetType, args.targetId);
    const today = await ctx.db
      .query("doubts")
      .withIndex("by_student", (q) =>
        q.eq("instituteId", batch.instituteId).eq("studentUserId", userId).gt("_creationTime", Date.now() - DAY_MS),
      )
      .take(DAILY_LIMIT);
    if (today.length >= DAILY_LIMIT) throw new ConvexError("You've posted the most doubts allowed today");
    return ctx.db.insert("doubts", {
      instituteId: batch.instituteId,
      batchId: batch._id,
      studentUserId: userId,
      targetType: args.targetType,
      targetId: args.targetId,
      targetLabel,
      bodyMd: text(args.bodyMd, "Doubt", 3000, 5),
      whatTriedMd: text(args.whatTriedMd, "What you tried", 3000, 5),
      imageId: await checkPhoto(ctx, args.imageId),
      status: "open",
      supporterCount: 1,
      stillConfused: false,
    });
  },
});

/** "Me too": joins someone else's open doubt instead of posting the same one again. */
export const meToo = mutation({
  args: { instituteId: v.id("institutes"), doubtId: v.id("doubts") },
  handler: async (ctx, { instituteId, doubtId }) => {
    const doubt = await getInInstitute(ctx, "doubts", doubtId, instituteId);
    const { userId, roles } = await requireBatch(ctx, doubt.batchId, "read");
    if (!roles.includes("student") || doubt.studentUserId === userId) return;
    const already = await ctx.db
      .query("doubtSupporters")
      .withIndex("by_doubt", (q) => q.eq("doubtId", doubtId).eq("studentUserId", userId))
      .unique();
    if (already) return;
    await ctx.db.insert("doubtSupporters", { instituteId, doubtId, studentUserId: userId });
    await ctx.db.patch("doubts", doubtId, { supporterCount: doubt.supporterCount + 1 });
  },
});

/**
 * One action on a whole group of open doubts about the same target (F-31): reply to all of them,
 * cover it in the next class, ask to meet in person, or resolve. A reply goes into the answer bank.
 */
export const groupAction = mutation({
  args: {
    batchId: v.id("batches"),
    targetType: doubtTargetType,
    targetId: v.string(),
    action: v.union(v.literal("reply"), v.literal("cover_in_class"), v.literal("meet_in_person"), v.literal("resolve")),
    bodyMd: v.optional(v.string()),
    reuseAnswerId: v.optional(v.id("answerBank")),
  },
  handler: async (ctx, args) => {
    const { batch, userId } = await requireBatch(ctx, args.batchId, "assist");
    const group = (await doubtsOfGroup(ctx, batch._id, args.targetType, args.targetId)).filter((d) =>
      (OPEN_STATUSES as readonly string[]).includes(d.status),
    );
    if (group.length === 0) throw new ConvexError("Nothing open here");

    if (args.action === "reply") {
      const body = text(args.bodyMd ?? "", "Reply", 5000);
      let answerBankId: Id<"answerBank">;
      if (args.reuseAnswerId) {
        const reused = await getInInstitute(ctx, "answerBank", args.reuseAnswerId, batch.instituteId);
        await ctx.db.patch("answerBank", reused._id, { timesReused: reused.timesReused + 1 });
        answerBankId = reused._id;
      } else {
        answerBankId = await ctx.db.insert("answerBank", {
          instituteId: batch.instituteId,
          targetType: args.targetType,
          targetId: args.targetId,
          targetLabel: group[0].targetLabel,
          bodyMd: body,
          authorUserId: userId,
          timesReused: 0,
        });
      }
      for (const d of group) {
        await ctx.db.insert("doubtReplies", { instituteId: batch.instituteId, doubtId: d._id, authorUserId: userId, bodyMd: body, answerBankId });
        await ctx.db.patch("doubts", d._id, { status: "answered", stillConfused: false });
      }
      return;
    }
    if (args.action === "cover_in_class") {
      await ctx.db.insert("classPlanItems", {
        instituteId: batch.instituteId,
        batchId: batch._id,
        note: `${group[0].targetLabel}: ${group.reduce((n, d) => n + d.supporterCount, 0)} students stuck`,
        doubtTargetType: args.targetType,
        doubtTargetId: args.targetId,
        done: false,
      });
    }
    const status = args.action === "cover_in_class" ? "in_class" : args.action === "meet_in_person" ? "meet_in_person" : "resolved";
    for (const d of group) await ctx.db.patch("doubts", d._id, { status });
  },
});

/** The asker says "Got it" (resolved) or "Still confused" (back to the inbox, flagged). */
export const feedback = mutation({
  args: { instituteId: v.id("institutes"), doubtId: v.id("doubts"), gotIt: v.boolean() },
  handler: async (ctx, { instituteId, doubtId, gotIt }) => {
    const doubt = await getInInstitute(ctx, "doubts", doubtId, instituteId);
    const { userId } = await requireBatch(ctx, doubt.batchId, "read");
    if (doubt.studentUserId !== userId) throw new ConvexError("Not found");
    await ctx.db.patch("doubts", doubtId, gotIt ? { status: "resolved" } : { status: "reopened", stillConfused: true });
  },
});

export const markPlanItemDone = mutation({
  args: { instituteId: v.id("institutes"), itemId: v.id("classPlanItems") },
  handler: async (ctx, { instituteId, itemId }) => {
    const item = await getInInstitute(ctx, "classPlanItems", itemId, instituteId);
    await requireBatch(ctx, item.batchId, "assist");
    await ctx.db.patch("classPlanItems", itemId, { done: true });
  },
});
