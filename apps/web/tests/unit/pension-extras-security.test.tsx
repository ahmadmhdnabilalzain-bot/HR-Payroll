import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseHash } from "../../src/demo/route";
import type { Role } from "../../src/demo/state";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen, roleAllows } from "../../src/nav/registry";
import type { Seat } from "../../src/nav/seats";
import { mayPrepareJournal } from "../../src/pension/journal";

/**
 * Refusal by URL for the pension extras. The shell's one route guard
 * (`mayOpen`, fed by the hash as `parseHash` reads it) decides who may
 * open the Feature switches page, the pay settings page that hosts the
 * rate table, and the pension report that renders the journal. The HR
 * and GM seats are the controls, so a refusal is not just a route that
 * opens nothing. The journal's prepare step is HR only, by its own
 * pure check (`mayPrepareJournal`).
 */
const seat = (role: Role): Seat => ({ role, grants: [] });
const IT = seat("it");
const EMPLOYEE = seat("employee");
const MANAGER = seat("manager");
const HR = seat("hr");
const GM = seat("gm");

/** The guard's answer for a hash, the way the shell asks it. */
function opens(who: Seat, hash: string): boolean {
  const r = parseHash(hash);
  return mayOpen(who, { section: r.section, rest: r.rest });
}

/** The area that names a route, by id; it must exist. */
const area = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  expect(a, id).toBeDefined();
  return a!;
};

/**
 * Each surface: its hash, its section, and the area that names it.
 * `#/paypolicy` is not listed: it is an existing page that IT already
 * opens and it shows no rate table. The rate table is on the pension
 * page (`#/intel/pension`), shown to HR and the General manager only by
 * the page's own check (not a URL guard).
 */
const SURFACES: [string, string, string][] = [
  ["#/feature-switches", "feature-switches", "setup.feature-switches"],
  ["#/reports/pension-contributions", "reports",
    "reports.pension-contributions"],
];

/** Seats the surfaces must refuse by URL (HR and GM are the controls). */
const REFUSED: [string, Seat, string][] = [];
for (const [hash] of SURFACES) {
  REFUSED.push([hash, IT, "IT"], [hash, EMPLOYEE, "employee"],
    [hash, MANAGER, "manager"]);
}

describe("pension extras: each surface is a real route", () => {
  it.each(SURFACES)("%s parses to %s", (hash, sec) => {
    const r = parseHash(hash);
    expect(r.unknown ?? false, hash).toBe(false);
    expect(r.section, hash).toBe(sec);
  });
});

describe("pension extras: refused by URL to non-HR seats", () => {
  it.each(REFUSED)("%s is refused to %s (%s)", (hash, who) => {
    expect(opens(who, hash), hash).toBe(false);
  });
});

describe("pension extras: the HR and GM seats open them (controls)", () => {
  it.each(SURFACES)("%s is opened by HR", (hash) => {
    expect(opens(HR, hash), hash).toBe(true);
  });
  it.each(SURFACES)("%s is opened by GM", (hash) => {
    expect(opens(GM, hash), hash).toBe(true);
  });
});

describe("pension extras: the areas that name them refuse IT by role", () => {
  it.each(SURFACES)("the area for %s refuses IT, opens for HR", (_h, _s,
    id) => {
    expect(roleAllows(area(id), IT), id).toBe(false);
    expect(roleAllows(area(id), HR), id).toBe(true);
  });
  it("the Setup switch is noIt, so IT is refused by role", () => {
    expect(area("setup.feature-switches").noIt).toBe(true);
  });
});

const PREPARE: [Role, boolean][] = [
  ["hr", true],
  ["gm", false],
  ["manager", false],
  ["employee", false],
  ["it", false],
];

describe("pension journal: only HR may prepare it", () => {
  it.each(PREPARE)("role %s may prepare: %s", (role, expected) => {
    expect(mayPrepareJournal(role, true, false)).toBe(expected);
  });
  it("HR who is read-only may not prepare", () => {
    expect(mayPrepareJournal("hr", true, true)).toBe(false);
  });
  it("HR who cannot act may not prepare", () => {
    expect(mayPrepareJournal("hr", false, false)).toBe(false);
  });
  it("PensionJournal takes its prepare check from mayPrepareJournal", () => {
    const src = readFileSync(resolve(process.cwd(),
      "src/pension/PensionJournal.tsx"), "utf8");
    expect(src).toMatch(/const mayPrepare = mayPrepareJournal\(/);
    expect(src).not.toMatch(/role === "hr"/);
  });
});
