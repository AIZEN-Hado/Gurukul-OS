import { v } from "convex/values";
import { query } from "../_generated/server";
import { requireMember } from "../model/access";
import { questionStatus } from "../model/validators";

export const list = query({
  args: { instituteId: v.id("institutes"), status: questionStatus },
  handler: async (ctx, { instituteId, status }) => {
    await requireMember(ctx, instituteId, "questions.manage");
    return ctx.db
      .query("questions")
      .withIndex("by_institute_status", (q) => q.eq("instituteId", instituteId).eq("status", status))
      .order("desc")
      .take(200);
  },
});
