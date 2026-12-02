// Doubt rules (F-30, F-31, docs/architecture/ai-system.md). Plain rules, no model.
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { DoubtTargetType } from "./validators";

type Ctx = QueryCtx | MutationCtx;

/** Doubts a student may post per day (docs/architecture/security.md). */
export const DAILY_LIMIT = 20;

/** Statuses an educator still has to act on. */
export const OPEN_STATUSES = ["open", "reopened"] as const;

/**
 * Checks the picked target belongs to the batch's institute and returns a short label for the
 * inbox. A doubt is always about something specific (F-30).
 */
export const resolveTarget = async (
  ctx: Ctx,
  batch: Doc<"batches">,
  targetType: DoubtTargetType,
  targetId: string,
): Promise<string> => {
  const notFound = () => {
    throw new ConvexError("Pick what the doubt is about");
  };
  if (targetType === "session") {
    const id = ctx.db.normalizeId("sessions", targetId);
    const s = id && (await ctx.db.get("sessions", id));
    if (!s || s.batchId !== batch._id) return notFound();
    return `Class: ${s.subject}`;
  }
  if (targetType === "homework_item") {
    const id = ctx.db.normalizeId("homeworkItems", targetId);
    const item = id && (await ctx.db.get("homeworkItems", id));
    const hw = item && (await ctx.db.get("homework", item.homeworkId));
    if (!item || !hw || !hw.batchIds.includes(batch._id)) return notFound();
    return `${hw.title} Q${item.position + 1}`;
  }
  if (targetType === "test_question") {
    const id = ctx.db.normalizeId("testQuestions", targetId);
    const tq = id && (await ctx.db.get("testQuestions", id));
    const test = tq && (await ctx.db.get("tests", tq.testId));
    if (!tq || !test || !test.batchIds.includes(batch._id)) return notFound();
    return `${test.title} Q${tq.position + 1}`;
  }
  const id = ctx.db.normalizeId("topics", targetId);
  const topic = id && (await ctx.db.get("topics", id));
  if (!topic || (topic.instituteId && topic.instituteId !== batch.instituteId)) return notFound();
  return `Topic: ${topic.name}`;
};

export type Group = {
  targetType: DoubtTargetType;
  targetId: string;
  targetLabel: string;
  doubts: Doc<"doubts">[];
  students: number;
  oldest: number;
  stillConfused: boolean;
};

/** Groups open doubts by what they are about (F-31). */
export const groupDoubts = (doubts: Doc<"doubts">[]): Group[] => {
  const groups = new Map<string, Group>();
  for (const d of doubts) {
    const key = `${d.targetType}:${d.targetId}`;
    const g = groups.get(key) ?? {
      targetType: d.targetType,
      targetId: d.targetId,
      targetLabel: d.targetLabel,
      doubts: [],
      students: 0,
      oldest: d._creationTime,
      stillConfused: false,
    };
    g.doubts.push(d);
    g.students += d.supporterCount;
    g.oldest = Math.min(g.oldest, d._creationTime);
    g.stillConfused ||= d.stillConfused;
    groups.set(key, g);
  }
  return [...groups.values()];
};

export type PriorityWeights = { perStudent: number; perHourWaiting: number; stillConfused: number };
export const DEFAULT_WEIGHTS: PriorityWeights = { perStudent: 3, perHourWaiting: 1, stillConfused: 5 };

/** Higher first. Every part is shown to the educator as a reason. */
export const priority = (g: Group, now: number, w: PriorityWeights = DEFAULT_WEIGHTS) => {
  const hours = Math.max(0, Math.floor((now - g.oldest) / 3_600_000));
  const reasons = [`${g.students} student${g.students === 1 ? "" : "s"} stuck`, `waiting ${hours} h`];
  if (g.stillConfused) reasons.push("someone is still confused after a reply");
  const score = w.perStudent * g.students + w.perHourWaiting * hours + (g.stillConfused ? w.stillConfused : 0);
  return { score, reasons };
};

export const doubtsOfGroup = (ctx: Ctx, batchId: Id<"batches">, targetType: DoubtTargetType, targetId: string) =>
  ctx.db
    .query("doubts")
    .withIndex("by_target", (q) => q.eq("batchId", batchId).eq("targetType", targetType).eq("targetId", targetId))
    .take(200);
