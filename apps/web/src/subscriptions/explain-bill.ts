import { daysBetween, fils, share, spreadRevenue } from "@payroll/engine";
import {
  count,
  money,
  text,
  type Explanation,
  type ExplainStep,
} from "../components/explain/types";
import type { Bill, Contract, Fils, Rec } from "./model";
import type { Say } from "./words";

/**
 * The working behind the figures on the billing, renewal and statement
 * screens, for the explain drawer. Text is in the reader's language;
 * money stays in fils for <Money/>.
 */
const m = (n: Fils) => money(fils(BigInt(n)));

/** A bill's net: the cycle's price less a carried credit used. */
export function netExplain(b: Bill, c: Contract, say: Say): Explanation {
  return { id: `subs-net:${b.id}`, title: say("exb.netTitle"),
    subject: `${c.ref}, ${c.party.name}`,
    summary: say("exb.netSummary", { from: b.from, to: b.to }),
    result: { label: say("bl.net"), value: m(b.net) },
    inputs: [{ label: say("exb.price"), value: m(b.gross),
      from: say("exb.fromPlan", { plan: c.planName }) },
    { label: say("exb.days"), value: count(daysBetween(b.from, b.to),
      say("exb.daysText", { n: daysBetween(b.from, b.to) })),
    from: say("exb.fromDates") }],
    rules: [{ text: say("exb.netRule"), status: "convention",
      statusLabel: null, citation: say("exb.ownRule") }],
    steps: [{ text: say("exb.price"), value: m(b.gross), op: "add" },
      { text: say("exb.credit"), value: m(b.applied), op: "less" },
      { text: say("bl.net"), value: m(b.net), op: "total" }],
    notComputed: [say("exb.notSent")], scope: say("exb.scope") };
}

/** The VAT on a bill: the tax setup's standard rate on the net. */
export function vatExplain(b: Bill, c: Contract, vat: Fils, total: Fils,
  say: Say): Explanation {
  return { id: `subs-vat:${b.id}`, title: say("exb.vatTitle"),
    subject: `${c.ref}, ${c.party.name}`,
    summary: say("exb.vatSummary"),
    result: { label: say("bl.vat"), value: m(vat) },
    inputs: [{ label: say("bl.net"), value: m(b.net),
      from: say("exb.fromBill") },
    { label: say("exb.code"), value: text(c.taxCode),
      from: say("exb.fromPlan", { plan: c.planName }) }],
    rules: [{ text: say("exb.vatRule"), status: "convention",
      statusLabel: null, citation: say("exb.vatCite") }],
    steps: [{ text: say("bl.net"), value: m(b.net), op: "add" },
      { text: say("bl.vat"), value: m(vat), op: "add" },
      { text: say("bl.total"), value: m(total), op: "total" }],
    notComputed: [say("exb.notSent")], scope: say("exb.scope") };
}

/** One month's share of a bill's revenue, by cumulative rounding. */
export function revExplain(b: Bill, r: Pick<Rec, "month" | "amount">,
  c: Contract | undefined, say: Say): Explanation {
  const total = daysBetween(b.from, b.to);
  const parts = spreadRevenue(b.net, b.from, b.to);
  const at = parts.findIndex((x) => x.month === r.month);
  const upTo = parts.slice(0, at + 1).reduce((a, x) => a + x.days, 0);
  const days = parts[at]?.days ?? 0;
  const last = at === parts.length - 1;
  const cum = last ? b.net : share(b.net, upTo, total);
  const before = parts.slice(0, Math.max(0, at))
    .reduce((a, x) => a + x.amount, 0);
  const steps: ExplainStep[] = [
    { text: say("exb.cumTo", { days: upTo, total }), value: m(cum),
      op: "add" },
    { text: say("exb.lessBefore"), value: m(before), op: "less" },
    { text: say("exb.thisMonth", { month: r.month }), value: m(r.amount),
      op: "total" }];
  return { id: `subs-rev:${b.id}:${r.month}`, title: say("exb.revTitle"),
    subject: `${c?.ref ?? ""} ${c?.party.name ?? ""}`.trim(),
    summary: say("exb.revSummary", { month: r.month, days, total }),
    result: { label: say("bl.revAmount"), value: m(r.amount) },
    inputs: [{ label: say("bl.net"), value: m(b.net),
      from: say("exb.fromBill") },
    { label: say("exb.days"), value: count(total,
      say("exb.daysText", { n: total })), from: say("exb.fromDates") }],
    rules: [{ text: say(last ? "exb.revLast" : "exb.revRule"),
      status: "convention", statusLabel: null,
      citation: say("exb.ownRule") }],
    steps, notComputed: [say("exb.revNot")], scope: say("exb.scopeBooks") };
}

/** A customer's balance: billed less received. */
export function balanceExplain(id: string, subject: string, billed: Fils,
  received: Fils, asOf: string, say: Say): Explanation {
  return { id: `subs-bal:${id}`, title: say("exb.balTitle"), subject,
    summary: say("exb.balSummary", { day: asOf }),
    result: { label: say("st.balance"), value: m(billed - received) },
    inputs: [{ label: say("exb.asOf"), value: text(asOf),
      from: say("exb.fromClock") }], rules: [],
    steps: [{ text: say("st.billed"), value: m(billed), op: "add" },
      { text: say("st.received"), value: m(received), op: "less" },
      { text: say("st.balance"), value: m(billed - received),
        op: "total" }],
    notComputed: [say("exb.balNot")], scope: say("exb.scopeBooks") };
}

/** The renewal reminder rule for one contract. */
export function reminderExplain(c: Contract, left: number, days: number,
  open: boolean, say: Say): Explanation {
  return { id: `subs-remind:${c.id}`, title: say("exb.remTitle"),
    subject: `${c.ref}, ${c.party.name}`,
    summary: say(open ? "exb.remOpen" : "exb.remShut", { days }),
    result: { label: say("rn.left"), value: count(left,
      say("rn.leftText", { n: left })) },
    inputs: [{ label: say("rn.end"), value: text(c.endDate),
      from: say("exb.fromContract") },
    { label: say("exb.remDays"), value: count(days,
      say("exb.daysText", { n: days })), from: say("exb.fromTemplate") }],
    rules: [{ text: say("exb.remRule", { days }), status: "convention",
      statusLabel: null, citation: say("exb.ownRule") }],
    steps: [], notComputed: [say("exb.remNot")], scope: say("exb.scope") };
}
