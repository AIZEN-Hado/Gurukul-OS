import { ConvexError, v } from "convex/values";
import { query } from "../_generated/server";
import { getInInstitute, requireMember } from "../model/access";
import { readableBatchIds, requireBatch } from "../model/batches";
import { namesOf } from "../model/people";

/** Homework for the batches the caller can see, newest due first. */
export const list = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const readable = await readableBatchIds(ctx, instituteId, userId, roles);
    const rows = await ctx.db.query("homework").withIndex("by_institute", (q) => q.eq("instituteId", instituteId)).order("desc").take(100);
    return rows.filter((h) => readable === "all" || h.batchIds.some((b) => readable.has(b)));
  },
});

/**
 * A student's view of one homework: questions without the key, their answers, and the hints they
 * have unlocked. The solution shows once the due time has passed and they have answered.
 */
export const forStudent = query({
  args: { instituteId: v.id("institutes"), homeworkId: v.id("homework"), now: v.number() },
  handler: async (ctx, { instituteId, homeworkId, now }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const hw = await getInInstitute(ctx, "homework", homeworkId, instituteId);
    const readable = await readableBatchIds(ctx, instituteId, userId, roles);
    if (!roles.includes("student") || (readable !== "all" && !hw.batchIds.some((b) => readable.has(b)))) throw new ConvexError("Not found");
    const items = await ctx.db.query("homeworkItems").withIndex("by_homework", (q) => q.eq("homeworkId", homeworkId)).take(50);
    const subs = await ctx.db.query("homeworkSubmissions").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId)).take(1000);
    return {
      title: hw.title,
      dueAt: hw.dueAt,
      items: items.map((i) => {
        const sub = subs.find((s) => s.homeworkItemId === i._id);
        return {
          _id: i._id,
          position: i.position,
          type: i.question.type,
          stemMd: i.question.stemMd,
          options: i.question.options,
          hintsAvailable: i.hints.length,
          hints: i.hints.slice(0, sub?.hintsUsed ?? 0),
          submission: sub ? { response: sub.response, isLate: sub.isLate, autoCorrect: sub.autoCorrect, educatorMark: sub.educatorMark, educatorComment: sub.educatorComment } : null,
          solutionMd: sub && now > hw.dueAt ? i.question.solutionMd : undefined,
        };
      }),
    };
  },
});

/** Column view (F-34): one question, every student's answer, for quick marking. */
export const column = query({
  args: { instituteId: v.id("institutes"), homeworkItemId: v.id("homeworkItems") },
  handler: async (ctx, { instituteId, homeworkItemId }) => {
    const item = await getInInstitute(ctx, "homeworkItems", homeworkItemId, instituteId);
    const hw = (await ctx.db.get("homework", item.homeworkId))!;
    let allowed = false;
    for (const b of hw.batchIds) {
      allowed ||= await requireBatch(ctx, b, "assist").then(() => true, () => false);
    }
    if (!allowed) throw new ConvexError("Not found");
    const subs = await ctx.db.query("homeworkSubmissions").withIndex("by_item", (q) => q.eq("homeworkItemId", homeworkItemId)).take(500);
    const names = await namesOf(ctx, subs.map((s) => s.studentUserId));
    const items = await ctx.db.query("homeworkItems").withIndex("by_homework", (q) => q.eq("homeworkId", hw._id)).take(50);
    const urls = new Map<string, string | null>();
    for (const s of subs) if (s.imageId) urls.set(s.imageId, await ctx.storage.getUrl(s.imageId));
    return {
      homeworkTitle: hw.title,
      itemIds: items.map((i) => i._id),
      question: item.question,
      position: item.position,
      submissions: subs
        .map((s) => ({ _id: s._id, name: names.get(s.studentUserId)!, response: s.response, imageUrl: s.imageId ? urls.get(s.imageId) : null, isLate: s.isLate, hintsUsed: s.hintsUsed, autoCorrect: s.autoCorrect, educatorMark: s.educatorMark, educatorComment: s.educatorComment }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  },
});

/** The questions of a homework, for staff picking one to check. */
export const items = query({
  args: { instituteId: v.id("institutes"), homeworkId: v.id("homework") },
  handler: async (ctx, { instituteId, homeworkId }) => {
    const hw = await getInInstitute(ctx, "homework", homeworkId, instituteId);
    let allowed = false;
    for (const b of hw.batchIds) allowed ||= await requireBatch(ctx, b, "assist").then(() => true, () => false);
    if (!allowed) throw new ConvexError("Not found");
    const rows = await ctx.db.query("homeworkItems").withIndex("by_homework", (q) => q.eq("homeworkId", homeworkId)).take(50);
    return { title: hw.title, items: rows.map((i) => ({ _id: i._id, position: i.position, stemMd: i.question.stemMd })) };
  },
});
