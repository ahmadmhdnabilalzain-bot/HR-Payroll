import { describe, expect, it, vi } from "vitest";
import type { SavedReport, Viewer } from "../../src/reports/builder/types";

const DS = { id: "ok", label: { en: "People", ar: "الأشخاص" },
  columns: [{ id: "a", label: { en: "Name", ar: "الاسم" }, kind: "text" }] };
vi.mock("../../src/reports/builder/datasets", () => ({
  datasetById: (id: string) => id === "ok" || id === "hr-only"
    ? { ...DS, id } : undefined,
}));
vi.mock("../../src/reports/builder/engine", () => ({
  mayUse: (ds: { id: string }, v: { role: string }) =>
    ds.id === "ok" || v.role === "hr" || v.role === "gm",
}));

const { shareableRoles, viewName, visibleViews } =
  await import("../../src/reports/builder/views");
const def = (dataset: string) => ({ dataset, columns: ["a"], filters: [],
  groupBy: null, aggs: {}, sort: null, totals: false });
const mk = (id: string, role: SavedReport["role"], ds: string,
  sharedWith: SavedReport["sharedWith"] = []): SavedReport =>
  ({ id, name: id, def: def(ds), by: `p-${role}`, role, on: "2026-11-30",
    sharedWith });
const who = (role: Viewer["role"]): Viewer =>
  ({ role, grants: [], hideAmounts: false });

describe("saved views", () => {
  it("sharing is by seat: hr and gm only", () => {
    expect(shareableRoles()).toEqual(["hr", "gm"]);
  });
  it("the owner's seat always sees its own views", () => {
    const v = [mk("a", "hr", "ok"), mk("b", "gm", "ok")];
    expect(visibleViews(v, who("hr")).map((x) => x.id)).toEqual(["a"]);
  });
  it("a view shared to a base role shows to that role only", () => {
    const v = [mk("a", "hr", "ok", ["gm"])];
    expect(visibleViews(v, who("gm"))).toHaveLength(1);
    expect(visibleViews(v, who("manager"))).toHaveLength(0);
    expect(visibleViews(v, who("it"))).toHaveLength(0);
  });
  it("hides a view whose dataset the viewer may not use", () => {
    const v = [mk("a", "manager", "hr-only", ["hr"])];
    expect(visibleViews(v, who("manager"))).toHaveLength(0);
    expect(visibleViews(v, who("hr"))).toHaveLength(1);
  });
  it("hides a view over a dataset that no longer exists", () => {
    expect(visibleViews([mk("a", "hr", "gone")], who("hr"))).toEqual([]);
  });
  it("names a view from its dataset and first columns", () => {
    expect(viewName(def("ok"), DS as never)).toBe("People: Name");
    expect(viewName(def("ok"), DS as never, "ar")).toBe("الأشخاص: الاسم");
  });
});
