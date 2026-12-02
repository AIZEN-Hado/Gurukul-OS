import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { requireBatch } from "../model/batches";
import { groupDoubts, OPEN_STATUSES, priority } from "../model/doubts";
import { namesOf } from "../model/people";
import { doubtTargetType } from "../model/validators";

/** What a student can ask about in a batch: homework questions, recent classes, topics. */
export const targets = query({
  args: { batchId: v.id("batches"), from: v.number() },
  handler: async (ctx, { batchId, from }) => {
    const { batch } = await requireBatch(ctx, batchId, "read");
    const out: { targetType: "homework_item" | "session" | "topic"; targetId: string; label: string }[] = [];
    const homework = await ctx.db.query("homework").withIndex("by_institute", (q) => q.eq("instituteId", batch.instituteId).gt("dueAt", from)).take(50);
    for (const hw of homework.filter((h) => h.batchIds.includes(batchId))) {
      const items = await ctx.db.query("homeworkItems").withIndex("by_homework", (q) => q.eq("homeworkId", hw._id)).take(50);
      for (const i of items) out.push({ targetType: "homework_item", targetId: i._id, label: `${hw.title} Q${i.position + 1}` });
    }
    const sessions = await ctx.db.query("sessions").withIndex("by_batch_start", (q) => q.eq("batchId", batchId).gt("startsAt", from)).take(30);
    for (const s of sessions) out.push({ targetType: "session", targetId: s._id, label: `Class: ${s.subject} (${new Date(s.startsAt).toISOString().slice(0, 10)})` });
    const topics = [
      ...(await ctx.db.query("topics").withIndex("by_exam_subject", (q) => q.eq("instituteId", undefined)).take(300)),
      ...(await ctx.db.query("topics").withIndex("by_exam_subject", (q) => q.eq("instituteId", batch.instituteId)).take(300)),
    ].filter((t) => batch.subjects.includes(t.subject));
    for (const t of topics) out.push({ targetType: "topic", targetId: t._id, label: `Topic: ${t.name}` });
    return out;
  },
});

/** Open doubts on the same target, so a student can say "Me too" instead of posting again. */
export const similar = query({
  args: { batchId: v.id("batches"), targetType: doubtTargetType, targetId: v.string(), text: v.optional(v.string()) },
  handler: async (ctx, { batchId, targetType, targetId, text }) => {
    await requireBatch(ctx, batchId, "read");
    const same = await ctx.db
      .query("doubts")
      .withIndex("by_target", (q) => q.eq("batchId", batchId).eq("targetType", targetType).eq("targetId", targetId))
      .take(50);
    const found = same.filter((d) => (OPEN_STATUSES as readonly string[]).includes(d.status));
    if (text && text.trim().length >= 4) {
      const worded = await ctx.db
        .query("doubts")
        .withSearchIndex("search_body", (q) => q.search("bodyMd", text).eq("batchId", batchId))
        .take(5);
      for (const d of worded) {
        if (!found.some((f) => f._id === d._id) && (OPEN_STATUSES as readonly string[]).includes(d.status)) found.push(d);
      }
    }
    return found.slice(0, 10).map((d) => ({
      _id: d._id,
      targetLabel: d.targetLabel,
      bodyMd: d.bodyMd,
      supporterCount: d.supporterCount,
      why: d.targetType === targetType && d.targetId === targetId ? "same question" : "similar wording",
    }));
  },
});

/** The caller's own doubts and the replies to them. */
export const mine = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId } = await requireMember(ctx, instituteId, "institute.read");
    const doubts = await ctx.db
      .query("doubts")
      .withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", userId))
      .order("desc")
      .take(50);
    return Promise.all(
      doubts.map(async (d) => ({
        ...d,
        replies: await ctx.db.query("doubtReplies").withIndex("by_doubt", (q) => q.eq("doubtId", d._id)).take(20),
      })),
    );
  },
});

/** Open doubts grouped by target and sorted by priority, each with its reasons (F-31). */
export const inbox = query({
  args: { batchId: v.id("batches"), now: v.number() },
  handler: async (ctx, { batchId, now }) => {
    await requireBatch(ctx, batchId, "assist");
    const open = [];
    for (const status of OPEN_STATUSES) {
      open.push(...(await ctx.db.query("doubts").withIndex("by_batch_status", (q) => q.eq("batchId", batchId).eq("status", status)).take(300)));
    }
    const names = await namesOf(ctx, open.map((d) => d.studentUserId));
    const urls = new Map<string, string | null>();
    for (const d of open) if (d.imageId) urls.set(d.imageId, await ctx.storage.getUrl(d.imageId));
    const groups = groupDoubts(open)
      .map((g) => ({ ...g, ...priority(g, now) }))
      .sort((a, b) => b.score - a.score)
      .map((g) => ({
        targetType: g.targetType,
        targetId: g.targetId,
        targetLabel: g.targetLabel,
        students: g.students,
        score: g.score,
        reasons: g.reasons,
        doubts: g.doubts.map((d) => ({ _id: d._id, by: names.get(d.studentUserId)!, bodyMd: d.bodyMd, whatTriedMd: d.whatTriedMd, stillConfused: d.stillConfused, imageUrl: d.imageId ? urls.get(d.imageId) : null })),
      }));
    return groups;
  },
});
