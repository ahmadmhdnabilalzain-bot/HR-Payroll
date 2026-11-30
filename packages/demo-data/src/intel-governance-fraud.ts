import { addDays, daysBetween } from "@payroll/engine";
import { AS_OF, PAY_CALENDAR } from "./calendar";
import { displayDate } from "./display";
import { settingValue } from "./intel-governance-modules";
import type { DemoCompany } from "./types";
import { expiryFeed, PERSON_KINDS } from "./wpe-expiry";
import { salaryFile } from "./workforce";

/**
 * Idea 1 (spec 1): payroll checks. Pure rules over a facts table, plus
 * an overlay of SCENARIO FACTS the demo roster does not carry (phones,
 * the last account change, papers on file, last activity). The roster
 * is never edited. The wording is "needs checking": no rule accuses
 * anyone, and every finding is for a person to review.
 */

export type FraudRule = "shared-iban" | "shared-eid" | "shared-phone" |
  "iban-changed-near-run" | "no-papers-new-joiner" | "dormant-paid";

export interface FraudPerson {
  id: string;
  name: string;
  /** Full values stay inside the rules; findings show masks only. */
  iban: string | null;
  eid: string;
  phone: string | null;
  paid: boolean;
  joinedOn: string;
  papersOnFile: number;
  lastActivityOn: string | null;
  /** Where the last activity date came from. */
  activitySource: string;
  onLeaveSince: string | null;
  ibanChange: { changedOn: string; recordedBy: string;
    secondSignOff: boolean } | null;
}

export interface FraudFacts {
  asOf: string;
  payday: string;
  people: FraudPerson[];
  /** Facts the demo does not hold; the rule exists, nothing is seeded. */
  notHeld: readonly string[];
}

export interface FraudSettings {
  ibanWindowDays: number;
  dormantDays: number;
  newJoinerDays: number;
}

export const fraudSettings = (stored: Readonly<Record<string, number>> = {})
  : FraudSettings => ({
  ibanWindowDays: settingValue("fraud.ibanWindowDays", stored),
  dormantDays: settingValue("fraud.dormantDays", stored),
  newJoinerDays: settingValue("fraud.newJoinerDays", stored) });

/* ---------------------------------------------------------------- *
 * Scenario overlay (FICTIONAL; keyed by employee id)
 * ---------------------------------------------------------------- */

/** "+971 00 555 NNNN": the 00 prefix is not an allocated mobile
 * prefix, so no number here can be a real person's. */
export const fakePhone = (n: number): string =>
  `+971 00 555 ${String(n).padStart(4, "0")}`;

export interface FraudOverlay {
  phones: Record<string, string>;
  /** A person whose account reads as another person's (they share). */
  ibanSameAs: Record<string, string>;
  ibanChange: Record<string, { changedOn: string; recordedBy: string;
    secondSignOff: boolean }>;
  /** Papers the HR file lacks for a person (a count taken off). */
  papersMissing: Record<string, number | "all">;
  activity: Record<string, { lastOn: string; source: string }>;
}

export const FRAUD_OVERLAY: FraudOverlay = {
  // Phones are not in the roster: one fake number per person, with one
  // pair that shares (emp-012 and emp-022).
  phones: Object.fromEntries(Array.from({ length: 31 }, (_, i) =>
    [`emp-${String(i + 1).padStart(3, "0")}`, fakePhone(100 + i)])),
  ibanSameAs: { "emp-025": "emp-020" },
  ibanChange: { "emp-013": { changedOn: addDays(PAY_CALENDAR.payday, -4),
    recordedBy: "emp-029", secondSignOff: false } },
  papersMissing: { "emp-009": "all" },
  activity: { "emp-022": { lastOn: addDays(AS_OF, -67),
    source: "sample access export (not in the roster)" } },
};

FRAUD_OVERLAY.phones["emp-022"] = FRAUD_OVERLAY.phones["emp-012"]!;

