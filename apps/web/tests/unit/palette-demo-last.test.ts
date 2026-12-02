import { describe, expect, it } from "vitest";
import { demoGroupWanted, groupsFor } from "../../src/shell/scope";
import { GROUP_ORDER, ranked, type Command } from "../../src/shell/commands";
import { demoControlsFlag } from "../../src/demo/controls";

const cmd = (id: string, group: Command["group"], label: string,
  keywords = ""): Command =>
  ({ id, group, label, hint: "", icon: "file", keywords,
    run: () => undefined });

/** A person's name matches a demo switch and a real result alike. */
const all: Command[] = [
  cmd("role:gm", "demo", "Demo: switch to Arjun Menon, Team manager",
    "demo switch person role sign in view as"),
  cmd("message:arjun", "people", "Message Arjun Menon", "chat message"),
  cmd("person:arjun", "people", "Arjun Menon", "profile"),
];

describe("command bar: real results before demo switches", () => {
  it("the demo group is last in the group order", () => {
    expect(GROUP_ORDER[GROUP_ORDER.length - 1]).toBe("demo");
  });

  it("a typed person's name never leads with a demo switch", () => {
    const hits = ranked(all, "Arjun Menon").map((c) => c.id);
    expect(hits[0]).not.toBe("role:gm");
    expect(hits.indexOf("role:gm")).toBeGreaterThan(
      hits.indexOf("message:arjun"));
  });

  it("the demo switch still appears when the query names a switch", () => {
    expect(ranked(all, "switch").map((c) => c.id)).toContain("role:gm");
  });
});

describe("command bar: when the demo group is wanted", () => {
  it("shows for a query that names a demo or a switch", () => {
    expect(demoGroupWanted("demo", 9)).toBe(true);
    expect(demoGroupWanted("Switch person", 9)).toBe(true);
  });

  it("shows when the real results are few", () => {
    expect(demoGroupWanted("Arjun Menon", 1)).toBe(true);
    expect(demoGroupWanted("Arjun Menon", 3)).toBe(true);
  });

  it("stays hidden for a name when real results are plenty", () => {
    expect(demoGroupWanted("Arjun Menon", 4)).toBe(false);
  });

  it("the default order for an empty query has no demo group", () => {
    expect(groupsFor("all", "")).not.toContain("demo");
  });

  it("a query with words lists the demo group last", () => {
    expect(groupsFor("all", "arjun").at(-1)).toBe("demo");
  });
});

describe("demo-controls switch flag", () => {
  it("is on unless the build value says off", () => {
    expect(demoControlsFlag(undefined)).toBe(true);
    expect(demoControlsFlag("on")).toBe(true);
    expect(demoControlsFlag("")).toBe(true);
  });

  it("is off for off, OFF, false and 0", () => {
    for (const v of ["off", "OFF", " false ", "0"]) {
      expect(demoControlsFlag(v)).toBe(false);
    }
  });
});
