import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role }
  from "../../src/demo/state";
import { datasetById } from "../../src/reports/builder/datasets";
import { addDays, monthBounds } from
  "../../src/reports/builder/statutory/dates";
import { defOf, fillTemplate, layoutDoc, viewerFrom }
  from "../../src/reports/builder/statutory/fill";
import { allTemplates, FIXED_NOTE, BASE_TEMPLATES }
  from "../../src/reports/builder/statutory/templates";
import { MONEY_MASK } from "../../src/ui/mask";
import { WS } from "../../src/reports/builder/words-statutory";

const BANNED = [/approved by/i, /compliant/i, /certified/i,
  /official form/i, /accepted by/i, /ministry-approved/i, /\bapproved\b/i,
  /endorsed by/i, /government-issued/i, /\bcompliance\b/i];

const data = buildDemoData();
const state = (role: Role, hide: boolean): DemoState =>
  ({ ...INITIAL, role, hideAmounts: hide, seatGrants: [] });

/** Every string the layouts can print, minus the fixed note itself. */
function allText(): string[] {
  const out: string[] = [];
  for (const t of allTemplates()) {
    for (const w of [t.name, t.shows, t.layout.title, ...t.gaps]) {
      out.push(w.en, w.ar);
    }
  }
  for (const w of Object.values(WS)) out.push(w.en, w.ar);
  return out;
}

describe("statutory templates are data over existing datasets", () => {
  it("has ids that are unique", () => {
    const ids = allTemplates().map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(BASE_TEMPLATES.length).toBeGreaterThanOrEqual(8);
  });

  it("resolves every template to a dataset and its columns", () => {
    for (const t of allTemplates()) {
      const ds = datasetById(t.dataset);
      expect(ds, `${t.id} dataset ${t.dataset}`).toBeDefined();
      const cols = new Set(ds!.columns.map((c) => c.id));
      for (const c of t.def.columns) {
        expect(cols.has(c), `${t.id} column ${c}`).toBe(true);
      }
      if (t.def.groupBy !== null) {
        expect(cols.has(t.def.groupBy)).toBe(true);
      }
      if (t.period !== undefined) {
        expect(cols.has(t.period.col)).toBe(true);
      }
      expect(t.name.en.length).toBeGreaterThan(0);
      expect(t.name.ar.length).toBeGreaterThan(0);
    }
  });

  it("has Arabic for every string with the same placeholders", () => {
    const ph = (s: string): string =>
      (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const w of Object.values(WS)) {
      expect(w.ar.length).toBeGreaterThan(0);
      expect(ph(w.ar)).toBe(ph(w.en));
    }
    expect(FIXED_NOTE.ar.length).toBeGreaterThan(0);
  });

  it("claims no approval, certification or acceptance", () => {
    for (const text of allText()) {
      for (const re of BANNED) expect(text).not.toMatch(re);
    }
    expect(FIXED_NOTE.en).toBe("Prepared from your records. Check the " +
      "layout against the form your authority issues before you submit " +
      "anything. This layout is not issued, endorsed or accepted by any " +
      "authority.");
  });

  it("keeps lines of the period to dates without the clock", () => {
    expect(addDays("2026-10-27", 90)).toBe("2027-01-25");
    expect(monthBounds("2026-02")).toEqual({ from: "2026-02-01",
      to: "2026-02-28" });
    const t = allTemplates().find((x) => x.period?.mode === "month")!;
    const d = defOf(t, { month: "2026-10" });
    expect(d.filters.at(-1)).toMatchObject({ op: "between",
      value: "2026-10-01", to: "2026-10-31" });
  });
});

describe("fill masks per seat", () => {
  const roles: Role[] = ["hr", "gm", "manager", "employee", "it"];
  for (const role of roles) {
    for (const hide of [false, true]) {
      it(`${role} with hide ${hide ? "on" : "off"}`, () => {
        const s = state(role, hide);
        const v = viewerFrom(s);
        for (const t of allTemplates()) {
          const res = fillTemplate(t, { data, state: s }, v);
          const pay = datasetById(t.dataset)!.columns
            .filter((c) => c.pay === true).map((c) => c.id);
          const shown = res.columns.filter((c) => pay.includes(c.id));
          if (role !== "hr" && role !== "gm") {
            expect(shown, `${t.id} pay columns dropped`).toEqual([]);
          }
          const hidden = hide || role === "it";
          res.columns.forEach((c, j) => {
            if (c.kind !== "money") return;
            for (const r of res.rows) {
              if (hidden || c.masked) expect(r[j]).toBe(MONEY_MASK);
            }
          });
          // The file agrees with the screen: no unmasked fils.
          const doc = layoutDoc(t, res, "en", { month: null });
          const text = JSON.stringify(doc.sections[0]?.table?.rows,
            (_k, x) => typeof x === "bigint" ? x.toString() : x);
          if (hidden) expect(text).not.toMatch(/"fils"/);
          expect(doc.sections.at(-1)?.kvs?.map((k) => k[0]))
            .toEqual(["Prepared by", "Reviewed by"]);
          expect(doc.sections[1]?.paragraphs).toContain(FIXED_NOTE.en);
        }
      });
    }
  }
});
