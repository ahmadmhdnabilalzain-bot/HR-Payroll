import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { resetFeatures } from "../../src/feature-switch/mirror";
import { GRANTS, type GrantId } from "../../src/nav/seats";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { geo } from "../../src/i18n/en/geo";
import { geofence } from "../../src/i18n/en/geofence";
import { swMisc } from "../../src/i18n/en/swMisc";
import { W } from "../../src/time/words";
import { TimeRouter } from "../../src/time/TimeRouter";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Geofence pages are refused by URL, not only hidden from the nav.
 * The router renders the "outside your view" page for a seat the
 * route list does not admit, so a deep link is turned away too.
 *
 * The work-sites refusals run with the geofence switch ON. With it
 * off, GeoGate shows "not on", which would refuse every seat for the
 * wrong reason. So only the role guard decides these tests.
 */
interface Seat {
  name: string;
  role: Role;
  grants: readonly GrantId[];
  readOnly: boolean;
}

const base = (role: Role): Seat =>
  ({ name: role, role, grants: [], readOnly: false });
/** Each seat in nav/seats.ts, on the base role it is held on. */
const grantSeat = (g: (typeof GRANTS)[number]): Seat =>
  ({ name: g.id, role: g.baseRole, grants: [g.id],
    readOnly: g.readOnly });

const WORK_SITES = ["work-sites"];
const CLOCK_LOG = ["clock-log"];
const NON_HR: Role[] = ["gm", "manager", "it", "employee"];
const NOT_TEAM: Role[] = ["it", "employee"];
const TEAM: Role[] = ["hr", "gm", "manager"];

/** Signs in a seat (base role and grants) and turns the switch on. */
function SeatAs(p: { seat: Seat; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const { seat } = p;
  useEffect(() => {
    dispatch({ type: "sign-in", role: seat.role, meId: null,
      grants: seat.grants, readOnly: seat.readOnly } as never);
    dispatch({ type: "feature-switch", feature: "geofence", on: true,
      by: "HR", role: "hr", at: "2026-12-01" } as never);
    setReady(true);
  }, [dispatch, seat]);
  return ready ? <>{p.children}</> : null;
}

function show(rest: string[], seat: Seat) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <SeatAs seat={seat}><TimeRouter rest={rest} /></SeatAs>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(() => {
  cleanup();
  resetFeatures();
});

describe("work sites page is refused by URL to non-HR seats", () => {
  for (const role of NON_HR) {
    it(`#/time-off/work-sites refuses ${role}`, async () => {
      const { container } = show(WORK_SITES, base(role));
      await screen.findByRole("heading", { name: W.outside });
      expect(container.textContent).toContain(W.outsideHelp);
      expect(container.textContent).not.toContain(W.area.today);
      expect(container.textContent).not.toContain(geofence.sitesTitle);
      expect(container.textContent).not.toContain(geo.title);
    });
  }

  it("#/time-off/work-sites opens for hr (control)", async () => {
    const { container } = show(WORK_SITES, base("hr"));
    await screen.findByRole("heading", { name: geofence.sitesTitle });
    expect(screen.queryByRole("heading", { name: W.outside })).toBeNull();
    expect(container.textContent).not.toContain(W.outside);
    expect(container.textContent).not.toContain(geo.title);
  });
});

describe("attendance log geo columns refused by URL outside TEAM", () => {
  for (const role of NOT_TEAM) {
    it(`#/time-off/clock-log refuses ${role}`, async () => {
      const { container } = show(CLOCK_LOG, base(role));
      await screen.findByRole("heading", { name: W.outside });
      expect(container.textContent).toContain(W.outsideHelp);
      expect(container.textContent).not.toContain(swMisc.clockLogTitle);
    });
  }

  it("#/time-off/clock-log opens for hr (control)", async () => {
    await show(CLOCK_LOG, base("hr"));
    await screen.findByRole("heading", { name: swMisc.clockLogTitle });
  });
});

describe("every seat's work-sites refusal, by URL (table)", () => {
  const cases = [
    ...NON_HR.map(base),
    ...GRANTS.map(grantSeat),
  ];
  for (const seat of cases) {
    it(`#/time-off/work-sites refuses ${seat.name}`, async () => {
      const { container } = show(WORK_SITES, seat);
      await screen.findByRole("heading", { name: W.outside });
      expect(container.textContent).not.toContain(geofence.sitesTitle);
      expect(container.textContent).not.toContain(geo.title);
    });
  }
});

describe("every seat's attendance-log refusal, by URL (table)", () => {
  // A grant never lists time.clock-log, so a grant seat is refused
  // unless its base role is in TEAM (hr, gm, manager). A read-only seat
  // reaches only what its grants list, so the chairman is refused too.
  const refused = [
    ...NOT_TEAM.map(base),
    ...GRANTS.filter((g) => !g.areas.includes("time.clock-log") &&
      (!TEAM.includes(g.baseRole) || g.readOnly)).map(grantSeat),
  ];
  for (const seat of refused) {
    it(`#/time-off/clock-log refuses ${seat.name}`, async () => {
      const { container } = show(CLOCK_LOG, seat);
      await screen.findByRole("heading", { name: W.outside });
      expect(container.textContent).not.toContain(swMisc.clockLogTitle);
    });
  }

  it("#/time-off/clock-log opens for branch_manager (base manager)",
    async () => {
      const bm = GRANTS.find((g) => g.id === "branch_manager")!;
      await show(CLOCK_LOG, grantSeat(bm));
      await screen.findByRole("heading", { name: swMisc.clockLogTitle });
    });
});

describe("outside clock-in review is refused by URL to non-manager seats",
  () => {
    const REVIEW = ["geofence-review"];
    const refused = [
      ...["hr", "gm", "it", "employee"].map((r) => base(r as Role)),
      ...GRANTS.filter((g) => g.baseRole !== "manager").map(grantSeat),
    ];
    for (const seat of refused) {
      it(`#/time-off/geofence-review refuses ${seat.name}`, async () => {
        const { container } = show(REVIEW, seat);
        await screen.findByRole("heading", { name: W.outside });
        expect(container.textContent).not.toContain(geofence.reviewTitle);
      });
    }

    it("#/time-off/geofence-review opens for manager (control)", async () => {
      await show(REVIEW, base("manager"));
      await screen.findByRole("heading", { name: geofence.reviewTitle });
    });
  });
