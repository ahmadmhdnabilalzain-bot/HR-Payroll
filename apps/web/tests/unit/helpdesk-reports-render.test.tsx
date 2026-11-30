import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { HelpdeskView } from "../../src/helpdesk/HelpdeskView";
import { figures } from "../../src/helpdesk/overview-data";
import { REPORT_IDS, satisfaction } from "../../src/helpdesk/report-data";
import { useDesk, type Desk } from "../../src/helpdesk/useDesk";
import { AR, EN } from "../../src/helpdesk/words";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

const saved = vi.hoisted(() => ({ calls: [] as [string, string][] }));
vi.mock("../../src/lib/download", () => ({
  downloadText: (name: string, body: string) => {
    saved.calls.push([name, body]);
  },
  downloadBytes: () => undefined }));

useFreshStory();
afterEach(() => { cleanup(); saved.calls.length = 0; });

interface Opt { role?: Role; grants?: string[]; ar?: boolean;
  readOnly?: boolean }

function Seat(p: Opt & { children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role ?? "hr", meId: null,
      seatGrants: p.grants ?? [], readOnly: p.readOnly ?? false } as never);
    setLang(p.ar === true ? "ar" : "en");
    setReady(true);
  }, [dispatch, p.role, p.grants, p.ar, p.readOnly, setLang]);
  return ready ? <>{p.children}</> : null;
}

function show(rest: string[], o: Opt = {}, probe?: (d: Desk) => void) {
  function Probe() {
    const d = useDesk();
    probe?.(d);
    return null;
  }
  return render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <Seat {...o}><Probe /><HelpdeskView rest={rest} /></Seat>
    </ToastProvider></DemoProvider></LocaleProvider>);
}

const h1 = async (name?: string | RegExp) => screen.findByRole("heading",
  { level: 1, ...(name === undefined ? {} : { name }) });

const RAW = /\b(ov|rep|core)\.[a-z]/;

