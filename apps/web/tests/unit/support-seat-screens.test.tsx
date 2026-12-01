import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { loadPay } from "../../src/pay/load";
import { loadReportsSource } from "../../src/reports/load";
import { Guard } from "../../src/reports/Guard";
import { Audit } from "../../src/reports/screens/Audit";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/**
 * A support seat on the screens it can reach (security review, B1, B3).
 * Each test signs in as a support seat (role employee, supportId set),
 * or as HR for the control that proves the same screen shows the rows.
 */
useFreshStory();
afterEach(cleanup);
beforeAll(async () => {
  await Promise.all([loadPay(), loadTimeSource(), loadReportsSource()]);
}, 60000);

const NOW = Date.parse("2026-12-01T09:00:00Z");

function SignIn(p: { supportId: string | null; children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.supportId === null ? "hr" : "employee",
      meId: null, seatGrants: [], readOnly: false,
      supportId: p.supportId, supportNow: NOW } as never);
    setLang("en");
    setReady(true);
  }, [dispatch, p.supportId, setLang]);
  return ready ? <>{p.children}</> : null;
}

function show(supportId: string | null, node: ReactNode) {
  return render(<LocaleProvider><DemoProvider source={source}>
    <Suspense fallback={null}>
      <SignIn supportId={supportId}>{node}</SignIn>
    </Suspense>
  </DemoProvider></LocaleProvider>);
}

describe("support seat: the HR-only guard refuses it", () => {
  const secret = <p>PAY FIGURES</p>;
  it("refuses a support seat at an HR-or-GM guard", async () => {
    show("sup-1", <Guard>{secret}</Guard>);
    expect(screen.queryByText("PAY FIGURES")).toBeNull();
  });
  it("refuses a support seat at the GM-only guard", async () => {
    show("sup-1", <Guard gmOnly>{secret}</Guard>);
    expect(screen.queryByText("PAY FIGURES")).toBeNull();
  });
  it("opens the same guard for HR (the control)", async () => {
    show(null, <Guard>{secret}</Guard>);
    expect(await screen.findByText("PAY FIGURES")).toBeTruthy();
  });
  it("opens only the page the support route map names", async () => {
    show("sup-1", <Guard supportOk>{secret}</Guard>);
    expect(await screen.findByText("PAY FIGURES")).toBeTruthy();
  });
});

/** The audit rows on screen (FilterList: one li per row, keyed). */
const rows = (): HTMLElement[] => Array.from(
  document.querySelectorAll<HTMLElement>("li[data-key]"));

/** The Area of a row reads "Pay" (its label "Area" is written first, and
 * no other area's name begins with "Pay"). */
const payRows = (): HTMLElement[] => rows().filter((r) =>
  (r.textContent ?? "").includes("AreaPay"));

/** The list header is always drawn once the screen has its data. */
const drawn = () => waitFor(() => {
  expect(document.querySelector("li[aria-hidden]")).not.toBeNull();
});

describe("support seat: the Audit screen has no Pay-group rows", () => {
  it("shows Pay-group rows to HR (the control)", async () => {
    show(null, <Audit />);
    await drawn();
    expect(rows().length).toBeGreaterThan(0);
    expect(payRows().length).toBeGreaterThan(0);
  });
  it("shows no Pay-group row, and no bank or pay-word row, to a support seat",
    async () => {
      show("sup-1", <Audit />);
      await drawn();
      expect(payRows()).toHaveLength(0);
      const words = rows().filter((r) => /\b(bank|iban|salary|payslip|pay)\b/i
        .test(r.textContent ?? ""));
      expect(words).toHaveLength(0);
    });
});
