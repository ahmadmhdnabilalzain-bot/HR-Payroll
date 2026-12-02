import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { type GrantId, grantOf } from "../../src/nav/seats";
import { SEAT_HOLDERS, seatRole } from "../../src/demo/seats";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Cycles } from "../../src/review360/Cycles";
import { Requests } from "../../src/review360/Requests";
import { wordsFor } from "../../src/review360/words";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";

/**
 * `#/review360/requests` for the eight seat holders the blank-page
 * ratchet names (e2e/blank-pages.spec.ts). Each one gets a stated
 * outcome, never a blank page:
 *  - an employee or a manager with no requests: the standard empty
 *    state, its "why" line, and the explanation of their own result;
 *  - a read-only seat (the auditor) and the IT manager: refused the
 *    page, as Give refuses them (access.ts). This is a security
 *    assertion: a read-only seat sees and answers none of 360.
 */
afterEach(() => cleanup());

const w = wordsFor("en");
const EIGHT = ["emp-026", "emp-027", "emp-002", "emp-024", "emp-031",
  "emp-029", "emp-003", "emp-025"];

/** Signs in as a seat holder (or a persona) before the page mounts. */
function SignedIn(p: { role: Role; meId: string | null;
  grants: readonly GrantId[]; readOnly: boolean; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: p.meId,
      grants: p.grants, readOnly: p.readOnly });
    setReady(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ready ? <>{p.children}</> : null;
}

function requestsAs(p: { role: Role; meId: string | null;
  grants: readonly GrantId[]; readOnly: boolean }) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <SignedIn {...p}><Requests /></SignedIn>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const holder = (id: string): (typeof SEAT_HOLDERS)[number] => {
  const h = SEAT_HOLDERS.find((x) => x.id === id);
  if (h === undefined) throw new Error(`no seat holder ${id}`);
  return h;
};

describe("the requests page is never blank for a seat holder", () => {
  for (const id of EIGHT) {
    const h = holder(id);
    const readOnly = h.grants.some((g) => grantOf(g).readOnly === true);
    it(`${id} (${h.grants.join(", ")}) gets the stated outcome`, () => {
      const role = seatRole(h.grants);
      const { container } = requestsAs({ role, meId: id,
        grants: h.grants, readOnly });
      if (readOnly) {
        // Security: a read-only seat is refused the page, not shown it.
        expect(screen.queryByText(w.reqNone)).toBeNull();
        expect(container.textContent).toMatch(
          /This page is for|outside your view/);
        return;
      }
      expect(screen.getByText(w.reqNone)).toBeTruthy();
      expect(screen.getByText(w.reqWhy)).toBeTruthy();
      expect(screen.getByText(w.reqHow)).toBeTruthy();
    });
  }

  it("the IT manager is refused the page, as Give refuses them", () => {
    const { container } = requestsAs({ role: "it", meId: null,
      grants: [], readOnly: false });
    expect(screen.queryByText(w.reqNone)).toBeNull();
    expect(container.textContent).toMatch(
      /This page is for|outside your view/);
  });
});

describe("the cycles page is never blank for a manager with no team", () => {
  // A branch manager leads no one in the seeded cycle: the page holds
  // the empty state and its explanation, never a bare line.
  for (const id of ["emp-003", "emp-004"]) {
    it(`${id} (branch manager) sees the cycles empty state`, () => {
      const h = holder(id);
      render(
        <LocaleProvider>
          <DemoProvider source={source}>
            <ToastProvider>
              <SignedIn role="manager" meId={id} grants={h.grants}
                readOnly={false}><Cycles /></SignedIn>
            </ToastProvider>
          </DemoProvider>
        </LocaleProvider>);
      expect(screen.getByText(w.none)).toBeTruthy();
      expect(screen.getByText(w.cyclesWhy)).toBeTruthy();
      expect(screen.getByText(w.cyclesHow)).toBeTruthy();
    });
  }
});
