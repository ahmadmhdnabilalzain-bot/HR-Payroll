import { describe, expect, it } from "vitest";
import { buildAccessData } from "../../src/setup/access/data";
import { buildControls } from "../../src/setup/access/controls";
import { demoCompany } from "../../src/tenant/company";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";

const d = buildAccessData();
const c = demoCompany();

describe("controls adapter", () => {
  it("finds no conflict in the demo users today", () => {
    expect(buildControls(d, c).conflicts).toEqual([]);
  });
  it("lists every user as due until the review is kept", () => {
    const f = buildControls(d, c);
    expect(f.due).toHaveLength(d.users.length);
    expect(f.due.every((x) => x.name !== "")).toBe(true);
  });
  it("drops users kept in this session's review", () => {
    const ids = d.users.map((u) => u.id);
    const f = buildControls(d, c, ids.slice(0, 3));
    expect(f.due.map((x) => x.userId)).not.toContain(ids[0]);
    expect(f.due).toHaveLength(ids.length - 3);
  });
  it("marks a user who never signed in or is stale first", () => {
    const f = buildControls(d, c, [], "2027-03-01");
    expect(f.due.every((x) => x.reason === "STALE")).toBe(true);
  });
});

describe("controls strings", () => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(ar.controls).sort())
      .toEqual(Object.keys(en.controls).sort());
  });
});
