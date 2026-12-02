// Consent state (F-06). The latest row for a subject and purpose is the decision in force.
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { NOTICES, PURPOSES } from "./compliance/notices";
import type { ConsentPurpose } from "./validators";

type Ctx = QueryCtx | MutationCtx;

export const decisionsArg = v.object({
  service: v.boolean(),
  communications: v.boolean(),
  ai_improvement: v.boolean(),
});

export const currentConsent = async (
  ctx: Ctx,
  instituteId: Id<"institutes">,
  subjectUserId: string,
  purpose: ConsentPurpose,
) =>
  ctx.db
    .query("consents")
    .withIndex("by_subject", (q) =>
      q.eq("instituteId", instituteId).eq("subjectUserId", subjectUserId).eq("purpose", purpose),
    )
    .order("desc")
    .first();

export const hasService = async (ctx: Ctx, instituteId: Id<"institutes">, subjectUserId: string) => {
  const c = await currentConsent(ctx, instituteId, subjectUserId, "service");
  return !!c && c.granted && !c.withdrawnAt;
};

/** Records one decision per purpose, then opens or closes the student's batches to match. */
export const recordDecisions = async (
  ctx: MutationCtx,
  args: {
    instituteId: Id<"institutes">;
    subjectUserId: string;
    grantedByUserId: string;
    method: "self" | "parent_online" | "parent_offline_form";
    decisions: Record<ConsentPurpose, boolean>;
  },
) => {
  for (const purpose of PURPOSES) {
    await ctx.db.insert("consents", {
      instituteId: args.instituteId,
      subjectUserId: args.subjectUserId,
      grantedByUserId: args.grantedByUserId,
      purpose,
      noticeVersion: NOTICES[purpose].version,
      method: args.method,
      granted: args.decisions[purpose],
    });
  }
  await syncEnrollments(ctx, args.instituteId, args.subjectUserId);
};

/** Active while `service` consent is in force, waiting otherwise. Students who left stay left. */
export const syncEnrollments = async (
  ctx: MutationCtx,
  instituteId: Id<"institutes">,
  studentUserId: string,
) => {
  const status = (await hasService(ctx, instituteId, studentUserId)) ? "active" : "pending_consent";
  const rows = await ctx.db
    .query("enrollments")
    .withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", studentUserId))
    .take(100);
  for (const e of rows) {
    if (e.status !== "left" && e.status !== status) await ctx.db.patch("enrollments", e._id, { status });
  }
};
