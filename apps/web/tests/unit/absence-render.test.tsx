import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Absences } from "../../src/absence/Absences";
import { recordDraft } from "../../src/absence/actions";
import { loadAbsenceFx } from "../../src/absence/load";
import { NotPaidInFull } from "../../src/absence/PayImpact";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeAll(async () => {
  await Promise.all([loadAbsenceFx(), loadTimeSource()]);
}, 60000);
const SLOW = 30000;
const source = buildDemoSource();
const NO_SHOW = "emp-020";

/** Signs in, moves the demo clock past the cut-off, optionally records
 * an unauthorised day for the clerk, then mounts the page. */
function Steps(p: { role: Role; record: boolean; hide: boolean;
  payUnjust?: boolean;
  children: React.ReactNode }) {
  const { dispatch, data, state } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    dispatch({ type: "clock-now", time: "12:00" });
    if (p.payUnjust === true) {
      dispatch({ type: "hrf-paypolicy", by: "x", on: data.people.asOf,
        noAccountPolicy: "hold", cutoffDay: null, payUnjustified: true });
    }
    if (p.record) {
      dispatch({ type: "absence-record", draft: recordDraft(data, state, {
        employeeId: NO_SHOW, kind: "unauthorised",
        startDate: data.people.asOf, endDate: data.people.asOf,
        reason: "No word", fromNoShow: true }) });
    }
    if (p.hide) dispatch({ type: "toggle-amounts" });
    dispatch({ type: "role", role: p.role });
    setReady(true);
  }, [dispatch, data, state, p]);
  return ready ? <>{p.children}</> : null;
}

const show = (ui: React.ReactNode, o: Partial<{ role: Role;
  record: boolean; hide: boolean; payUnjust: boolean }> = {}) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role={o.role ?? "hr"} record={o.record ?? false}
          hide={o.hide ?? false} payUnjust={o.payUnjust ?? false}>
          <Suspense fallback={null}>{ui}</Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("the Absences page", () => {
  it("lists the clerk with the actions, then records sick leave",
    async () => {
      show(<Absences rest={[]} />);
      await waitFor(() => expect(screen.getByRole("heading",
        { name: /Unexplained absence today \(\d/ })).toBeTruthy());
      expect(document.body.textContent).toContain("Record as sick leave");
      expect(document.body.textContent).toContain("Record as " +
        "unauthorised absence");
      expect(document.body.textContent).toContain("Keep open");
      fireEvent.click(screen.getAllByText("Record as sick leave")[0]!);
      expect(document.body.textContent).toContain("medical report");
      fireEvent.click(screen.getAllByText("Save")[0]!);
      await waitFor(() => expect(document.body.textContent)
        .toContain("Proof awaited"));
    }, SLOW);

  it("IT sees nothing; a manager sees no unexplained list", async () => {
    show(<Absences rest={[]} />, { role: "it" });
    await waitFor(() => expect(document.body.textContent)
      .toContain("You cannot open this page."));
    cleanup();
    show(<Absences rest={[]} />, { role: "manager" });
    await waitFor(() => expect(document.body.textContent)
      .toContain("Leave records"));
    expect(document.body.textContent).not.toContain("Unexplained absence");
  }, SLOW);
});

describe("Not paid in full", () => {
  it("shows the person, the reason and the days; the count agrees",
    async () => {
      show(<NotPaidInFull />, { record: true, payUnjust: true });
      await waitFor(() => expect(document.body.textContent)
        .toContain("unauthorised absence, unpaid"));
      const title = screen.getByRole("heading", { level: 3 });
      const n = Number(/\((\d+)\)/.exec(title.textContent ?? "")?.[1]);
      expect(document.querySelectorAll("ul li[data-decide]").length)
        .toBe(n);
    }, SLOW);

  it("Hide amounts masks the difference; IT sees nothing", async () => {
    show(<NotPaidInFull />, { record: true, hide: true,
      payUnjust: true });
    await waitFor(() => expect(document.body.textContent)
      .toContain("unauthorised absence, unpaid"));
    expect(document.body.textContent).not.toMatch(/\d,\d{3}\.\d{2}/);
    cleanup();
    show(<NotPaidInFull />, { record: true, role: "it",
      payUnjust: true });
    await waitFor(() => expect(document.body.textContent).toBe(""));
  }, SLOW);

  it("the reason is HR's and the person's: the General Manager "
    + "sees the name, not the reason", async () => {
    show(<NotPaidInFull />, { record: true, role: "gm" });
    await waitFor(() => expect(document.body.textContent)
      .toContain("shown to HR and to the person only"));
    expect(document.body.textContent).not.toContain("unpaid");
    expect(document.body.textContent).not.toContain("hold");
  }, SLOW);
});
