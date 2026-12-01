// @vitest-environment jsdom
import { fils } from "@payroll/engine";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, type ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { loadDemoSource } from "../../src/demo/data/load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { CaseRecord } from "../../src/pro/CaseRecord";
import { ProPortal } from "../../src/pro/ProPortal";
import { expiryFeed } from "../../src/people/expiry/model";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { findMoney } from "../../src/ui/moneyScan";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

let source: Awaited<ReturnType<typeof loadDemoSource>>;
beforeAll(async () => {
  [source] = await Promise.all([loadDemoSource(), loadRunSource()]);
});
afterEach(cleanup);

/** Shares a paper and attaches a quotation, then shows `children`. */
function Seed(p: { role: Role; hide: boolean; children(token: string,
  id: string): ReactNode }) {
  const { data, state, dispatch } = useDemo();
  const row = expiryFeed(data, state).find((r) =>
    r.kind === "residence-visa" && r.bucket !== "later" &&
    !state.proCases.some((x) => x.rowId === r.id))!;
  const c = state.proCases.find((x) => x.id === "pc-1");
  useEffect(() => {
    dispatch({ type: "role", role: "hr" });
    const seq = 1;
    dispatch({ type: "pro-share", draft: { seq,
      token: data.pro.token(row.id, seq), ref: data.pro.reference(seq),
      rowId: row.id, pro: data.pro.directory[0]!,
      sharedBy: data.people.personas().hrId, sharedRole: "hr",
      sharedOn: data.expiry.asOf, note: "", deadline: "2026-11-03",
      urgency: "high", requestType: "Residence visa renewal" } });
    dispatch({ type: "pro-quote", quote: { caseId: "pc-1",
      kind: "quotation", days: 5, fees: { government: fils(123456n),
        service: fils(0n), typing: fils(0n) }, total: fils(123456n),
      description: "Fees of AED 450.00 for typing", validUntil: "2026-11-26",
      fileName: "q.pdf", fileSize: "1 kB", who: "PRO",
      on: data.expiry.asOf } });
    if (p.hide) dispatch({ type: "toggle-amounts" });
    if (p.role !== "hr") dispatch({ type: "role", role: p.role });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return c === undefined ? null : <>{p.children(c.token, c.id)}</>;
}

function shell(ui: ReactNode) {
  return render(
    <LocaleProvider><ThemeProvider><DemoProvider source={source}>
      <ToastProvider>{ui}</ToastProvider>
    </DemoProvider></ThemeProvider></LocaleProvider>);
}

describe("what each person sees of the quotation", () => {
  it("shows HR the figure, and masks it when amounts are hidden",
    async () => {
      for (const hide of [false, true]) {
        shell(<Seed role="hr" hide={hide}>
          {(_t, id) => <CaseRecord id={id} />}</Seed>);
        await act(async () => {
          await userEvent.click(await screen.findByRole("tab",
            { name: /Quotation/ }));
        });
        const text = document.body.textContent ?? "";
        if (hide) expect(findMoney(text)).toEqual([]);
        else expect(text).toContain("1,234.56");
        cleanup();
      }
    });

  it("lets the GM read the case but not act on it", async () => {
    shell(<Seed role="gm" hide={false}>
      {(_t, id) => <CaseRecord id={id} />}</Seed>);
    expect(await screen.findByText("HR is handling this case."))
      .toBeTruthy();
    await act(async () => {
      await userEvent.click(await screen.findByRole("tab",
        { name: /Quotation/ }));
    });
    expect(screen.queryByRole("button", { name: /Sign off/ })).toBeNull();
    expect(screen.queryByText(/Open as the PRO/)).toBeNull();
  });

  it("shows the PRO his own figure, and masks it when hidden",
    async () => {
      for (const hide of [false, true]) {
        shell(<Seed role="hr" hide={hide}>
          {(t) => <ProPortal rest={[t]} />}</Seed>);
        await screen.findByText(/This link opens only this case/);
        const text = document.body.textContent ?? "";
        if (hide) expect(findMoney(text)).toEqual([]);
        else expect(text).toContain("1,234.56");
        cleanup();
      }
    });

  it("masks the IT manager's view of the portal, inputs included",
    async () => {
      shell(<Seed role="it" hide={false}>
        {(t) => <ProPortal rest={[t]} />}</Seed>);
      await screen.findByText(/This link opens only this case/);
      expect(findMoney(document.body.textContent ?? "")).toEqual([]);
      for (const i of document.querySelectorAll("input[id^=fee-]")) {
        expect((i as HTMLInputElement).readOnly).toBe(true);
        expect(findMoney((i as HTMLInputElement).value)).toEqual([]);
      }
    });

  it("shows the PRO no pay, no bank account and no company menu",
    async () => {
      shell(<Seed role="hr" hide={false}>
        {(t) => <ProPortal rest={[t]} />}</Seed>);
      await screen.findByText(/This link opens only this case/);
      const text = document.body.textContent ?? "";
      expect(text).not.toMatch(/salary|basic pay|allowance|IBAN|AE\d{12}/i);
      expect(text).not.toMatch(/784-\d{4}/);
      expect(screen.queryAllByRole("navigation").filter((n) =>
        n.getAttribute("aria-label") !== "Location")).toEqual([]);
      expect(screen.getByText(/Back to the bank \(demo\)/)).toBeTruthy();
    });

  it("says so, and does not crash, for a link this session lacks",
    async () => {
      shell(<ProPortal rest={["nope"]} />);
      expect(await screen.findByText(/not open here/)).toBeTruthy();
    });
});