describe("Overview", () => {
  it("shows tiles that are links, with the report-data numbers",
    async () => {
      let desk: Desk | null = null;
      const { container } = show([], {}, (d) => { desk = d; });
      await h1(EN["core.title"]);
      const x = figures(desk!.w, desk!.settings, desk!.now, desk!.me,
        desk!.sees);
      const tiles: [string, number][] = [[EN["ov.t.open"], x.open.length],
        [EN["core.unassigned"], x.unassigned.length],
        [EN["ov.t.mine"], x.mine.length],
        [EN["core.sla.warning"], x.warning.length],
        [EN["core.sla.breached"], x.late.length],
        [EN["core.st.pending"], x.waiting.length],
        [EN["ov.t.resolved"], x.resolved.length]];
      expect(x.open.length).toBeGreaterThan(0);
      for (const [label, n] of tiles) {
        const li = screen.getAllByRole("link", { name: label })
          .map((a) => a.closest("li")!).find((l) =>
            l.className.includes("tile"))!;
        expect(li.querySelector("a")!.getAttribute("href")).toBe(
          "#/helpdesk/tickets");
        expect(li.textContent).toMatch(new RegExp(`^${label}${n}`));
      }
      const sat = screen.getByRole("link", { name: EN["ov.t.sat"] });
      expect(sat.getAttribute("href")).toBe(
        "#/helpdesk/reports/satisfaction");
      expect(sat.closest("li")!.textContent).toContain("3.7");
      expect(container.querySelectorAll("h1").length).toBe(1);
    });

  it("lists the queues as links, how it works, and the honest note",
    async () => {
      show([]);
      await h1();
      const q = screen.getByRole("link", { name: "Customer service" });
      expect(q.getAttribute("href")).toBe(
        "#/helpdesk/tickets/queue/q-s1");
      expect(within(screen.getByRole("region",
        { name: EN["ov.q.title"] })).getAllByRole("row").length)
        .toBeGreaterThan(2);
      expect(screen.getAllByRole("listitem").length).toBeGreaterThan(8);
      expect(screen.getByText(EN["ov.how.1"])).toBeTruthy();
      expect(screen.getByText(EN["core.honest"])).toBeTruthy();
      expect(screen.getByRole("link", { name: EN["core.tab.my"],
        hidden: false }).getAttribute("href")).toBeTruthy();
      expect(document.querySelector('a[href="#/helpdesk/my"]'))
        .toBeTruthy();
    });

  it("a figure opens the tickets it counts", async () => {
    const { container } = show([]);
    await h1();
    fireEvent.click(container.querySelector(
      '[data-explain-src="hd-ov-open"]')!);
    const dlg = await screen.findByRole("dialog");
    expect(within(dlg).getAllByText(/HD-00/).length).toBeGreaterThan(0);
  });

  it("the IT seat sees staff-only numbers", async () => {
    let desk: Desk | null = null;
    show([], { role: "it" }, (d) => { desk = d; });
    await h1();
    expect(desk!.access).toBe("it");
    const staff = figures(desk!.w, desk!.settings, desk!.now, desk!.me,
      (t) => t.kind === "staff");
    const all = figures(desk!.w, desk!.settings, desk!.now, desk!.me,
      () => true);
    expect(staff.open.length).toBeLessThan(all.open.length);
    const li = screen.getByRole("link", { name: EN["ov.t.open"] })
      .closest("li")!;
    expect(li.textContent).toMatch(new RegExp(`^${EN["ov.t.open"]}` +
      `${staff.open.length}`));
    expect(screen.queryByRole("link", { name: "Customer service" }))
      .toBeNull();
    expect(screen.getByRole("link", { name: "IT help" })).toBeTruthy();
  });

  it("a requester seat gets the not-available page", async () => {
    show(["reports"], { role: "employee" });
    await h1(EN["core.na.title"]);
    cleanup();
    show([], { role: "employee" });
    await h1(EN["core.na.title"]);
  });

  it("reads in Arabic with no raw keys", async () => {
    const { container } = show([], { ar: true });
    await h1(AR["core.title"]);
    expect(container.textContent).not.toMatch(RAW);
    expect(screen.getByText(AR["ov.how.1"])).toBeTruthy();
  });
});

describe("Reports home", () => {
  it("lists the five reports as links with a question each", async () => {
    show(["reports"]);
    await h1(EN["rep.title"]);
    const names = ["rep.backlog.name", "rep.sla.name", "rep.first.name",
      "rep.sat.name", "rep.work.name"] as const;
    REPORT_IDS.forEach((id, i) => {
      const a = screen.getByRole("link", {
        name: new RegExp(EN[names[i]!]) });
      expect(a.getAttribute("href")).toBe(`#/helpdesk/reports/${id}`);
      expect(a.textContent).toContain(EN[`rep.q.${id}` as const]);
    });
  });
});

const NAMES: Record<string, "rep.backlog.name" | "rep.sla.name" |
  "rep.first.name" | "rep.sat.name" | "rep.work.name"> = {
  backlog: "rep.backlog.name", sla: "rep.sla.name",
  "first-response": "rep.first.name", satisfaction: "rep.sat.name",
  workload: "rep.work.name" };