/** Facts from the roster and the feeds, with the overlay on top. */
export function buildFraudFacts(c: DemoCompany,
  overlay: FraudOverlay = FRAUD_OVERLAY): FraudFacts {
  const feed = expiryFeed(c);
  const roster = new Map(c.employees.map((e) => [e.id, e]));
  const paidIds = new Set(c.payRun.payslips.map((p) => p.employeeId));
  const people = c.employees.filter((e) => paidIds.has(e.id))
    .map((e): FraudPerson => {
      const rows = feed.filter((r) => r.employeeId === e.id &&
        PERSON_KINDS.includes(r.kind)).length;
      const gap = overlay.papersMissing[e.id];
      const papers = gap === "all" ? 0
        : Math.max(0, rows - (gap ?? 0));
      const days = c.attendance.filter((a) => a.employeeId === e.id &&
        a.status === "present").map((a) => a.date).sort();
      const seenOn = overlay.activity[e.id];
      const att = days.at(-1) ?? null;
      const last = seenOn !== undefined ? seenOn.lastOn : att;
      const approved = c.leaveRequests.filter((r) => r.employeeId === e.id
        && r.status === "approved" && r.startDate <= AS_OF &&
        r.endDate >= addDays(AS_OF, -90));
      return { id: e.id, name: e.fullName,
        iban: roster.get(overlay.ibanSameAs[e.id] ?? e.id)?.iban?.value ??
          null, eid: e.emiratesId.value,
        phone: overlay.phones[e.id] ?? null, paid: true,
        joinedOn: e.joiningDate, papersOnFile: papers,
        lastActivityOn: last,
        activitySource: seenOn?.source ?? "attendance records",
        onLeaveSince: approved.map((r) => r.startDate).sort()[0] ?? null,
        ibanChange: overlay.ibanChange[e.id] ?? null };
    });
  return { asOf: c.asOf, payday: PAY_CALENDAR.payday, people,
    notHeld: ["Device identifiers", "Network addresses",
      "Sign-in sessions"] };
}

/* ---------------------------------------------------------------- *
 * Rules
 * ---------------------------------------------------------------- */

export type FraudTier = "first" | "soon" | "look";

export interface FraudFinding {
  /** Stable: rule and the people, sorted. */
  id: string;
  /** Short code for the trail and the page: "PC-1a2b". */
  ref: string;
  rule: FraudRule;
  title: string;
  rank: number;
  tier: FraudTier;
  people: string[];
  basis: string[];
  /** Where the facts came from, in words. */
  facts: string;
}

export const FRAUD_WEIGHT: Record<FraudRule, number> = {
  "shared-eid": 95, "shared-iban": 90, "iban-changed-near-run": 80,
  "dormant-paid": 70, "no-papers-new-joiner": 60, "shared-phone": 40 };

export const FRAUD_TIER_WORD: Record<FraudTier, string> = {
  first: "Check first", soon: "Check soon", look: "Worth a look" };

export const tierOf = (rank: number): FraudTier =>
  rank >= 80 ? "first" : rank >= 60 ? "soon" : "look";

const tail = (v: string): string => v.slice(-4);

/** A short stable code from a string (not a security hash). */
function shortRef(id: string): string {
  let h = 5381;
  for (const ch of id) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return `PC-${h.toString(16).padStart(8, "0").slice(0, 4)}`;
}

function make(rule: FraudRule, title: string, people: string[],
  basis: string[], facts: string): FraudFinding {
  const ids = [...people].sort();
  const id = `${rule}.${ids.join(".")}`;
  const rank = FRAUD_WEIGHT[rule];
  return { id, ref: shortRef(id), rule, title, rank, tier: tierOf(rank),
    people: ids, basis, facts };
}

function groups(people: readonly FraudPerson[],
  key: (p: FraudPerson) => string | null): FraudPerson[][] {
  const by = new Map<string, FraudPerson[]>();
  for (const p of people) {
    const k = key(p);
    if (k === null || k === "") continue;
    by.set(k, [...(by.get(k) ?? []), p]);
  }
  return [...by.values()].filter((g) => g.length > 1);
}

