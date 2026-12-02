import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireBatch } from "../model/batches";
import { groupDoubts, OPEN_STATUSES, priority } from "../model/doubts";
import { namesOf } from "../model/people";
import { atRiskReasons, isQuietStruggler, median, type StudentFacts } from "../model/signals";

/**
 * The next-class brief for a batch (F-32): what to re-teach and who needs attention, each with
 * the reason. Built from queries, no model (ADR-0010).
 */
export const nextClass = query({
  args: { batchId: v.id("batches"), now: v.number() },
  handler: async (ctx, { batchId, now }) => {
    const { batch } = await requireBatch(ctx, batchId, "assist");
    const instituteId = batch.instituteId;

    // 1. Doubts: the top groups and anything marked "cover in next class"
    const open = [];
    for (const status of OPEN_STATUSES) {
      open.push(...(await ctx.db.query("doubts").withIndex("by_batch_status", (q) => q.eq("batchId", batchId).eq("status", status)).take(300)));
    }
    const topDoubts = groupDoubts(open)
      .map((g) => ({ label: g.targetLabel, ...priority(g, now) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    const toCover = await ctx.db.query("classPlanItems").withIndex("by_batch", (q) => q.eq("batchId", batchId).eq("done", false)).take(20);

    // 2. Homework questions the batch found hardest (past due, by share answered correctly)
    const pastHomework = (
      await ctx.db.query("homework").withIndex("by_institute", (q) => q.eq("instituteId", instituteId).lt("dueAt", now)).order("desc").take(30)
    ).filter((h) => h.batchIds.includes(batchId)).slice(0, 5);
    const hardest = [];
    const students = await ctx.db.query("enrollments").withIndex("by_batch", (q) => q.eq("batchId", batchId).eq("status", "active")).take(500);
    const studentIds = new Set(students.map((s) => s.studentUserId));
    const missed = new Map<string, number>();
    for (const hw of pastHomework) {
      const items = await ctx.db.query("homeworkItems").withIndex("by_homework", (q) => q.eq("homeworkId", hw._id)).take(50);
      for (const item of items) {
        const subs = (await ctx.db.query("homeworkSubmissions").withIndex("by_item", (q) => q.eq("homeworkItemId", item._id)).take(500)).filter((s) => studentIds.has(s.studentUserId));
        const answered = new Set(subs.map((s) => s.studentUserId));
        for (const id of studentIds) if (!answered.has(id)) missed.set(id, (missed.get(id) ?? 0) + 1);
        const graded = subs.filter((s) => s.autoCorrect !== undefined || s.educatorMark !== undefined);
        if (graded.length >= 3) {
          const right = graded.filter((s) => s.autoCorrect === true || (s.educatorMark ?? 0) >= 0.5).length;
          hardest.push({ label: `${hw.title} Q${item.position + 1}`, percent: Math.round((right / graded.length) * 100), of: graded.length });
        }
      }
    }
    hardest.sort((a, b) => a.percent - b.percent);

    // 3. Students: attendance, missed homework, last test against the median, doubts
    const lastTest = (await ctx.db.query("tests").withIndex("by_institute", (q) => q.eq("instituteId", instituteId).eq("status", "closed")).order("desc").take(20)).find((t) =>
      t.batchIds.includes(batchId),
    );
    const scores = new Map<string, number>();
    if (lastTest) {
      for (const a of await ctx.db.query("attempts").withIndex("by_test", (q) => q.eq("testId", lastTest._id)).take(500)) {
        if (a.submittedAt !== undefined && studentIds.has(a.studentUserId)) scores.set(a.studentUserId, a.score ?? 0);
      }
    }
    const scoreMedian = median([...scores.values()]);
    const names = await namesOf(ctx, [...studentIds]);
    const facts: StudentFacts[] = [];
    for (const id of studentIds) {
      const marks = (await ctx.db.query("attendance").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", id)).take(2000)).filter(
        (m) => m.batchId === batchId && m.status !== "excused",
      );
      const present = marks.filter((m) => m.status === "present" || m.status === "late").length;
      const myDoubts = await ctx.db.query("doubts").withIndex("by_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", id)).take(100);
      facts.push({
        userId: id,
        name: names.get(id)!,
        attendancePercent: marks.length ? Math.round((present / marks.length) * 100) : null,
        missedHomework: missed.get(id) ?? 0,
        lastScore: scores.get(id) ?? null,
        openDoubts: myDoubts.filter((d) => (OPEN_STATUSES as readonly string[]).includes(d.status)).length,
        everAskedDoubt: myDoubts.length > 0,
      });
    }

    return {
      batchName: batch.name,
      topDoubts,
      toCover: toCover.map((c) => ({ _id: c._id, note: c.note })),
      hardestHomework: hardest.slice(0, 5),
      lastTest: lastTest ? { title: lastTest.title, median: scoreMedian } : null,
      atRisk: facts.map((f) => ({ name: f.name, reasons: atRiskReasons(f, scoreMedian) })).filter((s) => s.reasons.length),
      quietStrugglers: facts.filter((f) => isQuietStruggler(f, scoreMedian)).map((f) => f.name),
    };
  },
});
