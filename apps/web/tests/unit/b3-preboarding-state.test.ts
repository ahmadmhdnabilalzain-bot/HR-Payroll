import { describe, expect, it } from "vitest";
import {
  PRE_INITIAL,
  preEnabled,
  reducePre,
} from "../../src/preboarding/state";
import { type PrePack, templateFor } from "../../src/preboarding/model";
import { FEATURE_OFF } from "../../src/feature-switch/mirror";
import { FEATURE_SWITCH_INITIAL, reduceFeatureSwitch }
  from "../../src/feature-switch/state";

/** The first pack of a slice; fails the test clearly when there is none. */
function first(s: { prePacks: readonly PrePack[] }): PrePack {
  const p = s.prePacks[0];
  if (p === undefined) throw new Error("no pack in slice");
  return p;
}

const TPL = templateFor({ jobFamily: "general", nationality: "any" });
const START = {
  type: "pre-start" as const, joinerId: "emp-j1", by: "hr-1",
  on: "2026-12-01", startDate: "2026-12-15", expiresOn: "2026-12-15",
  tokenHash: "abcd1234", template: TPL,
};

describe("pre-boarding state", () => {
  it("is off until HR switches the pre-boarding feature on", () => {
    expect(preEnabled({ featureOn: FEATURE_OFF })).toBe(false);
    const on = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, { type:
      "feature-switch", feature: "preboarding", on: true, by: "hr-1",
      role: "hr", at: "2026-12-01" });
    expect(preEnabled(on)).toBe(true);
    const off = reduceFeatureSwitch(on, { type: "feature-switch",
      feature: "preboarding", on: false, by: "hr-1", role: "hr",
      at: "2026-12-02" });
    expect(preEnabled(off)).toBe(false);
    expect(reducePre(PRE_INITIAL, START).prePacks).toHaveLength(1);
  });

  it("starts one pack per joiner and keeps only the hash", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    expect(s1.prePacks).toHaveLength(1);
    expect(first(s1).tokenHash).toBe("abcd1234");
    expect(JSON.stringify(s1)).not.toMatch(/pre_[0-9a-f]{8}/);
    const s2 = reducePre(s1, START);
    expect(s2).toBe(s1);
  });

  it("an upload then a verify changes only that paper", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    const id = first(s1).id;
    const s2 = reducePre(s1, { type: "pre-upload", id, kind: "passport",
      fileName: "passport.pdf", on: "2026-12-02" });
    expect(first(s2).docs.passport.state).toBe("uploaded");
    const s3 = reducePre(s2, { type: "pre-verify", id, kind: "passport",
      by: "hr-1", on: "2026-12-03" });
    expect(first(s3).docs.passport.state).toBe("verified");
    expect(first(s3).docs["visa-page"]?.state).toBe("missing");
  });

  it("an invalid transition leaves the slice unchanged", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    const id = first(s1).id;
    const s2 = reducePre(s1, { type: "pre-verify", id, kind: "photo",
      by: "hr-1", on: "2026-12-03" });
    expect(s2).toBe(s1);
  });

  it("a rejection needs a reason", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    const id = first(s1).id;
    const up = reducePre(s1, { type: "pre-upload", id, kind: "photo",
      fileName: "p.jpg", on: "2026-12-02" });
    const rej = reducePre(up, { type: "pre-reject", id, kind: "photo",
      by: "hr-1", on: "2026-12-03", reason: "" });
    expect(rej).toBe(up);
  });
});
