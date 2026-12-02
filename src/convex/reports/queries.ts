import { ConvexError, v } from "convex/values";
import { query } from "../_generated/server";
import { isStaff, requireMember } from "../model/access";
import { childrenOf } from "../model/batches";
import { namesOf } from "../model/people";
import { buildReport } from "../model/report";
import { hashToken } from "../model/tokens";


/**
 * Deliberately public: the read-only parent report behind a link (F-37). The token is the only
 * key, so it is random, stored hashed and expires in 14 days. The page passes the time.
 */
export const byToken = query({
  args: { token: v.string(), now: v.number() },
  handler: async (ctx, { token, now }) => {
    const tokenHash = await hashToken(token);
    const link = await ctx.db.query("reportLinks").withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash)).unique();
    if (!link || link.expiresAt < now) return null;
    const institute = await ctx.db.get("institutes", link.instituteId);
    if (!institute) return null;
    const names = await namesOf(ctx, [link.studentUserId]);
    return {
      instituteName: institute.name,
      studentName: names.get(link.studentUserId)!,
      expiresAt: link.expiresAt,
      note: link.note,
      ...(await buildReport(ctx, link.instituteId, link.studentUserId)),
    };
  },
});

/** The same report for a signed-in parent, student or staff member. */
export const forStudent = query({
  args: { instituteId: v.id("institutes"), studentUserId: v.optional(v.string()) },
  handler: async (ctx, { instituteId, studentUserId }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    const student = studentUserId ?? userId;
    const allowed = student === userId || isStaff(roles) || (roles.includes("parent") && (await childrenOf(ctx, instituteId, userId)).includes(student));
    if (!allowed) throw new ConvexError("Not found");
    const names = await namesOf(ctx, [student]);
    return { studentName: names.get(student)!, ...(await buildReport(ctx, instituteId, student)) };
  },
});
