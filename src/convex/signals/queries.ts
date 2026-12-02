import { ConvexError, v } from "convex/values";
import { query } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { isStaff, requireMember } from "../model/access";
import { childrenOf } from "../model/batches";
import { mastery, type Answer } from "../model/mastery";

/**
 * Topic mastery for a student (F-36): from graded test answers and checked homework on tagged
 * questions. The student, their parent, or staff. Weak topics are the revision list.
 */
export const forStudent = query({
  args: { instituteId: v.id("institutes"), studentUserId: v.optional(v.string()) },
  handler: async (ctx, { instituteId, studentUserId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const student = studentUserId ?? userId;
    const allowed = student === userId || isStaff(roles) || (roles.includes("parent") && (await childrenOf(ctx, instituteId, userId)).includes(student));
    if (!allowed) throw new ConvexError("Not found");

    const answers: Answer[] = [];
    const attempts = await ctx.db.query("attempts").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", student)).take(200);
    for (const a of attempts.filter((x) => x.submittedAt !== undefined)) {
      const rows = await ctx.db.query("attemptAnswers").withIndex("by_attempt", (q) => q.eq("attemptId", a._id)).take(300);
      for (const r of rows) {
        if (!r.graded) continue;
        const tq = await ctx.db.get("testQuestions", r.testQuestionId);
        const topicId = tq?.snapshot?.topicId;
        if (topicId) answers.push({ topicId, correct: r.isCorrect === true, at: a.submittedAt! });
      }
    }
    const subs = await ctx.db.query("homeworkSubmissions").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", student)).take(2000);
    for (const s of subs) {
      const correct = s.educatorMark !== undefined ? s.educatorMark >= 0.5 : s.autoCorrect;
      if (correct === undefined) continue;
      const item = await ctx.db.get("homeworkItems", s.homeworkItemId);
      if (item?.question.topicId) answers.push({ topicId: item.question.topicId, correct, at: s.submittedAt });
    }

    const rows = mastery(answers);
    const out = [];
    for (const r of rows) {
      const topic = await ctx.db.get("topics", r.topicId as Id<"topics">);
      out.push({ ...r, name: topic?.name ?? "Unknown topic", subject: topic?.subject ?? "" });
    }
    out.sort((a, b) => a.percent - b.percent);
    return { topics: out, revision: out.filter((t) => t.weak).map((t) => t.name) };
  },
});
