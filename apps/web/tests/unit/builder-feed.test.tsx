import { cleanup, fireEvent, render, screen, waitFor } from
  "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { DemoProvider, INITIAL, useDemo } from "../../src/demo/state";
import type { Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { datasetsFor } from "../../src/reports/builder/datasets";
import { FeedPage } from "../../src/reports/builder/Feed";
import { WF } from "../../src/reports/builder/words-feed";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

vi.mock("../../src/reports/builder/gate", () => ({
  BuilderGate: (p: { children: React.ReactNode }) => <>{p.children}</>,
}));

afterEach(cleanup);

const AMOUNT = /\d{1,3}(,\d{3})*\.\d{2}/;
const MASK = "••••••";
const HR = { role: "hr" as const, grants: [], hideAmounts: false };

function Arabic(p: { children: React.ReactNode }) {
  const { setLang } = useLocale();
  useEffect(() => { setLang("ar"); return () => setLang("en"); },
    [setLang]);
  return <>{p.children}</>;
}

function Log() {
  const { state } = useDemo();
  return <output aria-label="log">{state.rbuilder.log
    .map((l) => l.text).join("|")}</output>;
}

function show(role: Role, o: { hide?: boolean; ar?: boolean } = {}) {
  const page = <><FeedPage /><Log /></>;
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={o.hide === true}>
            {o.ar === true ? <Arabic>{page}</Arabic> : page}
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

/** The preview text, without the timestamp line (it is not money). */
const preview = (c: HTMLElement): string =>
  (c.querySelector("pre")?.textContent ?? "")
    .replace(/"generatedAt".*\n/, "");

describe("link to BI tools page", () => {
  it("states the contract in words, with no vendor claim", async () => {
    const { container } = show("hr");
    await screen.findByRole("heading", { name: "Link to BI tools" });
    const text = container.textContent ?? "";
    expect(text).toContain("read only");
    expect(text).toContain("Vendor connectors: none is claimed");
    expect(text).toContain("<your-host>");
  });

  it("drops pay columns from the demo feed", async () => {
    const withPay = datasetsFor(HR).find((d) =>
      d.columns.some((c) => c.pay === true));
    expect(withPay).toBeDefined();
    const { container } = show("hr");
    await screen.findByLabelText("Dataset to preview");
    fireEvent.change(screen.getByLabelText("Dataset to preview"),
      { target: { value: withPay!.id } });
    const head = preview(container).split("\r\n")[0]!.split(",");
    for (const c of withPay!.columns.filter((x) => x.pay === true)) {
      expect(head).not.toContain(c.id);
    }
    expect(head.length).toBeGreaterThan(0);
    expect(container.textContent).toContain("Pay columns are not in the feed");
  });

  it("Hide amounts masks the money in the preview", async () => {
    const ds = datasetsFor(HR).find((d) =>
      d.columns.some((c) => c.kind === "money" && c.pay !== true));
    expect(ds).toBeDefined();
    const { container } = show("hr", { hide: true });
    await screen.findByLabelText("Dataset to preview");
    fireEvent.change(screen.getByLabelText("Dataset to preview"),
      { target: { value: ds!.id } });
    await waitFor(() => expect(preview(container)).toContain(MASK));
    expect(preview(container)).not.toMatch(AMOUNT);
    fireEvent.click(screen.getByRole("button", { name: "JSON" }));
    expect(preview(container)).toContain(MASK);
    expect(preview(container)).not.toMatch(AMOUNT);
    expect(screen.getByText(/Amounts are hidden/)).toBeTruthy();
  });

  it("the IT seat sees no money anywhere on the page", async () => {
    const { container } = show("it");
    await screen.findByRole("heading", { name: "Link to BI tools" });
    expect(container.textContent).not.toMatch(AMOUNT);
    expect(preview(container)).not.toMatch(AMOUNT);
  });

  it("adding and revoking a token leaves a log line each", async () => {
    const ds = datasetsFor(HR)[0]!;
    show("hr");
    await screen.findByLabelText("Client name");
    const add = screen.getByRole("button", { name: "Add token" });
    expect((add as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Client name"),
      { target: { value: "Zarqan BI" } });
    fireEvent.click(screen.getByRole("checkbox",
      { name: `Allow ${ds.label.en}` }));
    fireEvent.click(add);
    await screen.findByText("Demo token, not a real credential");
    expect(screen.getByText(/Shown once/)).toBeTruthy();
    // The secret is random: read the one shown, then check it is gone.
    const shown = screen.getByText(/^hrk_demo_[0-9a-f]{64}$/);
    const secret = shown.textContent ?? "";
    fireEvent.click(screen.getByRole("button", { name: "I have copied it" }));
    expect(screen.queryByText(secret)).toBeNull();
    // The secret is not kept: only its last four characters are listed.
    expect(screen.getByText(`…${secret.slice(-4)}`)).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Revoke Zarqan BI" }));
    await waitFor(() => expect(screen.getByRole("status", { name: "log" })
      .textContent).toMatch(/Added the feed token.*Revoked the feed token/));
    expect(screen.queryByRole("button", { name: "Revoke Zarqan BI" }))
      .toBeNull();
  });

  it("every token action has an audit line, never 'approved'", () => {
    const d = buildDemoData();
    const tok = { client: "BI", datasets: ["x"], hint: "p", digest: "0",
      by: "emp-001",
      on: "2026-11-30", revoked: false };
    for (const a of [{ type: "rb-token-add", token: tok },
      { type: "rb-token-revoke", id: "rbt-1" }] as const) {
      const e = auditFor(a, INITIAL, d);
      expect(e).not.toBeNull();
      expect(e!.action).toMatch(/^reports\.builder-token/);
      expect(/approved/i.test(e!.summary)).toBe(false);
    }
  });

  it("reads in Arabic", async () => {
    show("hr", { ar: true });
    await screen.findByRole("heading",
      { name: "الربط بأدوات ذكاء الأعمال" });
    expect(screen.getByLabelText("اسم العميل")).toBeTruthy();
    expect(screen.queryByText("Link to BI tools")).toBeNull();
  });

  it("English and Arabic words share their {placeholders}", () => {
    const holes = (s: string): string[] =>
      [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
    for (const [k, v] of Object.entries(WF)) {
      expect(holes(v.ar), k).toEqual(holes(v.en));
      expect(v.ar.length, k).toBeGreaterThan(0);
    }
  });
});
