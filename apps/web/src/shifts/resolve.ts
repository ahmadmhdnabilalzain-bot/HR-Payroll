import type { Resolver } from "../item/types";
import { buildView } from "./model";
import { shiftChangeItem } from "./resolve-change";
import { shiftsHref } from "./route";

/**
 * The item page for a coverage gap, a check on a roster, an open
 * shift with its claims, and a swap. The same page every other item
 * uses: what it is, why it matters, how to fix it in place, who owns
 * it and its history (the audit trail lines filed under its id).
 */
const isoOf = (s: string): string => s;

export const shiftGap: Resolver = (c, id) => {
  const { d, s } = c;
  const v = buildView(d, s.shifts);
  const over = id.startsWith("over:");
  const g = (over ? v.overs : v.gaps).find((x) => x.id === id);
  if (g === undefined) return null;
  const br = d.shifts.branch(g.branchId);
  const day = d.shifts.lib.dayWord(g.date);
  return { type: "shift-gap", id, label: over ? "More people than wanted"
    : "Coverage gap", title: `${g.label}, ${day}`,
  what: `${br.name}. ${d.shifts.lib.gapWords(g, over)}.`,
  why: over ? "Paying more people than the branch wanted costs wages for " +
    "no extra cover; one of them could cover a gap elsewhere."
    : "With fewer people than the branch asked for, customers wait and " +
      "the people on shift work harder or longer.",
  since: null, state: "open", stateWord: over ? "Over" : "Short",
  personId: null, involves: [br.managerId], ownerKey: null,
  ownerId: br.managerId,
  how: over ? ["Look at who is on shift in those hours.",
    "Move one person to a gap, or leave it if the extra is wanted."]
    : ["Open who could fill it: the list is ranked by what still stays " +
      "short, then by extra pay.", "Put one person on it, or make it an " +
      "open shift that people can claim.", "Publish the week again if " +
      "it is already out."],
  fix: { kind: "shift", item: "shift-gap", id },
  record: { href: shiftsHref("coverage", g.branchId,
    d.shifts.lib.mondayOf(g.date)), label: "Open the coverage grid" },
  pay: false, facts: [{ label: "Hours short", value: String(g.hours),
    iso: isoOf(g.date) }] };
};

export const shiftWarning: Resolver = (c, id) => {
  const { d, s } = c;
  const v = buildView(d, s.shifts);
  const w = v.warnings.find((x) => x.id === id);
  if (w === undefined) return null;
  const p = d.shifts.people.find((x) => x.id === w.employeeId)!;
  const br = d.shifts.branch(p.branchId);
  const src = w.rule === null ? `Basis: ${w.basis}.`
    : `Basis: ${w.basis}, ${w.rule.id}, ${w.rule.note} (${w.rule.status}).`;
  return { type: "shift-warning", id, label: "Roster check",
    title: `${p.name}, ${d.shifts.lib.dayWord(w.dates[0]!)}`,
    what: `${w.text} ${src}`,
    why: w.basis === "rule pack" ? "A check reads the rule pack, which " +
      "cites the law. It tells you what it found; it does not say the " +
      "roster is acceptable or not." : w.basis === "company setting"
      ? "This is the company's own limit, not a legal figure."
      : "The person told the roster they cannot work that day.",
    since: null, state: "open", stateWord: "To look at",
    personId: p.id, involves: [p.id, br.managerId], ownerKey: null,
    ownerId: br.managerId,
    how: ["Read what the check found and where it came from.",
      "Change the day in the roster, or keep it if there is a reason.",
      "Checks never block a roster: a person decides."],
    fix: { kind: "shift", item: "shift-warning", id },
    record: { href: shiftsHref("roster", p.branchId,
      d.shifts.lib.mondayOf(w.dates[0]!)), label: "Open the roster" },
    pay: false, facts: [{ label: "Check", value: w.code,
      iso: isoOf(w.dates[0]!) }] };
};

export const shiftClaim: Resolver = (c, id) => {
  const { d, s } = c;
  const v = buildView(d, s.shifts);
  const o = v.opens.find((x) => x.id === id);
  if (o === undefined) return null;
  const br = d.shifts.branch(o.branchId);
  const name = (x: string): string => d.shifts.people.find((p) =>
    p.id === x)?.name ?? x;
  const done = o.filledBy !== null;
  return { type: "shift-claim", id, label: "Open shift",
    title: `${br.name}, ${d.shifts.lib.dayWord(o.date)}`,
    what: `${o.reason}. ${String(o.claims.length)} ` +
      `${o.claims.length === 1 ? "claim or bid" : "claims and bids"}.`,
    why: "A shift nobody holds leaves a gap until someone is signed off " +
      "for it.", since: o.claims[0] === undefined ? null
      : { iso: o.claims[0].on, word: "First asked on" },
    state: done ? "done" : "open", stateWord: done
      ? `Filled by ${name(o.filledBy!)}` : "Open",
    personId: null, involves: [br.managerId, ...o.claims.map((x) =>
      x.employeeId)], ownerKey: null, ownerId: br.managerId,
    how: ["Read each claim with its rule check.",
      "Sign off one; the others are told they were not chosen.",
      "Their roster shows it at once."],
    fix: { kind: "shift", item: "shift-claim", id },
    record: { href: shiftsHref("open", o.branchId), label:
      "Open shifts and swaps" }, pay: false,
    facts: o.claims.map((x) => ({ label: `${x.kind === "bid" ? "Bid" :
      "Claim"} by ${name(x.employeeId)}`, value: x.note || "No note",
    iso: x.on })) };
};

export const shiftSwap: Resolver = (c, id) => {
  const { d, s } = c;
  const v = buildView(d, s.shifts);
  const ch = v.changes.find((x) => x.id === id);
  if (ch !== undefined) return shiftChangeItem(c, ch);
  const w = v.swaps.find((x) => x.id === id);
  if (w === undefined) return null;
  const from = d.shifts.people.find((x) => x.id === w.fromId)!;
  const to = d.shifts.people.find((x) => x.id === w.toId)!;
  const br = d.shifts.branch(from.branchId);
  const done = w.decided !== null;
  return { type: "shift-swap", id, label: "Swap",
    title: `${from.name} and ${to.name}, ${d.shifts.lib.dayWord(w.date)}`,
    what: `${from.name} asked to swap with ${to.name}. ${w.reason}`,
    why: "A swap changes two people's days: rest, hours and pay are " +
      "checked first.", since: { iso: w.on, word: "Asked on" },
    state: done ? "done" : "open", stateWord: !done ? "Waiting"
      : w.decided!.verdict === "sign-off" ? "Signed off" : "Declined",
    personId: from.id, involves: [from.id, to.id, br.managerId],
    ownerKey: null, ownerId: br.managerId,
    how: ["Read the checks under the swap.",
      "Sign off, or decline with a word to the two people."],
    fix: { kind: "shift", item: "shift-swap", id },
    record: { href: shiftsHref("open", from.branchId), label:
      "Open shifts and swaps" }, pay: false,
    facts: [{ label: "Asked", value: w.reason, iso: w.on }] };
};
