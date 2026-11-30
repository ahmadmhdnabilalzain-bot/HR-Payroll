import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildDoc } from "../../src/exitdocs/model";
import { MyDocView } from "../../src/exitdocs/MyDoc";
import { SEED_DOC_ID } from "../../src/exitdocs/seed";
import { CHOICES_DEFAULT } from "../../src/exitdocs/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadPay } from "../../src/pay/load";
import { ToastProvider } from "../../src/ui/Toast";

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
beforeAll(async () => { await loadPay(); }, 60000);

const source = buildDemoSource();
const d0 = source.at({});
const x = buildPayView().settlements[0]!;
const hr = personFor(d0, "hr");
const wage = d0.papers.contractSalary(x.employeeId);
const built = buildDoc({ route: "resignation", noticeDays: 40,
  noticeServedDays: 40, wage, dues: undefined,
  settlement: { gratuity: x.gratuity, leavePay: x.leavePay } });
const ISSUE: Action = { type: "settle-doc-issue", draft: {
  employeeId: x.employeeId, route: "resignation", issuedBy: hr,
  issuedOn: d0.people.asOf, lastDay: x.lastDay, payBy: x.due,
  noticeDays: 40, noticeServedDays: 40, choices: CHOICES_DEFAULT,
  lines: built.lines, total: built.total } };

/** HR issues the document, then the named person signs in and the page
 * mounts: one session, as a person would meet it. */
function Steps(p: { role: Role; meId: string | null; hide?: boolean;
  readOnly?: boolean; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    // The story's seeded document is signed: HR takes the signature
    // back and withdraws it, so a new one waits for the leaver.
    dispatch({ type: "settle-doc-undo", id: SEED_DOC_ID });
    dispatch({ type: "settle-doc-withdraw", id: SEED_DOC_ID });
    dispatch(ISSUE);
    dispatch({ type: "sign-in", role: p.role, meId: p.meId,
      seatGrants: [], readOnly: p.readOnly === true } as never);
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p]);
  return ready ? <>{p.children}</> : null;
}

const show = (p: { role: Role; meId: string | null; hide?: boolean;
  readOnly?: boolean; rest?: string[] }) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role={p.role} meId={p.meId}
          {...(p.hide === true ? { hide: true } : {})}
          {...(p.readOnly === true ? { readOnly: true } : {})}>
          <Suspense fallback={null}>
            <MyDocView rest={p.rest ?? []} /></Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

const other = d0.people.people().find((q) => q.id !== x.employeeId &&
  q.id !== hr)!.id;

describe("the leaver's own settlement page", () => {
  it("shows the leaver their lines and the sign form", async () => {
    show({ role: "employee", meId: x.employeeId });
    await screen.findByRole("heading", { name: "Your settlement document" });
    expect(screen.getAllByText(/191,702\.27/).length).toBeGreaterThan(0);
    expect(screen.getByText("End-of-service gratuity")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign" })).toBeTruthy();
    // HR's tools are not on the leaver's page.
    expect(screen.queryByText("Record the signed copy")).toBeNull();
    expect(screen.queryByText("Notes for HR")).toBeNull();
  });

  it("signs with the typed name and a tick; a wrong name is refused",
    async () => {
      show({ role: "employee", meId: x.employeeId });
      await screen.findByRole("button", { name: "Sign" });
      fireEvent.change(screen.getByLabelText("Your name"),
        { target: { value: "Somebody Else" } });
      fireEvent.click(screen.getByLabelText("I have read this document."));
      fireEvent.click(screen.getByRole("button", { name: "Sign" }));
      expect((await screen.findByRole("alert")).textContent)
        .toContain("Type the name exactly");
      fireEvent.change(screen.getByLabelText("Your name"),
        { target: { value: x.name } });
      fireEvent.click(screen.getByRole("button", { name: "Sign" }));
      await waitFor(() => expect(screen.getAllByRole("status")
        .map((n) => n.textContent).join(" "))
        .toContain(`Signed by ${x.name}`));
    }, 30000);

  it("Hide amounts masks every figure on the page", async () => {
    show({ role: "employee", meId: x.employeeId, hide: true });
    await screen.findByRole("heading", { name: "Your settlement document" });
    expect(document.body.textContent).not.toMatch(/191,702|173,928|17,774/);
    expect(document.body.textContent).toContain("•");
  });

  it("another employee finds no document, and no one's figures", async () => {
    show({ role: "employee", meId: other });
    await screen.findByText(
      "Your settlement document appears here once HR issues it");
    expect(document.body.textContent).not.toMatch(/191,702|173,928/);
    expect(screen.queryByRole("button", { name: "Sign" })).toBeNull();
  });

  it("the line manager, the General manager and HR see only their own",
    async () => {
      for (const role of ["manager", "gm", "hr"] as const) {
        const view = show({ role, meId: null });
        await screen.findByText(
          "Your settlement document appears here once HR issues it");
        expect(document.body.textContent).not.toMatch(/191,702/);
        view.unmount();
      }
    });

  it("the IT manager is turned away and sees no pay", async () => {
    show({ role: "it", meId: null });
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Your settlement document")).toBeNull();
    expect(document.body.textContent).not.toMatch(/191,702|173,928/);
  });

  it("the chairman's read-only board is turned away", async () => {
    show({ role: "gm", meId: null, readOnly: true });
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Your settlement document")).toBeNull();
    expect(document.body.textContent).not.toMatch(/191,702/);
  });

  it("an address with an id in it opens nothing", async () => {
    show({ role: "employee", meId: x.employeeId, rest: [x.employeeId] });
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Your settlement document")).toBeNull();
    expect(document.body.textContent).not.toMatch(/191,702/);
  });
});
