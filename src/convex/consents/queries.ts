import { v } from "convex/values";
import { query } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { authComponent } from "../auth";
import { requireMember } from "../model/access";
import { NOTICES, PURPOSES } from "../model/compliance/notices";
import { currentConsent } from "../model/consent";
import { namesOf } from "../model/people";

/**
 * The decisions in force about me (as an adult) and about my children, per institute and
 * purpose, so they can be withdrawn as easily as they were given.
 */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return [];
    const subjects: { instituteId: Id<"institutes">; userId: string; self: boolean }[] = [];
    const rows = await ctx.db
      .query("consents")
      .withIndex("by_user", (q) => q.eq("subjectUserId", user._id))
      .take(300);
    for (const id of new Set(rows.map((r) => r.instituteId))) subjects.push({ instituteId: id, userId: user._id, self: true });
    const children = await ctx.db
      .query("guardianships")
      .withIndex("by_parent", (q) => q.eq("parentUserId", user._id))
      .take(50);
    for (const g of children) subjects.push({ instituteId: g.instituteId, userId: g.studentUserId, self: false });

    const names = await namesOf(ctx, subjects.map((s) => s.userId));
    const out = [];
    for (const s of subjects) {
      const institute = await ctx.db.get("institutes", s.instituteId);
      if (!institute) continue;
      const decisions = [];
      for (const purpose of PURPOSES) {
        const c = await currentConsent(ctx, s.instituteId, s.userId, purpose);
        decisions.push({
          purpose,
          title: NOTICES[purpose].title,
          required: NOTICES[purpose].required,
          inForce: !!c && c.granted && !c.withdrawnAt,
          decidedBy: c ? (c.grantedByUserId === user._id ? "you" : "someone else") : null,
        });
      }
      out.push({
        instituteId: s.instituteId,
        instituteName: institute.name,
        subjectUserId: s.userId,
        subjectName: s.self ? "You" : names.get(s.userId)!,
        decisions,
      });
    }
    return out;
  },
});

/** Every consent decision in the institute, newest first (owner and admin). */
export const forInstitute = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "consents.view");
    const rows = await ctx.db
      .query("consents")
      .withIndex("by_institute", (q) => q.eq("instituteId", instituteId))
      .order("desc")
      .take(300);
    const names = await namesOf(ctx, rows.flatMap((r) => [r.subjectUserId, r.grantedByUserId]));
    return rows.map((r) => ({
      _id: r._id,
      at: r._creationTime,
      subject: names.get(r.subjectUserId)!,
      decidedBy: names.get(r.grantedByUserId)!,
      purpose: r.purpose,
      granted: r.granted,
      withdrawnAt: r.withdrawnAt,
      method: r.method,
      noticeVersion: r.noticeVersion,
    }));
  },
});