/**
 * Every finding the rules raise, ranked (highest first, then id). A
 * person with more than one signal gains 5 per extra signal. Two rules
 * on one pair are two findings, never merged into an accusation.
 */
export function fraudFindings(facts: FraudFacts,
  s: FraudSettings = fraudSettings()): FraudFinding[] {
  const out: FraudFinding[] = [];
  const day = (iso: string): string => displayDate(iso);
  for (const g of groups(facts.people, (p) => p.iban)) {
    out.push(make("shared-iban", "Two people are paid to one account",
      g.map((p) => p.id), [`${g.length} people share an account ending ` +
        `${tail(g[0]!.iban!)}.`, ...g.map((p) => `${p.name} joined ` +
        `${day(p.joinedOn)}.`)], `The ${salaryFile()} and the roster.`));
  }
  for (const g of groups(facts.people, (p) => p.eid)) {
    out.push(make("shared-eid", "Two people hold one Emirates ID number",
      g.map((p) => p.id), [`${g.length} records carry an ID number ` +
        "ending " + tail(g[0]!.eid) + "."], "The roster."));
  }
  for (const g of groups(facts.people, (p) => p.phone)) {
    out.push(make("shared-phone", "Two people list the same phone",
      g.map((p) => p.id), [`${g.length} people list the number ` +
        `ending ${tail(g[0]!.phone!)}.`,
      "Family members can share a phone: this may be fine."],
    "Contact details (sample numbers in this demo)."));
  }
  for (const p of facts.people) {
    const ch = p.ibanChange;
    if (ch !== null) {
      const n = daysBetween(ch.changedOn, facts.payday);
      if (n >= 0 && n <= s.ibanWindowDays && !ch.secondSignOff) {
        out.push(make("iban-changed-near-run",
          "A bank account changed shortly before pay day", [p.id],
          [`Changed on ${day(ch.changedOn)}, ${n} days before pay day ` +
            `(the window is ${s.ibanWindowDays}).`,
          "Recorded by one person; no second sign-off is on file."],
          "The account change record (sample in this demo)."));
      }
    }
    const age = daysBetween(p.joinedOn, facts.asOf);
    if (age >= 0 && age <= s.newJoinerDays && p.papersOnFile === 0) {
      out.push(make("no-papers-new-joiner",
        "Paid in this run with no papers on file", [p.id],
        [`Joined ${day(p.joinedOn)}, ${age} days ago.`,
          "Residence, labour card and ID papers are not on file."],
        "The papers feed (sample gap in this demo)."));
    }
    if (p.lastActivityOn !== null && p.onLeaveSince === null) {
      const idle = daysBetween(p.lastActivityOn, facts.asOf);
      if (idle >= s.dormantDays) {
        out.push(make("dormant-paid", "Paid with no recent activity",
          [p.id], [`Last activity ${day(p.lastActivityOn)}, ${idle} days ` +
            `ago (the limit is ${s.dormantDays}).`,
          "Approved leave does not cover the gap."],
        `Activity from the ${p.activitySource}.`));
      }
    }
  }
  const signals = new Map<string, number>();
  for (const f of out) {
    for (const id of f.people) signals.set(id, (signals.get(id) ?? 0) + 1);
  }
  return out.map((f) => {
    const extra = Math.max(...f.people.map((id) =>
      (signals.get(id) ?? 1) - 1));
    const rank = Math.min(100, FRAUD_WEIGHT[f.rule] + 5 * extra);
    return { ...f, rank, tier: tierOf(rank) };
  }).sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));
}

export const FRAUD_NOTE = "Each line says what to check, not what " +
  "happened. There are often ordinary reasons. Nothing here changes pay.";

export type FraudOutcome = "explained" | "corrected" | "passed-up" |
  "more-evidence";

export const FRAUD_OUTCOMES: readonly { id: FraudOutcome; label: string }[] =
  [{ id: "explained", label: "Checked: there is an ordinary reason" },
    { id: "corrected", label: "Checked: the record was corrected" },
    { id: "passed-up", label: "Passed to the General manager" },
    { id: "more-evidence", label: "Needs more evidence first" }];
