import { describe, expect, it } from "vitest";
import { routeForLink } from "./linkRoute";

describe("routeForLink", () => {
  it("opens a job and an item of it", () => {
    expect(routeForLink("mubinflow://approvals"))
      .toEqual({ name: "job", job: "approvals" });
    expect(routeForLink("mubinflow://tasks/t-1"))
      .toEqual({ name: "job", job: "tasks", id: "t-1" });
  });

  it("opens a payslip and settings", () => {
    expect(routeForLink("mubinflow://payslips/p-2"))
      .toEqual({ name: "payslip", id: "p-2" });
    expect(routeForLink("mubinflow://settings"))
      .toEqual({ name: "settings" });
  });

  it("returns null for unknown places", () => {
    expect(routeForLink("mubinflow://nowhere")).toBeNull();
    expect(routeForLink("not a url")).toBeNull();
  });
});
