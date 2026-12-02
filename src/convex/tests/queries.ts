import { v } from "convex/values";
import { query } from "../_generated/server";
import { allows, getInInstitute, requireMember } from "../model/access";
import { enrollmentsOf } from "../model/batches";

/** Staff see every test; students see published tests of the batches they are active in. */
export const list = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    if (allows(roles, "questions.manage")) {
      const rows = [];
      for (const status of ["draft", "published", "closed"] as const) {
        rows.push(...(await ctx.db.query("tests").withIndex("by_institute", (q) => q.eq("instituteId", instituteId).eq("status", status)).order("desc").take(100)));
      }
      return rows.map((t) => ({ ...t, attempt: null as null | { submitted: boolean } }));
    }
    if (!roles.includes("student")) return [];
    const mine = new Set((await enrollmentsOf(ctx, instituteId, userId)).filter((e) => e.status === "active").map((e) => e.batchId));
    const out = [];
    for (const status of ["published", "closed"] as const) {
      const rows = await ctx.db.query("tests").withIndex("by_institute", (q) => q.eq("instituteId", instituteId).eq("status", status)).order("desc").take(100);
      for (const t of rows) {
        if (!t.batchIds.some((b) => mine.has(b))) continue;
        const attempt = await ctx.db.query("attempts").withIndex("by_test", (q) => q.eq("testId", t._id).eq("studentUserId", userId)).first();
        out.push({ ...t, attempt: attempt ? { submitted: attempt.submittedAt !== undefined } : null });
      }
    }
    return out;
  },
});

/** The builder's view: the test and its questions, with the key (staff only). */
export const builder = query({
  args: { instituteId: v.id("institutes"), testId: v.id("tests") },
  handler: async (ctx, { instituteId, testId }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    const test = await getInInstitute(ctx, "tests", testId, instituteId);
    const tqs = await ctx.db.query("testQuestions").withIndex("by_test", (q) => q.eq("testId", testId)).take(300);
    const questions = [];
    for (const tq of tqs) {
      const q = await ctx.db.get("questions", tq.questionId);
      questions.push({ ...tq, stemMd: tq.snapshot?.stemMd ?? q?.stemMd ?? "", type: tq.snapshot?.type ?? q?.type });
    }
    return { test, questions };
  },
});
