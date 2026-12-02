import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { components } from "../_generated/api";
import { requireUser, text } from "../model/access";
import { ageOn, isIsoDate, isoDay } from "../model/compliance";
import { locale } from "../model/validators";

/**
 * Completes or updates the profile (F-01). The date of birth is set once: after that only an
 * institute admin can correct it (a data correction request, F-13).
 */
export const save = mutation({
  args: { name: v.string(), dateOfBirth: v.string(), preferredLocale: locale },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const name = text(args.name, "Name", 100, 2);
    if (!isIsoDate(args.dateOfBirth)) throw new ConvexError("Date of birth must be a real date");
    const age = ageOn(args.dateOfBirth, isoDay(Date.now()));
    if (age < 5 || age > 120) throw new ConvexError("Check the date of birth");

    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    if (existing && existing.dateOfBirth !== args.dateOfBirth) {
      throw new ConvexError("Your date of birth can't be changed here. Ask your institute.");
    }
    if (existing) {
      await ctx.db.patch("profiles", existing._id, { preferredLocale: args.preferredLocale });
    } else {
      await ctx.db.insert("profiles", {
        userId: user._id,
        dateOfBirth: args.dateOfBirth,
        preferredLocale: args.preferredLocale,
      });
    }

    if (name !== user.name) {
      await ctx.runMutation(components.betterAuth.adapter.updateOne, {
        input: {
          model: "user",
          where: [{ field: "_id", value: user._id }],
          update: { name, updatedAt: Date.now() },
        },
      });
    }
  },
});
