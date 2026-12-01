import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { labourSeed } from "../../src/labour/data";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { viewerOf, type Viewer } from "../../src/desk/ctx";
import { resolveItem } from "../../src/item/resolve";
import {
  crewsFor,
  mayMoveCrew,
  mayOpenCrews,
  mayOpenTrades,
} from "../../src/labour/model";
import { mayOpen } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import type { AreaRoute } from "../../src/nav/types";
import { setTenantConfig } from "../../src/tenant/tenant";

/*
 * The labour seat rules, pinned seat by seat. Each seat is built the way
 * the signed-in state builds it (role, read-only flag, grants, support
 * sign-in), then read through the shell's route guard, the model's crew
 * list and gates, and the item resolver. Page access is not changed by
 * this file: it records what each seat sees today.
 */

const config = (): TenantConfig => {
  const r = resolvePack(PACKS["mirsal"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};

beforeEach(() => setTenantConfig(config()));
afterEach(() => setTenantConfig(null));

const SUPPORT_NOW = 1_800_000_000_000;
const withState = (role: Role, extra: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...extra });

/** Every seat the labour rules name, as the state it signs in with. */
const SEATS: Record<string, DemoState> = {
  hr: withState("hr"),
  gm: withState("gm"),
  manager: withState("manager", { meId: "emp-003" }),
  employee: withState("employee"),
  it: withState("it"),
  chairman: withState("gm", { readOnly: true,
    seatGrants: ["chairman_readonly"] }),
  support: withState("hr", { supportId: "probe-seat", supportSeats: [],
    supportNow: SUPPORT_NOW }),
};

const NAMES = Object.keys(SEATS);
const pick = (names: string[]): Record<string, boolean> =>
  Object.fromEntries(NAMES.map((n) => [n, names.includes(n)]));

const at = (rest: string[]): AreaRoute => ({ section: "labour", rest });
const PAGES: readonly [string, AreaRoute][] = [
  ["crews", at(["crews"])],
  ["crew card", at(["crews", "crew-yard"])],
  ["papers", at(["papers"])],
  ["trades", at(["trades"])],
];

const ALL_CREWS = ["crew-yard", "crew-dhaid", "crew-plant"];

const viewer = (s: DemoState): Viewer => viewerOf(buildDemoData(), s);

/** The crew ids a seat is shown, read through the model. */
const crewIds = (s: DemoState): string[] => {
  const d = buildDemoData();
  return crewsFor({ d, s }, viewerOf(d, s)).map((x) => x.id);
};

describe("labour seats: the route guard opens the same pages as before",
  () => {
    it("each seat opens each labour page it may, and no other", () => {
      // Crews, one crew's card, papers, trades.
      const want: Record<string, boolean[]> = {
        hr: [true, true, true, true],
        gm: [true, true, true, true],
        manager: [true, true, true, false],
        employee: [false, false, false, false],
        it: [false, false, false, false],
        chairman: [false, false, false, false],
        support: [false, false, false, false],
      };
      for (const name of NAMES) {
        const got = PAGES.map(([, r]) => mayOpen(seatOf(SEATS[name]!), r));
        expect([name, got]).toEqual([name, want[name]]);
      }
    });
  });

describe("labour seats: which crews each seat is shown", () => {
  it("HR and the General manager see every crew", () => {
    expect(crewIds(SEATS["hr"]!)).toEqual(ALL_CREWS);
    expect(crewIds(SEATS["gm"]!)).toEqual(ALL_CREWS);
  });

  it("a line manager sees only the crew their own people are in", () => {
    expect(crewIds(SEATS["manager"]!)).toEqual(["crew-yard"]);
  });

  it("an employee, IT and the read-only chairman see no crews", () => {
    for (const name of ["employee", "it", "chairman"]) {
      expect([name, crewIds(SEATS[name]!)]).toEqual([name, []]);
    }
  });

  it("a support sign-in sees no crews, though its role says hr", () => {
    expect(crewIds(SEATS["support"]!)).toEqual([]);
  });

  it("a role the list does not name sees no crews", () => {
    const s = SEATS["manager"]!;
    const d = buildDemoData();
    const v: Viewer = { ...viewerOf(d, s), role: "guest" as Role };
    expect(crewsFor({ d, s }, v)).toEqual([]);
  });
});

describe("labour seats: the page and move gates", () => {
  it("the crews page: HR, GM and a line manager, and no one else", () => {
    const want = pick(["hr", "gm", "manager"]);
    for (const name of NAMES) {
      expect([name, mayOpenCrews(viewer(SEATS[name]!))])
        .toEqual([name, want[name]]);
    }
  });

  it("the trades page: HR and GM only", () => {
    const want = pick(["hr", "gm"]);
    for (const name of NAMES) {
      expect([name, mayOpenTrades(viewer(SEATS[name]!))])
        .toEqual([name, want[name]]);
    }
  });

  it("move a worker between crews: HR and GM only, never a manager", () => {
    const want = pick(["hr", "gm"]);
    for (const name of NAMES) {
      expect([name, mayMoveCrew(viewer(SEATS[name]!))])
        .toEqual([name, want[name]]);
    }
  });
});

describe("labour seats: the item page reads no crew or trade it may not",
  () => {
    it("a crew or trade record opens for HR and GM only", () => {
      const trade = labourSeed().trades[0]!.id;
      for (const name of NAMES) {
        const d = buildDemoData();
        const s = SEATS[name]!;
        const crew = resolveItem({ d, s, time: null }, "labour",
          "crew.crew-yard").status;
        const tr = resolveItem({ d, s, time: null }, "labour",
          `trade.${trade}`).status;
        const office = name === "hr" || name === "gm";
        expect([name, crew === "ok", tr === "ok"])
          .toEqual([name, office, office]);
      }
    });
  });
