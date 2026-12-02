// Shared test harness: a convex-test instance with the Better Auth component, and signed-in
// callers backed by real Better Auth user and session rows, so the access guard runs exactly as in
// production. `world()` builds institutes A and B with a member of every role in A.
import { convexTest } from "convex-test";
import schema from "./schema";
import authSchema from "./betterAuth/schema";
import { components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MemberRole } from "./model/validators";
import { authModules, modules } from "./modules.testutils";

export const ADULT_DOB = "1990-01-01";
export const MINOR_DOB = "2010-06-15";

export const setup = () => {
  const t = convexTest(schema, modules);
  t.registerComponent("betterAuth", authSchema, authModules);

  const signIn = async (name: string, dateOfBirth: string | null = ADULT_DOB) => {
    const now = Date.now();
    const { userId, sessionId } = await t.run(async (ctx) => {
      const user = (await ctx.runMutation(components.betterAuth.adapter.create, {
        input: {
          model: "user",
          data: {
            name,
            email: `${name}@example.test`,
            emailVerified: true,
            createdAt: now,
            updatedAt: now,
          },
        },
      })) as { _id: string };
      const session = (await ctx.runMutation(components.betterAuth.adapter.create, {
        input: {
          model: "session",
          data: {
            userId: user._id,
            token: `token-${name}`,
            expiresAt: now + 3_600_000,
            createdAt: now,
            updatedAt: now,
          },
        },
      })) as { _id: string };
      if (dateOfBirth) {
        await ctx.db.insert("profiles", {
          userId: user._id,
          dateOfBirth,
          preferredLocale: "en",
        });
      }
      return { userId: user._id, sessionId: session._id };
    });
    return Object.assign(t.withIdentity({ subject: userId, sessionId }), { userId });
  };

  const institute = (name: string, country = "IN") =>
    t.run((ctx) =>
      ctx.db.insert("institutes", {
        name,
        country,
        timezone: "Asia/Kolkata",
        currency: "INR",
        defaultLocale: "en",
        examFocus: "jee",
      }),
    );

  const addMember = (instituteId: Id<"institutes">, userId: string, role: MemberRole) =>
    t.run((ctx) =>
      ctx.db.insert("memberships", { instituteId, userId, role, status: "active" }),
    );

  return { t, signedOut: t, signIn, institute, addMember };
};

/** Institute A with one member per role, institute B with its own owner. */
export const world = async () => {
  const h = setup();
  const a = await h.institute("Apex Classes");
  const b = await h.institute("Other Classes");
  const roles: MemberRole[] = ["owner", "admin", "educator", "assistant", "student", "parent"];
  const inA = {} as Record<MemberRole, Awaited<ReturnType<typeof h.signIn>>>;
  for (const role of roles) {
    inA[role] = await h.signIn(`${role}A`);
    await h.addMember(a, inA[role].userId, role);
  }
  const ownerB = await h.signIn("ownerB");
  await h.addMember(b, ownerB.userId, "owner");
  const outsider = await h.signIn("outsider");
  return { ...h, a, b, inA, ownerB, outsider };
};
