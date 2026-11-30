import { fils } from "@payroll/engine";
import type { quoteTotals } from "@payroll/engine/crm";
import { money, text, type ExplainStep, type Explanation }
  from "../components/explain";
import type { Say } from "./words";

/** The output of the engine's `quoteTotals`. */
export type Totals = ReturnType<typeof quoteTotals>;

/** Fils as the plain text an amount box starts from ("1250.50"). */
export function filsText(n: number): string {
  if (n === 0) return "";
  const whole = Math.trunc(n / 100);
  return `${whole}.${String(n % 100).padStart(2, "0")}`;
}

/** "1.5" to 1500 (thousandths, at most 3 decimals), else null. */
export function parseQty(s: string): number | null {
  const m = /^(\d{1,9})(?:[.,](\d{1,3}))?$/.exec(s.trim());
  if (m === null) return null;
  const milli = Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0"));
  return milli >= 1 && milli <= 1_000_000_000 ? milli : null;
}

/** "12.5" to 1250 (basis points of the line), 0 to 100 per cent. */
export function parsePct(s: string): number | null {
  if (s.trim() === "") return 0;
  const m = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(s.trim());
  if (m === null) return null;
  const bp = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return bp <= 10_000 ? bp : null;
}

const f = (n: number) => money(fils(BigInt(n)));

/**
 * The four figures of a quotation, each as an explain-drawer entry.
 * Every working adds up: the steps are the engine's own rows.
 */
export function quoteExplain(say: Say, ref: string, t: Totals,
  descs: string[], pct: number): Record<"subtotal" | "discount" | "vat"
  | "total", Explanation> {
  const rule = { text: say("quo.ex.round"), status: "convention" as const,
    statusLabel: null, citation: null };
  const base = (id: string, title: string, summary: string,
    value: number, steps: ExplainStep[], inputs: Explanation["inputs"]):
    Explanation => ({ id: `crm-quote:${ref}:${id}`, title, subject: ref,
    summary, result: { label: title, value: f(value) }, inputs,
    rules: [rule], steps, notComputed: [say("quo.ex.none")],
    scope: say("quo.ex.scope") });
  const line = (i: number, d: string): string => `${i + 1}. ${d}`;
  const sub = say("quo.subtotal");
  const dis = say("quo.discount");
  return {
    subtotal: base("subtotal", say("quo.ex.subtotal", { ref }),
      say("quo.ex.subtotalSum"), t.subtotal,
      [...t.lines.map((l, i): ExplainStep => ({
        text: say("quo.ex.lineOf", { desc: line(i, descs[i] ?? "") }),
        value: f(l.gross), op: "add" })),
      { text: sub, value: f(t.subtotal), op: "total" }], []),
    discount: base("discount", say("quo.ex.discount", { ref }),
      say("quo.ex.discountSum"), t.discount,
      [...t.lines.map((l, i): ExplainStep => ({
        text: say("quo.ex.discOf", { desc: line(i, descs[i] ?? "") }),
        value: f(l.discount), op: "add" })),
      { text: dis, value: f(t.discount), op: "total" }], []),
    vat: base("vat", say("quo.ex.vat", { ref }),
      say("quo.ex.vatSum", { pct }), t.vat,
      [{ text: say("quo.ex.net"), value: f(t.net) },
        { text: say("quo.ex.vatLine", { pct }), value: f(t.vat) }],
      [{ label: say("quo.ex.net"), value: f(t.net),
        from: say("quo.lines") },
      { label: say("quo.vat", { pct }), value: text(`${pct}%`),
        from: say("quo.ex.scope") }]),
    total: base("total", say("quo.ex.total", { ref }),
      say("quo.ex.totalSum"), t.total,
      [{ text: sub, value: f(t.subtotal), op: "add" },
        { text: dis, value: f(t.discount), op: "less" },
        { text: say("quo.vat", { pct }), value: f(t.vat), op: "add" },
        { text: say("quo.total"), value: f(t.total), op: "total" }], []),
  };
}
