import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { isStaff, requireMember, text } from "../model/access";
import { audit } from "../model/audit";
import { DAY_MS, hashToken, newToken } from "../model/tokens";

const LINK_DAYS = 14;

/** Staff make a report link for a student's parent, with an optional note. Returns the token once. */
export const createLink = mutation({
  args: { instituteId: v.id("institutes"), studentUserId: v.string(), note: v.optional(v.string()) },
  handler: async (ctx, { instituteId, studentUserId, note }) => {
    const { userId, roles } = await requireMember(ctx, instituteId, "institute.read");
    if (!isStaff(roles)) throw new ConvexError("Not allowed");
    const enrolled = await ctx.db.query("enrollments").withIndex("by_institute_student", (q) => q.eq("instituteId", instituteId).eq("studentUserId", studentUserId)).first();
    if (!enrolled) throw new ConvexError("Not found");
    const token = newToken();
    const linkId = await ctx.db.insert("reportLinks", {
      instituteId,
      studentUserId,
      tokenHash: await hashToken(token),
      expiresAt: Date.now() + LINK_DAYS * DAY_MS,
      note: note?.trim() ? text(note, "Note", 2000) : undefined,
      createdBy: userId,
    });
    await audit(ctx, { instituteId, actorUserId: userId, action: "report.link", entityType: "reportLink", entityId: linkId });
    return token;
  },
});
