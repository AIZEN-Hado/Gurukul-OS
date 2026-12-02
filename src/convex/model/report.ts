// The weekly parent report (F-37), filled from data by a template. No LLM. Other students appear
// only as batch-level numbers (the median), never by name.
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { median } from "./signals";

export const buildReport = async (ctx: QueryCtx, instituteId: Id<"institutes">, studentUserId: string) => {
  const marks = await ctx.db.query("attendance").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", studentUserId)).take(2000);
  const counted = marks.filter((m) => m.status !== "excused");
  const present = counted.filter((m) => m.status === "present" || m.status === "late").length;

  const attempts = (await ctx.db.query("attempts").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", studentUserId)).take(200))
    .filter((a) => a.submittedAt !== undefined)
    .sort((a, b) => b.submittedAt! - a.submittedAt!)
    .slice(0, 5);
  const tests = [];
  for (const a of attempts) {
    const test = await ctx.db.get("tests", a.testId);
    if (!test) continue;
    const all = (await ctx.db.query("attempts").withIndex("by_test", (q) => q.eq("testId", a.testId)).take(500)).filter((x) => x.submittedAt !== undefined);
    tests.push({ title: test.title, score: a.score ?? 0, batchMedian: median(all.map((x) => x.score ?? 0)) });
  }

  const subs = await ctx.db.query("homeworkSubmissions").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", studentUserId)).take(2000);
  const enrolled = (await ctx.db.query("enrollments").withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", studentUserId)).take(50))
    .filter((e) => e.status === "active")
    .map((e) => e.batchId);
  let set = 0;
  const homework = await ctx.db.query("homework").withIndex("by_institute", (q) => q.eq("instituteId", instituteId)).order("desc").take(50);
  for (const hw of homework.filter((h) => h.batchIds.some((b) => enrolled.includes(b)))) {
    set += (await ctx.db.query("homeworkItems").withIndex("by_homework", (q) => q.eq("homeworkId", hw._id)).take(50)).length;
  }
  const done = new Set(subs.map((s) => s.homeworkItemId)).size;

  return {
    attendance: { percent: counted.length ? Math.round((present / counted.length) * 100) : null, classes: counted.length },
    tests,
    homework: { set, done },
  };
};
