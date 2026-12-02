import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { JEE_SYLLABUS } from "../model/syllabus";

/** The seeded syllabus plus the institute's own topics, for one exam and subject. */
export const list = query({
  args: { instituteId: v.id("institutes"), exam: v.string(), subject: v.string() },
  handler: async (ctx, { instituteId, exam, subject }) => {
    await requireMember(ctx, instituteId, "institute.read");
    const global = await ctx.db.query("topics").withIndex("by_exam_subject", (q) => q.eq("instituteId", undefined).eq("exam", exam).eq("subject", subject)).take(500);
    const own = await ctx.db.query("topics").withIndex("by_exam_subject", (q) => q.eq("instituteId", instituteId).eq("exam", exam).eq("subject", subject)).take(500);
    return [...global, ...own].sort((a, b) => a.sort - b.sort).map((t) => ({ _id: t._id, name: t.name, parentId: t.parentId, own: !!t.instituteId }));
  },
});

export const subjects = query({
  args: {},
  handler: async () => Object.keys(JEE_SYLLABUS),
});
