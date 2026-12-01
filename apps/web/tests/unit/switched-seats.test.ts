import { describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen, roleAllows } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";

/**
 * Seat refusal by URL: the shell's route guard (mayOpen) decides, not a
 * missing link. The switches play no part here: a switched feature's
 * pages are refused by seat whatever the switch says.
 */
const route = (section: AreaRoute["section"], ...rest: string[]): AreaRoute =>
  ({ section, rest });

const area = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined) throw new Error(`no area ${id}`);
  return a;
};

/** Each role's open or refused answer for a list of URLs. */
const answers = (role: Role, urls: AreaRoute[]): boolean[] =>
  urls.map((u) => mayOpen(role, u));

const STAFF: Role[] = ["employee", "manager"];

describe("seat refusal by URL: staff are refused every switched page", () => {
  it("employee and line manager are refused each Setup, run and log page",
    () => {
      const urls = [
        route("directory-sync", "setup"),
        route("directory-sync", "run"),
        route("directory-sync", "log"),
        route("notice-channels", "setup"),
        route("notice-channels", "log"),
        route("esign-provider", "setup"),
        route("esign-provider", "send"),
        route("esign-provider", "status"),
      ];
      for (const r of STAFF) {
        expect([r, answers(r, urls)]).toEqual([r,
          urls.map(() => false)]);
      }
    });
});

describe("seat refusal by URL: directory sync", () => {
  it("hr, gm and it open setup, run and log", () => {
    const urls = [route("directory-sync", "setup"),
      route("directory-sync", "run"), route("directory-sync", "log")];
    for (const r of ["hr", "gm", "it"] as const) {
      expect([r, answers(r, urls)]).toEqual([r, [true, true, true]]);
    }
    // The area definitions say so (roles hr, gm and it, on all three).
    for (const id of ["setup.directory-sync", "setup.directory-sync-run",
      "setup.directory-sync-log"]) {
      expect(area(id).roles).toEqual(["hr", "gm", "it"]);
    }
  });
});

describe("seat refusal by URL: chat notices", () => {
  it("hr and gm open setup and log; it is refused both", () => {
    const urls = [route("notice-channels", "setup"),
      route("notice-channels", "log")];
    for (const r of ["hr", "gm"] as const) {
      expect([r, answers(r, urls)]).toEqual([r, [true, true]]);
    }
    expect(["it", answers("it", urls)]).toEqual(["it", [false, false]]);
    // The area definitions: hr and gm only, with the IT manager barred.
    for (const id of ["setup.notice-channels", "setup.notice-channels-log"]) {
      expect(area(id).roles).toEqual(["hr", "gm"]);
      expect(area(id).noIt).toBe(true);
    }
  });

  it("an employee opens their own My notices, but not the Setup or log",
    () => {
      expect(mayOpen("employee", route("notice-channels"))).toBe(true);
      expect(roleAllows(area("me.notice-channels"), "employee")).toBe(true);
      expect(mayOpen("employee", route("notice-channels", "setup")))
        .toBe(false);
      expect(mayOpen("employee", route("notice-channels", "log")))
        .toBe(false);
    });

  it("a line manager opens My notices, which has no role limit", () => {
    expect(area("me.notice-channels").roles).toBeUndefined();
    expect(mayOpen("manager", route("notice-channels"))).toBe(true);
    expect(mayOpen("manager", route("notice-channels", "log"))).toBe(false);
  });
});

describe("seat refusal by URL: signature providers", () => {
  it("hr and gm open setup, send and status", () => {
    const urls = [route("esign-provider", "setup"),
      route("esign-provider", "send"), route("esign-provider", "status")];
    for (const r of ["hr", "gm"] as const) {
      expect([r, answers(r, urls)]).toEqual([r, [true, true, true]]);
    }
  });

  it("the IT manager opens Setup but is refused send and status", () => {
    const urls = [route("esign-provider", "setup"),
      route("esign-provider", "send"), route("esign-provider", "status")];
    // Setup: IT gets it through the hr fallback (no noIt on it).
    // Send and status are noIt: IT is refused them.
    expect(answers("it", urls)).toEqual([true, false, false]);
    expect(area("people.esign-send").noIt).toBe(true);
    expect(area("people.esign-status").noIt).toBe(true);
  });
});
