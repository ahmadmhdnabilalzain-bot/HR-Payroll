import { describe, expect, it } from "vitest";
import {
  PRE_INITIAL,
  preEnabled,
  reducePre,
} from "../../src/preboarding/state";
import { templateFor } from "../../src/preboarding/model";

const TPL = templateFor({ jobFamily: "general", nationality: "any" });
const START = {
  type: "pre-start" as const, joinerId: "emp-j1", by: "hr-1",
  on: "2026-12-01", startDate: "2026-12-15", expiresOn: "2026-12-15",
  tokenHash: "abcd1234", template: TPL,
};

describe("pre-boarding state", () => {
  it("is off until HR saves a version that switches it on", () => {
    expect(preEnabled(PRE_INITIAL)).toBe(false);
    const on = reducePre(PRE_INITIAL, { type: "pre-settings", by: "hr-1",
      on: "2026-12-01", enabled: true });
    expect(preEnabled(on)).toBe(true);
    const off = reducePre(on, { type: "pre-settings", by: "hr-1",
      on: "2026-12-02", enabled: false });
    expect(preEnabled(off)).toBe(false);
    expect(off.preSettings.map((v) => v.version)).toEqual([1, 2]);
  });

  it("starts one pack per joiner and keeps only the hash", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    expect(s1.prePacks).toHaveLength(1);
    expect(s1.prePacks[0].tokenHash).toBe("abcd1234");
    expect(JSON.stringify(s1)).not.toMatch(/pre_[0-9a-f]{8}/);
    const s2 = reducePre(s1, START);
    expect(s2).toBe(s1);
  });

  it("an upload then a verify changes only that paper", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    const id = s1.prePacks[0].id;
    const s2 = reducePre(s1, { type: "pre-upload", id, kind: "passport",
      fileName: "passport.pdf", on: "2026-12-02" });
    expect(s2.prePacks[0].docs.passport.state).toBe("uploaded");
    const s3 = reducePre(s2, { type: "pre-verify", id, kind: "passport",
      by: "hr-1", on: "2026-12-03" });
    expect(s3.prePacks[0].docs.passport.state).toBe("verified");
    expect(s3.prePacks[0].docs.visa).toBeUndefined();
  });

  it("an invalid transition leaves the slice unchanged", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    const id = s1.prePacks[0].id;
    const s2 = reducePre(s1, { type: "pre-verify", id, kind: "photo",
      by: "hr-1", on: "2026-12-03" });
    expect(s2).toBe(s1);
  });

  it("a rejection needs a reason", () => {
    const s1 = reducePre(PRE_INITIAL, START);
    const id = s1.prePacks[0].id;
    const up = reducePre(s1, { type: "pre-upload", id, kind: "photo",
      fileName: "p.jpg", on: "2026-12-02" });
    const rej = reducePre(up, { type: "pre-reject", id, kind: "photo",
      by: "hr-1", on: "2026-12-03", reason: "" });
    expect(rej).toBe(up);
  });
});
