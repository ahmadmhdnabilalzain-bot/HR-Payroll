import { describe, expect, it } from "vitest";
import { parseLink, webUrlFor } from "./links";

describe("parseLink", () => {
  it("parses the app scheme", () => {
    expect(parseLink("mubinflow://approvals"))
      .toEqual({ screen: "approvals", id: null });
    expect(parseLink("mubinflow://approvals/a-1"))
      .toEqual({ screen: "approvals", id: "a-1" });
    expect(parseLink("mubinflow://tasks/t-1?x=1"))
      .toEqual({ screen: "tasks", id: "t-1" });
  });

  it("parses web hash routes", () => {
    expect(parseLink("https://example.invalid/mubinflow/#/tasks/t-1"))
      .toEqual({ screen: "tasks", id: "t-1" });
    expect(parseLink("https://example.invalid/#/leave"))
      .toEqual({ screen: "leave", id: null });
  });

  it("returns null for malformed links", () => {
    for (const bad of [
      "", "mubinflow://", "mubinflow:///", "mubinflow://a/b/c",
      "mubinflow://bad path", "http://example.invalid/#/tasks",
      "https://example.invalid/tasks", "https://example.invalid/#/",
      "ftp://x/#/tasks", "not a url", "mubinflow://../etc",
    ]) expect(parseLink(bad), bad).toBeNull();
  });
});

describe("webUrlFor", () => {
  it("builds the item URL on the placeholder base", () => {
    expect(webUrlFor("tasks/t-1"))
      .toBe("https://example.invalid/mubinflow/#/tasks/t-1");
  });

  it("accepts another base and tidies slashes", () => {
    expect(webUrlFor("/leave", "https://hr.example.invalid/"))
      .toBe("https://hr.example.invalid/#/leave");
  });

  it("round-trips through parseLink", () => {
    expect(parseLink(webUrlFor("approvals/a-1")))
      .toEqual({ screen: "approvals", id: "a-1" });
  });

  it("throws on an empty path", () => {
    expect(() => webUrlFor("")).toThrow(RangeError);
  });
});
