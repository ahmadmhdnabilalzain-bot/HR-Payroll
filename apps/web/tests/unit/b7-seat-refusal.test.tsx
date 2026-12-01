import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { Suspense, useEffect, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { loadPayFx } from "../../src/payfx/load";
import { loadAbsenceFx } from "../../src/absence/load";
import { loadPay } from "../../src/pay/load";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { ConnectorsView } from "../../src/connectors/ConnectorsView";
import { EinvxView } from "../../src/einvx/EinvxView";
import { FileDropView } from "../../src/filedrop/FileDropView";
import { resetFin, mirrorFin, FIN_OFF } from "../../src/finswitch/mirror";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ALL_AREAS } from "../../src/nav/areas";
import { isReachable, mayOpen } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";
import { useFreshStory } from "../helpers/story";

useFreshStory();
/** The connectors page reads the ledger, which waits on these loads. */
beforeAll(async () => {
  await Promise.all([loadPayFx(), loadRunSource(), loadExtras(),
    loadTimeSource(), loadAbsenceFx(), loadPay()]);
}, 60000);

/**
 * The three finance feature pages behind the Setup switches, refused by
 * seat: HR and the General manager (roles "hr", "gm") may open each; the
 * employee, the line manager and IT may not. Two layers: the navigation
 * registry (no link, no route) and the view's own guard (the no-access
 * page by URL, never the real page).
 */

/** The Setup pages of the three features, by area id. */
const AREA_IDS = ["setup.connectors", "filedrop.destinations",
  "filedrop.schedules", "filedrop.log", "einvx.outbox", "einvx.log"];

const REFUSED: readonly Role[] = ["employee", "manager", "it"];
const ALLOWED: readonly Role[] = ["hr", "gm"];

const areaOf = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined) throw new Error(`no area ${id}`);
  return a;
};

const routeOfArea = (id: string): AreaRoute => {
  const r = areaOf(id).route;
  if (typeof r === "function") throw new Error(`${id}: route is a function`);
  return r;
};

const ALL_ON = { connectors: true, filedrop: true, einvx: true };

afterEach(() => {
  cleanup();
  resetFin();
});

describe("nav registry: the three pages are not listed for refused seats",
  () => {
    it("every page exists as a live area with a static route", () => {
      for (const id of AREA_IDS) {
        const a = areaOf(id);
        expect([id, a.status]).toEqual([id, "live"]);
        expect([id, a.section]).toEqual([id, "setup"]);
        routeOfArea(id);
      }
    });

    it("refused seats reach none of them, by link or by route", () => {
      mirrorFin({ ...FIN_OFF, ...ALL_ON });
      for (const role of REFUSED) {
        for (const id of AREA_IDS) {
          expect([role, id, isReachable(areaOf(id), role)])
            .toEqual([role, id, false]);
          expect([role, id, mayOpen(role, routeOfArea(id))])
            .toEqual([role, id, false]);
        }
      }
    });

    it("HR and the General manager reach all of them once switched on",
      () => {
        mirrorFin({ ...FIN_OFF, ...ALL_ON });
        for (const role of ALLOWED) {
          for (const id of AREA_IDS) {
            expect([role, id, isReachable(areaOf(id), role)])
              .toEqual([role, id, true]);
            expect([role, id, mayOpen(role, routeOfArea(id))])
              .toEqual([role, id, true]);
          }
        }
      });

    it("with the switches off, no seat reaches the new pages, HR included",
      () => {
        const NEW = AREA_IDS.filter((id) => id !== "setup.connectors");
        for (const role of [...ALLOWED, ...REFUSED]) {
          for (const id of NEW) {
            expect([role, id, isReachable(areaOf(id), role)])
              .toEqual([role, id, false]);
          }
        }
      });

    it("the connectors page is always there for HR and the GM only", () => {
      for (const role of [...ALLOWED, ...REFUSED]) {
        expect([role, isReachable(areaOf("setup.connectors"), role)])
          .toEqual([role, ALLOWED.includes(role)]);
      }
    });
  });

/** Signs in as a seat, after the three switches are turned on by HR. */
function Seat(p: { role: Role; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    for (const feature of ["filedrop", "einvx", "connectors"] as const) {
      dispatch({ type: "fin-switch", feature, on: true, by: "emp-001",
        role: "hr", at: "2026-12-01" } as never);
    }
    dispatch({ type: "sign-in", role: p.role, meId: null, seatGrants: [],
      readOnly: false } as never);
    setReady(true);
  }, [dispatch, p.role]);
  return ready ? <>{p.children}</> : null;
}

function mount(role: Role, node: ReactNode) {
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <Suspense fallback={null}>
          <Seat role={role}>{node}</Seat>
        </Suspense>
      </DemoProvider>
    </LocaleProvider>);
}

/** The shell's no-access page ("This page is outside your view." or
 * "This page is for HR"). */
const outside = () => screen.findByText(/^This page is/, {},
  { timeout: 20000 });

describe("Reports by SFTP: the view refuses by URL", () => {
  for (const role of REFUSED) {
    it(`refuses ${role} the destinations page with the no-access page`,
      async () => {
        mount(role, <FileDropView rest={["destinations"]} />);
        expect(await outside()).toBeTruthy();
        expect(screen.queryByRole("heading", { name: "Destinations" }))
          .toBeNull();
        expect(screen.queryByRole("button", { name: "Add destination" }))
          .toBeNull();
      }, 30000);
  }

  for (const role of ALLOWED) {
    it(`opens the real destinations page for ${role}`, async () => {
      mount(role, <FileDropView rest={["destinations"]} />);
      expect(await screen.findByRole("heading", { name: "Destinations" },
        { timeout: 20000 })).toBeTruthy();
    }, 30000);
  }
});

describe("E-invoicing exchange: the view refuses by URL", () => {
  const OPEN = "This page is open to HR and the General manager only.";
  for (const role of REFUSED) {
    it(`refuses ${role} the outbox with the open-to-HR page`, async () => {
      mount(role, <EinvxView rest={["outbox"]} />);
      expect(await screen.findByText(OPEN, {}, { timeout: 20000 }))
        .toBeTruthy();
      expect(screen.queryByRole("list", { name: "Outgoing invoices" }))
        .toBeNull();
    }, 30000);
  }

  for (const role of ALLOWED) {
    it(`opens the real outbox for ${role}`, async () => {
      mount(role, <EinvxView rest={["outbox"]} />);
      expect(await screen.findByRole("list", { name: "Outgoing invoices" },
        { timeout: 20000 })).toBeTruthy();
    }, 30000);
  }
});

describe("Named connectors: the view refuses by URL", () => {
  for (const role of REFUSED) {
    it(`refuses ${role} the connectors list with the no-access page`,
      async () => {
        mount(role, <ConnectorsView rest={[]} />);
        expect(await outside()).toBeTruthy();
        expect(screen.queryByRole("heading", { name: "Named connectors" }))
          .toBeNull();
      }, 30000);
  }

  for (const role of ALLOWED) {
    it(`opens the real connectors list for ${role}`, async () => {
      mount(role, <ConnectorsView rest={[]} />);
      expect(await screen.findByRole("heading", { name: "Named connectors" },
        { timeout: 20000 })).toBeTruthy();
    }, 30000);
  }
});
