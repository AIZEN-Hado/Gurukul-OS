import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { namesOf } from "../model/people";

/** Active members with their roles (owner and admin). */
export const list = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "members.manage");
    const rows = [];
    for (const role of ["owner", "admin", "educator", "assistant", "student", "parent"] as const) {
      const byRole = await ctx.db
        .query("memberships")
        .withIndex("by_institute_role", (q) => q.eq("instituteId", instituteId).eq("role", role))
        .take(500);
      rows.push(...byRole.filter((m) => m.status === "active"));
    }
    const names = await namesOf(ctx, rows.map((m) => m.userId));
    return rows.map((m) => ({ _id: m._id, userId: m.userId, role: m.role, name: names.get(m.userId)! }));
  },
});

/** Educators and assistants, for assigning them to batches. */
export const staff = query({
  args: { instituteId: v.id("institutes") },
  handler: async (ctx, { instituteId }) => {
    await requireMember(ctx, instituteId, "batches.manage");
    const rows = [];
    for (const role of ["educator", "assistant"] as const) {
      const byRole = await ctx.db
        .query("memberships")
        .withIndex("by_institute_role", (q) => q.eq("instituteId", instituteId).eq("role", role))
        .take(200);
      rows.push(...byRole.filter((m) => m.status === "active"));
    }
    const names = await namesOf(ctx, rows.map((m) => m.userId));
    return rows.map((m) => ({ userId: m.userId, role: m.role, name: names.get(m.userId)! }));
  },
});
