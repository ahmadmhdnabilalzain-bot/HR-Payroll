import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { hrefOf } from "../../src/demo/route";
import { INITIAL, type Role } from "../../src/demo/state";
import { areasFor, routeOf } from "../../src/nav/registry";
import { askContextOf } from "../../src/reports/ask/useAsk";
import { interpret } from "../../src/reports/ask/interpret";
import { namesPage, ranked, type Command } from "../../src/shell/commands";
import { groupsFor } from "../../src/shell/scope";

const data = buildDemoData();
const ROLES: Role[] = ["hr", "gm", "manager", "it", "employee"];
const fold = (x: string): string => x.toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** The "go" rows the palette builds from the registry (commands.ts). */
function goRows(role: Role, lang: "en" | "ar" = "en"):
  { rows: Command[]; hrefs: Map<string, string> } {
  const state = { ...INITIAL, role };
  const hrefs = new Map<string, string>();
  const rows = areasFor(role).map((a): Command => {
    const r = routeOf(a, { data, state });
    const href = hrefOf(r.section, ...(r.rest ?? []));
    hrefs.set(a.id, href);
    return { id: `go:${a.id}`, group: "go", label: a.label[lang], hint: "",
      icon: "file", keywords: `go open ${a.label.en} ${a.label.ar} ` +
        `${a.keywords ?? ""}`, href, run: () => undefined };
  });
  return { rows, hrefs };
}

describe("search: a page's name opens that page first", () => {
  it.each(ROLES)("%s: every title, and its two-word form", (role) => {
    const { rows } = goRows(role);
    const bad: string[] = [];
    for (const c of rows) {
      const title = fold(c.label);
      const twins = rows.filter((x) => fold(x.label) === title);
      const first = ranked(rows, c.label)[0];
      if (first === undefined || fold(first.label) !== title) {
        bad.push(`${c.label} -> ${first?.label}`);
      } else if (twins.length === 1 && first.href !== c.href) {
        bad.push(`${c.label} -> ${first.href}`);
      }
      if (!namesPage(rows, c.label)) bad.push(`${c.label}: not a name`);
      const two = title.split(" ").slice(0, 2).join(" ");
      if (title.split(" ").length > 2) {
        const f2 = ranked(rows, two)[0];
        if (f2 === undefined || !fold(f2.label).startsWith(two)) {
          bad.push(`${two} -> ${f2?.label}`);
        }
        if (!namesPage(rows, two)) bad.push(`${two}: not a name`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("Arabic titles open their own page first too", () => {
    const { rows } = goRows("hr", "ar");
    const bad: string[] = [];
    for (const c of rows) {
      const title = fold(c.label);
      const twins = rows.filter((x) => fold(x.label) === title);
      const first = ranked(rows, c.label)[0];
      if (first === undefined || fold(first.label) !== title ||
        (twins.length === 1 && first.href !== c.href)) {
        bad.push(`${c.label} -> ${first?.label}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("the pages come before the answer when the words name one", () => {
    expect(groupsFor("all", "trial balance", false, true)[0]).toBe("go");
    expect(groupsFor("all", "trial balance", true, true)[0]).toBe("go");
    expect(groupsFor("all", "trial balance")[0]).toBe("answer");
  });

  it("names from the Deal Kit open their own page on Return", () => {
    const { rows } = goRows("hr");
    const want: Record<string, string> = {
      "trial balance": "#/ledger/trial", "vat return": "#/taxreturns/vat",
      "stock valuation": "#/stock/valuation",
      "website insights": "#/insights/website",
      "bank reconciliation": "#/pay-run/recon",
      "supplier bills": "#/payables/bills", "low stock": "#/stock/low",
      pipeline: "#/crm/pipeline" };
    for (const [q, href] of Object.entries(want)) {
      expect(ranked(rows, q)[0]?.href, q).toBe(href);
    }
  });
});

describe("search: an answer lands on the report's own page", () => {
  it.each(["hr", "gm"] as const)("%s", (role) => {
    const state = { ...INITIAL, role };
    const ctx = askContextOf(data, state);
    for (const t of ctx.reports) {
      const a = interpret(t.label, ctx);
      if (a.kind !== "match") continue;
      const own = [a.target.section ?? "reports", ...a.target.rest];
      expect([a.section, ...a.rest].slice(0, own.length), t.label)
        .toEqual(own);
    }
    const a = interpret("trial balance", ctx);
    if (a.kind === "match" && a.target.id === "ledger.trial") {
      expect(hrefOf(a.section, ...a.rest)).toBe("#/ledger/trial");
    }
  });
});
