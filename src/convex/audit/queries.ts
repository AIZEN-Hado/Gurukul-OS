import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { namesOf } from "../model/people";

/** The institute's audit log, newest first (owner). */
export const list = query({
  args: { instituteId: v.id("institutes"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { instituteId, paginationOpts }) => {
    await requireMember(ctx, instituteId, "audit.read");
    const page = await ctx.db
      .query("auditLog")
      .withIndex("by_institute", (q) => q.eq("instituteId", instituteId))
      .order("desc")
      .paginate(paginationOpts);
    const names = await namesOf(ctx, page.page.map((r) => r.actorUserId));
    return { ...page, page: page.page.map((r) => ({ ...r, actorName: names.get(r.actorUserId)! })) };
  },
});
