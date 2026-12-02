import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireUser } from "../model/access";
import { NOTICES } from "../model/compliance/notices";

/** What a join code leads to, shown before joining, with the notices to accept. */
export const preview = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    await requireUser(ctx);
    const batch = await ctx.db
      .query("batches")
      .withIndex("by_inviteCode", (q) => q.eq("inviteCode", code.trim().toUpperCase()))
      .unique();
    if (!batch || batch.archived) return null;
    const institute = await ctx.db.get("institutes", batch.instituteId);
    if (!institute) return null;
    return {
      batchName: batch.name,
      instituteName: institute.name,
      instituteCountry: institute.country,
      notices: Object.values(NOTICES),
    };
  },
});
