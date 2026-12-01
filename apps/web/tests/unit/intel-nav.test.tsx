import { act, cleanup, render, screen, waitFor }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import type { OpsSector } from "../../src/demo/intel-ops-state";
import { DemoProvider, INITIAL, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { IntelView } from "../../src/intel/ops/IntelView";
import { hiddenAreaIds, OPS_MODULES } from "../../src/intel/ops/ops-modules";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor, mayOpen, roleAllows } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { ToastProvider } from "../../src/ui/Toast";
import { start, withSet } from "../helpers/ops";
import { useFreshStory } from "../helpers/story";

useFreshStory();

const source = buildDemoSource();

function Set(p: { sector: OpsSector; rest: string[] }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "ops-set", patch: { sector: p.sector } });
    setReady(true);
  }, [dispatch, p.sector]);
  return ready ? <IntelView rest={p.rest} /> : null;
}

const show = (sector: OpsSector, rest: string[] = []) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider><Set sector={sector} rest={rest} /></ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

const links = (): string[] => screen.getAllByRole("link").map((a) =>
  a.getAttribute("href") ?? "");

describe("a module that is off leaves no entry and no page", () => {
  // The intel section holds other families too (workforce, governance,
  // people); this pack owns its own areas and its Setup page only.
  const OTHER = new RegExp("^intel\\.(whatif|org-merge|emiratisation|"
    + "pay-equity|fraud|stepup|passport|binder|latency|routing|law|"
    + "gov-settings|exit|knowledge|survey|concerns|decisions|retention|"
    + "pulse|room|esg|alumni|culture-settings|settings)");
  const ids = ALL_AREAS.filter((a) => a.id.startsWith("intel.")
    && !OTHER.test(a.id)).map((a) => a.id);
  it("every area of the pack belongs to a module or to Setup", () => {
    const owned = new globalThis.Set(OPS_MODULES.flatMap((m) => [...m.areas]));
    for (const id of ids) {
      expect(owned.has(id) || id === "intel.ops-settings", id).toBe(true);
    }
    for (const a of owned) expect(ids, a).toContain(a);
  });
  it("hides a bank's PPE and housing from nav, search and the guard", () => {
    const bank = start("hr");
    const seat = seatOf(bank);
    const open = areasFor(seat).map((a) => a.id);
    expect(open).toContain("intel.bus-factor");
    expect(open).not.toContain("intel.ppe");
    expect(open).not.toContain("intel.housing");
    // The guard lets the route through so the page can say "not on".
    expect(mayOpen(seat, { section: "intel", rest: ["ppe"] })).toBe(true);
    const it = seatOf({ ...bank, role: "it" });
    expect(mayOpen(it, { section: "intel", rest: ["contractors"] }))
      .toBe(false);
    const sme = seatOf(withSet(bank, { sector: "sme" }));
    expect(areasFor(sme).map((a) => a.id)).toEqual(expect.arrayContaining([
      "intel.ppe", "intel.housing"]));
    expect(mayOpen(sme, { section: "intel", rest: ["ppe"] })).toBe(true);
  });
  it("hides every area of a module HR switches off", () => {
    const off = withSet(start("hr"), { on: { "roll-call": false,
      skills: false } });
    const open = areasFor(seatOf(off)).map((a) => a.id);
    for (const id of ["intel.roll-call", "intel.my-roll-call",
      "intel.skills", "intel.my-skills"]) expect(open).not.toContain(id);
    expect(hiddenAreaIds(off.ops.settings)).toContain("intel.skills");
    const a = ALL_AREAS.find((x) => x.id === "intel.skills")!;
    expect(roleAllows(a, seatOf(off))).toBe(false);
  });
  it("leaves the IT manager none of the people-insight areas", () => {
    const it = areasFor(seatOf({ ...withSet(start("it"), { sector: "sme" }) }))
      .map((a) => a.id).filter((id) => id.startsWith("intel."));
    expect(it).toEqual(["intel.roll-call"]);
  });
  it("starts the real tenant with the gated modules off", () => {
    const real = withSet(start("hr"), { demo: false });
    const open = areasFor(seatOf(real)).map((a) => a.id);
    expect(open).toContain("intel.clash");
    expect(open).toContain("intel.bus-factor");
    expect(open).not.toContain("intel.skills");
    expect(open).not.toContain("intel.contractors");
  });
  it("keeps INITIAL on the demo company", () => {
    expect(INITIAL.ops.settings.demo).toBe(true);
    expect(INITIAL.ops.settings.sector).toBe("bank");
  });
});

describe("three tenants render cleanly", () => {
  afterEach(cleanup);
  // The ops page reads the time data with use(); let that chunk arrive
  // before the first render so the heading is not waiting on a load.
  beforeAll(async () => {
    await act(async () => { await loadTimeSource(); });
  });
  it("a bank shows its modules and no kit or housing link", async () => {
    show("bank");
    await screen.findByRole("heading", { name: "Insight and operations",
      level: 1 });
    const hrefs = links();
    expect(hrefs).toContain("#/intel/bus-factor");
    expect(hrefs).not.toContain("#/intel/ppe");
    expect(hrefs).not.toContain("#/intel/housing");
  });
  it("an insurer matches a bank", async () => {
    show("insurer");
    await screen.findByRole("heading", { name: "Insight and operations",
      level: 1 });
    expect(links()).not.toContain("#/intel/ppe");
    expect(links()).toContain("#/intel/clash");
  });
  it("a field business shows kit and housing, every link is a page",
    async () => {
      show("sme");
      await waitFor(() => expect(links()).toContain("#/intel/ppe"));
      const hrefs = links().filter((h) => h.startsWith("#/intel/"));
      expect(hrefs).toContain("#/intel/housing");
      expect(new globalThis.Set(hrefs).size).toBe(hrefs.length);
    });
  it("a bank's kit route says it is not on, and where to switch it",
    async () => {
      show("bank", ["ppe"]);
      expect(await screen.findByRole("heading", { level: 1,
        name: "PPE and uniform is not on for your company" })).toBeTruthy();
      expect(screen.getByRole("link", { name: "Open the switches" })
        .getAttribute("href")).toBe("#/intel/ops-settings");
    });
});
