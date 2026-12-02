import { describe, expect, it } from "vitest";
import { ageOn, isIsoDate, isMinor, profileFor } from ".";

describe("age and minor status", () => {
  it("counts a birthday only once it has arrived", () => {
    expect(ageOn("2008-12-03", "2026-12-02")).toBe(17);
    expect(ageOn("2008-12-03", "2026-12-03")).toBe(18);
    expect(ageOn("2008-02-29", "2026-02-28")).toBe(17);
    expect(ageOn("2008-02-29", "2026-03-01")).toBe(18);
  });

  it("uses the profile's threshold, and the default for countries without a module", () => {
    const strict = { ...profileFor("IN"), minorAgeThreshold: 21 };
    expect(isMinor("2006-01-01", "2026-12-02", profileFor("IN"))).toBe(false);
    expect(isMinor("2006-01-01", "2026-12-02", strict)).toBe(true);
    expect(profileFor("ZZ").id).toBe("default");
  });

  it("rejects dates that don't exist", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-2-3")).toBe(false);
    expect(isIsoDate("2024-02-29")).toBe(true);
  });
});