describe("each report page", () => {
  for (const id of REPORT_IDS) {
    for (const ar of [false, true]) {
      it(`${id} renders in ${ar ? "Arabic" : "English"}`, async () => {
        const words = ar ? AR : EN;
        const { container } = show(["reports", id], { ar });
        await h1(words[NAMES[id]!]);
        expect(container.querySelectorAll("h1").length).toBe(1);
        expect(container.querySelector("table")).toBeTruthy();
        expect(container.querySelector("tbody tr")).toBeTruthy();
        expect(container.textContent).not.toMatch(RAW);
        expect(container.querySelector("[data-explain-src]")).toBeTruthy();
        expect(screen.getByRole("button", { name: words["rep.csv"] }))
          .toBeTruthy();
        expect(screen.getByRole("button", { name: words["rep.pdf"] }))
          .toBeTruthy();
        expect(screen.getByText(words["rep.note"])).toBeTruthy();
      });
    }
  }

  it("an unknown report says so", async () => {
    show(["reports", "nope"]);
    await h1(EN["rep.title"]);
    expect(screen.getByText(EN["rep.unknown"])).toBeTruthy();
  });

  it("the SLA rule is stated and shares show a plain denominator",
    async () => {
      const { container } = show(["reports", "sla"]);
      await h1();
      expect(screen.getAllByText(EN["rep.sla.rule"]).length).toBe(1);
      expect(container.textContent).toMatch(/\d+% \(\d+ of \d+\)/);
    });

  it("the first-response rule says nothing is taken off for pauses",
    async () => {
      show(["reports", "first-response"]);
      await h1();
      expect(screen.getByText(EN["rep.first.rule"])).toBeTruthy();
    });

  it("the queue filter narrows the table", async () => {
    show(["reports", "sla"]);
    await h1();
    const sel = screen.getByLabelText(EN["rep.f.queue"]);
    fireEvent.change(sel, { target: { value: "q-s3" } });
    const region = screen.getAllByRole("region",
      { name: EN["rep.sla.byQueue"] })[0]!;
    expect(within(region).queryByText("Customer service")).toBeNull();
    expect(within(region).getByText("IT help")).toBeTruthy();
  });

  it("shows the empty text and never divides by zero", async () => {
    show(["reports", "satisfaction"]);
    await h1();
    fireEvent.change(screen.getByLabelText(EN["rep.f.queue"]),
      { target: { value: "q-s2" } });
    fireEvent.change(screen.getByLabelText(EN["rep.f.kind"]),
      { target: { value: "staff" } });
    expect(screen.getByText(EN["rep.empty"])).toBeTruthy();
  });

  it("satisfaction lists low-score comments linked to the ticket",
    async () => {
      let desk: Desk | null = null;
      show(["reports", "satisfaction"], {}, (d) => { desk = d; });
      await h1();
      const low = satisfaction(desk!.w, { queue: "", kind: "all" }).low;
      expect(low.length).toBe(1);
      const a = document.querySelector(
        `a[href="#/helpdesk/tickets/${low[0]!}"]`);
      expect(a).toBeTruthy();
    });

  it("an explain drawer lists the tickets behind a figure", async () => {
    const { container } = show(["reports", "backlog"]);
    await h1();
    fireEvent.click(container.querySelector("[data-explain-src]")!);
    const dlg = await screen.findByRole("dialog");
    expect(within(dlg).getAllByText(/HD-00/).length).toBeGreaterThan(0);
  });

  it("downloads a CSV with the header and the rows", async () => {
    show(["reports", "workload"]);
    await h1();
    fireEvent.click(screen.getByRole("button", { name: EN["rep.csv"] }));
    expect(saved.calls.length).toBe(1);
    const [name, body] = saved.calls[0]!;
    expect(name).toBe("helpdesk-workload.csv");
    expect(body).toContain([EN["rep.c.person"], EN["rep.c.open"],
      EN["rep.c.week"], EN["rep.c.avgFirst"]].join(","));
    expect(body.split("\r\n").length).toBeGreaterThan(5);
  });

  it("a read seat sees reports", async () => {
    show(["reports", "backlog"], { role: "employee", readOnly: true });
    await h1(EN["rep.backlog.name"]);
  });

  it("the IT seat's report covers staff tickets only", async () => {
    show(["reports", "backlog"], { role: "it" });
    await h1();
    expect(screen.queryByText("Customer service")).toBeNull();
    expect(screen.getAllByText("IT help").length).toBeGreaterThan(0);
    const kind = screen.getByLabelText(EN["rep.f.kind"]);
    expect(within(kind).queryByText(EN["rep.f.kind.customer"])).toBeNull();
  });
});
