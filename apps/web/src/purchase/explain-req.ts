import { fils, purchaseNet, signOffRoute, type PurchaseRole,
  type QuoteComparison, type RouteRule } from "@payroll/engine";
import { money, text, type ExplainStep, type Explanation }
  from "../components/explain/types";
import type { Fils, Requisition, Rfq } from "./model";
import type { Say } from "./words";

/**
 * The explain drawers of area 2: how a requisition's sign-off route is
 * chosen (amount, band, roles) and why a quote is recommended. Text in
 * the reader's language; amounts as money values, never in a sentence.
 */
const m = (n: Fils) => money(fils(BigInt(n)));

/** The band of the rules that covers an amount (display only: the
 * route itself is always the engine's `signOffRoute`). */
export function bandOf(amount: Fils, centre: string,
  rules: readonly RouteRule[]): { upToFils: number | null } | null {
  const rule = rules.find((r) => r.costCentre === centre) ??
    rules.find((r) => r.costCentre === "*");
  return rule?.tiers.find((t) => t.upToFils === null ||
    amount <= t.upToFils) ?? null;
}

export const rolesText = (say: Say, rs: readonly PurchaseRole[]): string =>
  rs.map((r) => say(`req.role.${r}`)).join(", ");

export function routeExplain(r: Requisition, rules: readonly RouteRule[],
  say: Say, centreName: string): Explanation {
  const nets = r.lines.map((l) => purchaseNet(l.qtyMilli, l.estUnitFils));
  const total = nets.reduce((a, b) => a + b, 0);
  const route = r.state === "draft"
    ? signOffRoute(total, r.costCentre, rules) : r.route;
  const band = bandOf(total, r.costCentre, rules);
  const steps: ExplainStep[] = [
    ...r.lines.map((l, i): ExplainStep => ({ text: say("req.ex.line",
      { n: i + 1, desc: l.description }), value: m(nets[i] ?? 0),
    op: "add" })),
    { text: say("req.ex.total"), value: m(total), op: "total" },
  ];
  if (band !== null) {
    steps.push(band.upToFils === null ? { text: say("req.ex.bandOpen") }
      : { text: say("req.ex.band"), value: m(band.upToFils) });
  }
  steps.push({ text: route.length === 0 ? say("req.ex.none")
    : say("req.ex.roles", { roles: rolesText(say, route) }) });
  return { id: `purchase-route:${r.id}`, title: say("req.ex.title"),
    subject: r.number, summary: say("req.ex.summary"),
    result: { label: say("req.ex.result"), value: text(route.length === 0
      ? say("req.ex.none") : rolesText(say, route)) },
    inputs: [
      { label: say("req.ex.estimate"), value: m(total),
        from: say("req.ex.fromLines") },
      { label: say("req.ex.centre"), value: text(centreName),
        from: say("req.ex.fromReq") }],
    rules: [{ text: say("req.ex.rule"), status: "convention",
      statusLabel: null, citation: say("req.ex.cite") }],
    steps, notComputed: [say("req.ex.vat")], scope: say("req.ex.scope") };
}

export function compareExplain(r: Rfq, c: QuoteComparison, say: Say,
  name: (id: string) => string, day: (iso: string) => string):
  Explanation {
  const ranked = c.quotes.filter((q) => q.rank !== null)
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  const out = c.quotes.filter((q) => q.rank === null);
  const steps: ExplainStep[] = [
    ...ranked.map((q): ExplainStep => ({ text: say("rfq.ex.rank", {
      n: q.rank ?? 0, name: name(q.supplierId), days: q.leadDays }),
    value: m(q.netTotal) })),
    ...out.map((q): ExplainStep => ({ text: say("rfq.ex.out", {
      name: name(q.supplierId), why: say(q.expired ? "rfq.ex.whyExpired"
        : "rfq.ex.whyIncomplete") }) })),
  ];
  if (steps.length === 0) steps.push({ text: say("rfq.cNone") });
  const rec = c.recommendedId;
  return { id: `purchase-quotes:${r.id}`, title: say("rfq.ex.title"),
    subject: r.number, summary: say("rfq.ex.summary"),
    result: { label: say("rfq.ex.result"), value: rec === null
      ? text(say("rfq.ex.none")) : text(name(rec)) },
    inputs: c.quotes.map((q) => ({ label: say("rfq.ex.total",
      { name: name(q.supplierId) }), value: m(q.netTotal),
    from: say("rfq.ex.from", { date: day(r.quotes.find((x) =>
      x.supplierId === q.supplierId)?.on ?? "") }) })),
    rules: [{ text: say("rfq.ex.rule"), status: "convention",
      statusLabel: null, citation: say("rfq.ex.cite") }],
    steps, notComputed: [say("rfq.ex.vat")], scope: say("rfq.ex.scope") };
}
