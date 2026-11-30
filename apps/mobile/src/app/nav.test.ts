import { describe, expect, it } from "vitest";
import { currentRoute, initialNav, navReducer } from "./nav";

const home = { name: "home" } as const;

describe("navReducer", () => {
  it("starts on sign in", () => {
    expect(currentRoute(initialNav)).toEqual({ name: "signin" });
  });

  it("pushes and pops", () => {
    const a = navReducer(initialNav, { type: "replaceRoot", route: home });
    const b = navReducer(a, {
      type: "push", route: { name: "job", job: "today" },
    });
    expect(b.stack).toHaveLength(2);
    expect(currentRoute(b)).toEqual({ name: "job", job: "today" });
    expect(currentRoute(navReducer(b, { type: "pop" }))).toEqual(home);
  });

  it("never pops the root", () => {
    const s = navReducer(initialNav, { type: "pop" });
    expect(s).toBe(initialNav);
  });

  it("ignores a push of the route already on top", () => {
    const a = navReducer(initialNav, { type: "push", route: home });
    expect(navReducer(a, { type: "push", route: home })).toBe(a);
  });

  it("replaceRoot clears the history", () => {
    const a = navReducer(initialNav, { type: "push", route: home });
    const b = navReducer(a, {
      type: "replaceRoot", route: { name: "signin" },
    });
    expect(b.stack).toEqual([{ name: "signin" }]);
  });

  it("does not mutate its input", () => {
    const before = JSON.stringify(initialNav);
    navReducer(initialNav, { type: "push", route: home });
    expect(JSON.stringify(initialNav)).toBe(before);
  });
});
