// Who may see or work on a batch. Managers (owner, admin) reach every batch; educators and
// assistants only the batches they're assigned to; students only batches they're actively enrolled
// in (a minor waiting for parent consent is refused); parents only their children's batches.
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { allows, requireMember } from "./access";
import type { MemberRole } from "./validators";

type Ctx = QueryCtx | MutationCtx;

/** read: see it · assist: mark attendance · teach: edit, schedule, content · manage: owner/admin */
export type BatchAccess = "read" | "assist" | "teach" | "manage";

export const childrenOf = async (ctx: Ctx, instituteId: Id<"institutes">, parentUserId: string) =>
  (
    await ctx.db
      .query("guardianships")
      .withIndex("by_institute_parent", (q) => q.eq("instituteId", instituteId).eq("parentUserId", parentUserId))
      .take(20)
  ).map((g) => g.studentUserId);

export const enrollmentsOf = (ctx: Ctx, instituteId: Id<"institutes">, studentUserId: string) =>
  ctx.db
    .query("enrollments")
    .withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", studentUserId))
    .take(100);

const assignedBatchIds = async (ctx: Ctx, instituteId: Id<"institutes">, userId: string) =>
  (
    await ctx.db
      .query("batchStaff")
      .withIndex("by_institute_user", (q) => q.eq("instituteId", instituteId).eq("userId", userId))
      .take(200)
  ).map((s) => s.batchId);

const canAccess = async (
  ctx: Ctx,
  batch: Doc<"batches">,
  userId: string,
  roles: MemberRole[],
  access: BatchAccess,
) => {
  if (allows(roles, "batches.manage")) return true;
  if (access === "manage") return false;

  const staff = roles.filter((r) => r === "educator" || (access !== "teach" && r === "assistant"));
  if (staff.length && (await assignedBatchIds(ctx, batch.instituteId, userId)).includes(batch._id)) {
    return true;
  }
  if (access !== "read") return false;

  if (roles.includes("student")) {
    const mine = (await enrollmentsOf(ctx, batch.instituteId, userId)).find((e) => e.batchId === batch._id);
    if (mine?.status === "active") return true;
    if (mine?.status === "pending_consent") throw new ConvexError("Waiting for parent consent");
  }
  if (roles.includes("parent")) {
    for (const child of await childrenOf(ctx, batch.instituteId, userId)) {
      const e = (await enrollmentsOf(ctx, batch.instituteId, child)).find((x) => x.batchId === batch._id);
      if (e?.status === "active") return true;
    }
  }
  return false;
};

export const requireBatch = async (ctx: Ctx, batchId: Id<"batches">, access: BatchAccess) => {
  const batch = await ctx.db.get("batches", batchId);
  if (!batch) throw new ConvexError("Not found");
  const member = await requireMember(ctx, batch.instituteId, "institute.read");
  if (!(await canAccess(ctx, batch, member.userId, member.roles, access))) {
    throw new ConvexError("Not allowed");
  }
  return { ...member, batch };
};

/** The batches the caller can read in an institute: "all" for managers. */
export const readableBatchIds = async (
  ctx: Ctx,
  instituteId: Id<"institutes">,
  userId: string,
  roles: MemberRole[],
): Promise<Set<Id<"batches">> | "all"> => {
  if (allows(roles, "batches.manage")) return "all";
  const ids = new Set<Id<"batches">>();
  if (roles.includes("educator") || roles.includes("assistant")) {
    for (const id of await assignedBatchIds(ctx, instituteId, userId)) ids.add(id);
  }
  const students = [
    ...(roles.includes("student") ? [userId] : []),
    ...(roles.includes("parent") ? await childrenOf(ctx, instituteId, userId) : []),
  ];
  for (const student of students) {
    for (const e of await enrollmentsOf(ctx, instituteId, student)) {
      if (e.status === "active") ids.add(e.batchId);
    }
  }
  return ids;
};
