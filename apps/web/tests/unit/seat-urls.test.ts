import { describe, expect, it } from "vitest";
import { parseHash } from "../../src/demo/route";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen, roleAllows } from "../../src/nav/registry";
import type { Seat } from "../../src/nav/seats";

/**
 * The URL refusal for the new routes: the shell's one route guard
 * (`mayOpen`, fed by the hash as `parseHash` reads it) must refuse the IT
 * seat, and the area that names each route must refuse it too. The HR
 * control proves each route is real and open to HR, so a refusal is not
 * just a path that opens nothing.
 */
const IT: Seat = { role: "it", grants: [] };
const HR: Seat = { role: "hr", grants: [] };

/** The guard's answer for a hash, the way the shell asks it. */
function opens(seat: Seat, hash: string): boolean {
  const r = parseHash(hash);
  return mayOpen(seat, { section: r.section, rest: r.rest });
}

/** The area that names a route, by id; it must exist. */
const area = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  expect(a, id).toBeDefined();
  return a!;
};

const CASES: [string, string, string][] = [
  ["#/projects", "projects", "time.projects"],
  ["#/projects/pj-credit", "projects", "time.projects"],
  ["#/forecast", "forecast", "pay.forecast"],
  ["#/demo-connectors", "demo-connectors", "setup.demo-connectors"],
];

describe("the IT seat cannot open the new routes by URL", () => {
  it.each(CASES)("%s is a real route, not an unknown page", (hash, sec) => {
    const r = parseHash(hash);
    expect(r.unknown ?? false, hash).toBe(false);
    expect(r.section, hash).toBe(sec);
  });

  it.each(CASES)("%s is refused to IT", (hash) => {
    expect(opens(IT, hash), hash).toBe(false);
  });

  it.each(CASES)("%s is opened by HR (the control)", (hash) => {
    expect(opens(HR, hash), hash).toBe(true);
  });

  it.each(CASES)("the area for %s refuses IT by role", (_hash, _s, id) => {
    expect(roleAllows(area(id), IT), id).toBe(false);
    expect(roleAllows(area(id), HR), id).toBe(true);
  });
});
