import { describe, expect, it } from "vitest";
import { api } from "../_generated/api";
import { MINOR_DOB, setup, world } from "../harness.testutils";

const NEW_INSTITUTE = {
  name: "Apex Classes",
  country: "IN",
  timezone: "Asia/Kolkata",
  currency: "INR",
  defaultLocale: "en" as const,
  examFocus: "jee" as const,
};

describe("institutes.create", () => {
  it("makes an adult the owner and audits it", async () => {
    const h = setup();
    const owner = await h.signIn("owner");
    const id = await owner.mutation(api.institutes.mutations.create, NEW_INSTITUTE);
    const got = await owner.query(api.institutes.queries.get, { instituteId: id });
    expect(got.myRoles).toEqual(["owner"]);
    const log = await h.t.run((ctx) => ctx.db.query("auditLog").take(5));
    expect(log.map((r) => r.action)).toEqual(["institute.create"]);
  });

  it("refuses a minor, a missing profile and a bad timezone", async () => {
    const h = setup();
    const minor = await h.signIn("minor", MINOR_DOB);
    const noProfile = await h.signIn("new", null);
    const adult = await h.signIn("adult");
    const create = api.institutes.mutations.create;
    await expect(minor.mutation(create, NEW_INSTITUTE)).rejects.toThrow("Only adults");
    await expect(noProfile.mutation(create, NEW_INSTITUTE)).rejects.toThrow("Complete your profile");
    await expect(
      adult.mutation(create, { ...NEW_INSTITUTE, timezone: "Mars/Base" }),
    ).rejects.toThrow("Unknown timezone");
  });
});

describe("access guard", () => {
  it("lets every role read its institute and hides other institutes", async () => {
    const w = await world();
    for (const caller of Object.values(w.inA)) {
      await expect(caller.query(api.institutes.queries.get, { instituteId: w.a })).resolves.toBeTruthy();
    }
    await expect(w.ownerB.query(api.institutes.queries.get, { instituteId: w.a })).rejects.toThrow("Not found");
    await expect(w.outsider.query(api.institutes.queries.get, { instituteId: w.a })).rejects.toThrow("Not found");
    await expect(w.signedOut.query(api.institutes.queries.get, { instituteId: w.a })).rejects.toThrow("Not authenticated");
  });

  it("refuses a role without the capability, and a revoked member", async () => {
    const w = await world();
    const settings = { instituteId: w.a, ...NEW_INSTITUTE, name: "Renamed" };
    delete (settings as { country?: string }).country;
    await expect(w.inA.admin.mutation(api.institutes.mutations.updateSettings, settings)).rejects.toThrow("Not allowed");
    await w.inA.owner.mutation(api.institutes.mutations.updateSettings, settings);

    await w.t.run(async (ctx) => {
      const rows = await ctx.db.query("memberships").withIndex("by_institute_user", (q) => q.eq("instituteId", w.a).eq("userId", w.inA.owner.userId)).take(1);
      await ctx.db.patch("memberships", rows[0]._id, { status: "revoked" });
    });
    await expect(w.inA.owner.mutation(api.institutes.mutations.updateSettings, settings)).rejects.toThrow("Not found");
  });
});

describe("profiles.save", () => {
  it("sets the date of birth once and updates the name", async () => {
    const h = setup();
    const u = await h.signIn("u", null);
    const save = api.profiles.mutations.save;
    await u.mutation(save, { name: "Asha Rao", dateOfBirth: "1995-04-10", preferredLocale: "hi" });
    const me = await u.query(api.profiles.queries.me, {});
    expect(me?.name).toBe("Asha Rao");
    expect(me?.profile).toEqual({ dateOfBirth: "1995-04-10", preferredLocale: "hi" });
    await expect(
      u.mutation(save, { name: "Asha Rao", dateOfBirth: "1996-04-10", preferredLocale: "hi" }),
    ).rejects.toThrow("can't be changed");
  });
});
