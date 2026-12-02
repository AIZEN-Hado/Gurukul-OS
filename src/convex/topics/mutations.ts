import { ConvexError, v } from "convex/values";
import { internalMutation, mutation } from "../_generated/server";
import { requireMember, text } from "../model/access";
import { JEE_SYLLABUS } from "../model/syllabus";

/** Loads the global JEE syllabus. Running it again adds only what is missing. */
export const seedJee = internalMutation({
  args: {},
  handler: async (ctx) => {
    let added = 0;
    for (const [subject, chapters] of Object.entries(JEE_SYLLABUS)) {
      const existing = await ctx.db
        .query("topics")
        .withIndex("by_exam_subject", (q) => q.eq("instituteId", undefined).eq("exam", "JEE").eq("subject", subject))
        .take(500);
      for (const [sort, name] of chapters.entries()) {
        if (existing.some((t) => t.name === name && !t.parentId)) continue;
        await ctx.db.insert("topics", { exam: "JEE", subject, name, sort });
        added++;
      }
    }
    return added;
  },
});

/** An institute adds its own topic, usually under a seeded chapter (F-07). */
export const create = mutation({
  args: { instituteId: v.id("institutes"), exam: v.string(), subject: v.string(), name: v.string(), parentId: v.optional(v.id("topics")) },
  handler: async (ctx, { instituteId, exam, subject, name, parentId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    if (parentId) {
      const parent = await ctx.db.get("topics", parentId);
      if (!parent || (parent.instituteId && parent.instituteId !== instituteId)) throw new ConvexError("Not found");
    }
    return ctx.db.insert("topics", {
      instituteId,
      exam: text(exam, "Exam", 50),
      subject: text(subject, "Subject", 50),
      parentId,
      name: text(name, "Topic", 200),
      sort: 1000,
    });
  },
});

export const remove = mutation({
  args: { instituteId: v.id("institutes"), topicId: v.id("topics") },
  handler: async (ctx, { instituteId, topicId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    const topic = await ctx.db.get("topics", topicId);
    // Seeded topics have no institute and can't be removed
    if (!topic || topic.instituteId !== instituteId) throw new ConvexError("Not found");
    await ctx.db.delete("topics", topicId);
  },
});
