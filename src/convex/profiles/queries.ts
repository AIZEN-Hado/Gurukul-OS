import { query } from "../_generated/server";
import { authComponent } from "../auth";
import type { Id } from "../_generated/dataModel";
import type { MemberRole } from "../model/validators";

/** The signed-in person: name, GurukulOS profile, and the institutes they belong to. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(200);

    const byInstitute = new Map<Id<"institutes">, MemberRole[]>();
    for (const m of memberships) {
      if (m.status !== "active") continue;
      byInstitute.set(m.instituteId, [...(byInstitute.get(m.instituteId) ?? []), m.role]);
    }
    const institutes = [];
    for (const [instituteId, roles] of byInstitute) {
      const institute = await ctx.db.get("institutes", instituteId);
      if (institute) institutes.push({ _id: institute._id, name: institute.name, roles });
    }

    return {
      name: user.name,
      profile: profile
        ? { dateOfBirth: profile.dateOfBirth, preferredLocale: profile.preferredLocale }
        : null,
      institutes,
    };
  },
});
