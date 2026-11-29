import { addDays, fils, mulDiv, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { buildStatement } from "./recon";
import type { DemoCompany } from "./types";
import { IT_SOFTWARE } from "./wpg-it";
import { FLEET_ASSIGNMENTS, FLEET_VEHICLES } from "./wpg-fleet";
import { FLEET_COSTS } from "./wpg-fleet-lines";
import { PRO_DIRECTORY } from "./wpf-pro";
import { PayrollBank, payrollBank } from "./workforce";

/**
 * Recurring-charge finder (docs/specs/2026-11-29-intel-pay.md, section
 * 4). Recurring payable and card lines against active staff, leavers
 * and the fleet: a licence still billed for someone who left, a charge
 * after a car came back, a duplicate, an unassigned seat, a price jump,
 * a charge that has just appeared. Real lines are reused where the demo
 * holds them (fuel-card statements, bank fees, vehicle hand-backs). The
 * licence seats and the PRO retainer are lines a finance seat enters
 * from supplier invoices: the demo seeds them, and there is no finance
 * ledger yet. The finder cancels nothing and contacts no supplier.
 */

export type ChargeSource = "it-licence" | "pro-retainer" | "fuel-card" |
  "bank-fee";

export const SOURCE_WORD: Record<ChargeSource, string> = {
  "it-licence": "IT licence", "pro-retainer": "PRO retainer",
  "fuel-card": "Fuel card", "bank-fee": "Bank fee" };

export interface ChargeLine {
  id: string;
  source: ChargeSource;
  supplier: string;
  product: string;
  /** The person, vehicle or nothing the charge serves. */
  holder: { kind: "person" | "vehicle" | "company" | "none"; id: string };
  /** `YYYY-MM`. */
  month: string;
  billedOn: string;
  amount: Fils;
  ref: string;
}

const MONTHS = ["2026-08", "2026-09", "2026-10"];
const aed = (n: number): Fils => fils(BigInt(Math.round(n * 100)));

/** Licence seats (finance seat data): supplier, product, holder. */
const SEATS: readonly [string, string, string | null][] = [
  ["Doculine Software", "Document editor licence", "emp-002"],
  ["Doculine Software", "Document editor licence", "emp-029"],
  ["Doculine Software", "Document editor licence", "emp-014"],
  ["Pixelwork Studio", "Design tool licence", "emp-030"],
  ["Pixelwork Studio", "Design tool licence", "emp-030"],
  ["Insightly Analytics", "Data analysis licence", "emp-021"],
  ["Insightly Analytics", "Data analysis licence", "emp-025"],
  ["MeetPoint", "Remote meeting licence", null],
];

/** Insightly raised its price in October (a seeded price jump). */
const jump = (product: string, month: string, base: number): number =>
  product === "Data analysis licence" && month === "2026-10"
    ? base * 1.2 : base;

function itLines(c: DemoCompany): ChargeLine[] {
  const out: ChargeLine[] = [];
  SEATS.forEach(([supplier, product, who], i) => {
    const list = IT_SOFTWARE.find((x) => x.name === product)!;
    for (const month of MONTHS) {
      // A leaver's seat is billed while the supplier has not been told.
      const base = Number(list.cost) / 100;
      out.push({ id: `it-${String(i + 1)}-${month}`, source: "it-licence",
        supplier, product, holder: who === null ? { kind: "none", id: "" }
          : { kind: "person", id: who }, month, billedOn: `${month}-20`,
        amount: aed(jump(product, month, base)),
        ref: `${supplier.slice(0, 3).toUpperCase()}-${month}-${String(
          i + 1)}` });
    }
  });
  void c;
  return out;
}

function proLines(): ChargeLine[] {
  const pro = PRO_DIRECTORY[0]!;
  return MONTHS.map((month) => ({ id: `pro-${month}`,
    source: "pro-retainer" as const, supplier: pro.name,
    product: "Monthly PRO retainer", holder: { kind: "company" as const,
      id: "" }, month, billedOn: `${month}-05`,
    amount: aed(month === "2026-10" ? 3600 : 3000),
    ref: `RET-${month}` }));
}

function fuelLines(): ChargeLine[] {
  return FLEET_COSTS.filter((x) => x.kind === "fuel").map((x) => {
    const v = FLEET_VEHICLES.find((y) => y.id === x.vehicleId)!;
    return { id: `fuel-${x.id}`, source: "fuel-card" as const,
      supplier: "Fuel card statement", product: `Fuel card ${v.fuelCard}`,
      holder: { kind: "vehicle" as const, id: x.vehicleId },
      month: x.on.slice(0, 7), billedOn: x.on, amount: x.amount,
      ref: x.id };
  });
}

function feeLines(c: DemoCompany): ChargeLine[] {
  return (["2026-09", "2026-10"] as const).flatMap((p) =>
    buildStatement(c, p).lines.filter((l) => l.narrative.includes("FEE"))
      .map((l): ChargeLine => ({ id: `fee-${l.id}`, source: "bank-fee",
        supplier: `${PayrollBank()}`, product: l.narrative.toLowerCase()
          .replace(/^./, (m) => m.toUpperCase()),
        holder: { kind: "company", id: "" }, month: p, billedOn: l.date,
        amount: l.amount, ref: l.reference })));
}

/** Every recurring line the finder looks at. */
export function recurringLines(c: DemoCompany): ChargeLine[] {
  return [...itLines(c), ...proLines(), ...fuelLines(), ...feeLines(c)];
}

export type FindingKind = "leaver-billed" | "after-return" | "duplicate" |
  "unassigned" | "price-jump" | "new-charge";

export const FINDING_WORD: Record<FindingKind, string> = {
  "leaver-billed": "Billed for someone who left",
  "after-return": "Billed after the car came back",
  duplicate: "Billed twice", unassigned: "Nobody holds it",
  "price-jump": "Price went up", "new-charge": "A new charge" };

export interface NextStep { id: "cancel" | "reassign" | "ask-supplier";
  label: string; owner: "it" | "hr" | "fleet"; text: string }

export interface Finding {
  id: string;
  kind: FindingKind;
  source: ChargeSource;
  title: string;
  why: string;
  supplier: string;
  personId: string | null;
  evidence: ChargeLine[];
  /** What it costs each month if nothing is done (whole fils). */
  monthly: Fils;
  steps: NextStep[];
}

const STEP = (id: NextStep["id"], owner: NextStep["owner"],
  label: string, text: string): NextStep => ({ id, owner, label, text });

const latest = (xs: readonly ChargeLine[]): ChargeLine =>
  xs.reduce((a, b) => (b.month > a.month || (b.month === a.month &&
    b.billedOn > a.billedOn) ? b : a));

/** The findings for the demo's today; `jumpBps` is the tenant setting. */
export function findRecurring(c: DemoCompany, jumpBps: number,
  asOf: string = AS_OF): Finding[] {
  const lines = recurringLines(c);
  const out: Finding[] = [];
  const nameOf = (id: string): string => c.employees
    .find((e) => e.id === id)?.fullName ?? id;
  const cur = asOf.slice(0, 7);
  // Licence seats.
  const seats = new Map<string, ChargeLine[]>();
  for (const l of lines.filter((x) => x.source === "it-licence")) {
    const k = l.id.split("-")[1]!;
    seats.set(k, [...(seats.get(k) ?? []), l]);
  }
  for (const [k, hist] of seats) {
    const last = latest(hist);
    const who = last.holder.kind === "person" ? last.holder.id : null;
    const emp = who === null ? undefined : c.employees
      .find((e) => e.id === who);
    const base = { source: "it-licence" as const, supplier: last.supplier,
      evidence: hist, monthly: last.amount };
    if (emp?.leavingDate != null && last.billedOn > emp.leavingDate) {
      out.push({ ...base, id: `f-seat-${k}`, kind: "leaver-billed",
        title: `${last.product}: ${emp.fullName} left on ${
          emp.leavingDate}`, why: `The seat was billed on ${
          last.billedOn}, after the last working day.`,
        personId: emp.id, steps: [
          STEP("cancel", "it", "Cancel the seat", "Ask IT to remove " +
            "the seat from the licence and tell the supplier."),
          STEP("reassign", "it", "Reassign the seat", "Give the seat to " +
            "someone who needs it, so it is not wasted."),
          STEP("ask-supplier", "hr", "Ask the supplier for a credit",
            "Ask for the months billed after the last working day.")] });
    }
    if (who === null) {
      out.push({ ...base, id: `f-seat-${k}`, kind: "unassigned",
        title: `${last.product}: nobody holds the seat`,
        why: `Billed in ${last.month} with no holder.`, personId: null,
        steps: [STEP("cancel", "it", "Cancel the seat", "Cancel it if " +
          "nobody needs it."),
        STEP("reassign", "it", "Assign it", "Give it to someone."),
        STEP("ask-supplier", "hr", "Ask the supplier", "Ask what the " +
          "seat was bought for.")] });
    }
  }
  // Duplicates: the same product twice for one person in the latest month.
  const byKey = new Map<string, ChargeLine[]>();
  for (const l of lines.filter((x) => x.source === "it-licence" &&
    x.month === cur && x.holder.kind === "person")) {
    const k = `${l.product}|${l.holder.id}`;
    byKey.set(k, [...(byKey.get(k) ?? []), l]);
  }
  for (const [k, ls] of byKey) {
    if (ls.length < 2) continue;
    const extra = ls.slice(1);
    out.push({ id: `f-dup-${k.replace(/\W+/g, "-").toLowerCase()}`,
      kind: "duplicate", source: "it-licence", supplier: ls[0]!.supplier,
      title: `${ls[0]!.product}: two seats for ${nameOf(
        ls[0]!.holder.id)}`, why: `Billed twice in ${cur}.`,
      personId: ls[0]!.holder.id, evidence: ls,
      monthly: fils(extra.reduce((n, x) => n + x.amount, 0n)),
      steps: [STEP("cancel", "it", "Cancel the extra seat",
        "Keep one seat and cancel the other."),
      STEP("reassign", "it", "Reassign the extra seat",
        "Give it to someone without one."),
      STEP("ask-supplier", "hr", "Ask the supplier for a credit",
        "Ask for the duplicate months back.")] });
  }
  // Price jumps: a product's price per seat against the month before.
  const series = new Map<string, ChargeLine[]>();
  for (const l of lines.filter((x) => x.source === "it-licence" ||
    x.source === "pro-retainer")) {
    const k = `${l.supplier}|${l.product}`;
    series.set(k, [...(series.get(k) ?? []), l]);
  }
  for (const [k, ls] of series) {
    const now = ls.filter((x) => x.month === cur);
    const before = ls.filter((x) => x.month === addDays(`${cur}-01`, -1)
      .slice(0, 7));
    if (now.length === 0 || before.length === 0) continue;
    const a = now[0]!.amount;
    const b = before[0]!.amount;
    if (b <= 0n) continue;
    const bps = mulDiv(fils(a - b), 10000n, b, "HALF_UP");
    if (a > b && bps >= BigInt(jumpBps)) {
      out.push({ id: `f-jump-${k.replace(/\W+/g, "-").toLowerCase()}`,
        kind: "price-jump", source: now[0]!.source,
        supplier: now[0]!.supplier,
        title: `${now[0]!.product}: price up ${String(Number(bps) / 100)}%`,
        why: `Up from the month before, billed on ${String(now.length)} ` +
          "line(s).", personId: null, evidence: [...before, ...now],
        monthly: fils((a - b) * BigInt(now.length)),
        steps: [STEP("ask-supplier", "hr", "Ask the supplier why",
          "Ask for the contract term that allows the increase."),
        STEP("cancel", "it", "Cancel or switch", "Cancel if the new " +
          "price is not acceptable."),
        STEP("reassign", "it", "Check who uses it", "Reassign or " +
          "remove seats nobody uses.")] });
    }
  }
  // Fuel cards billed after the car was handed back.
  for (const l of lines.filter((x) => x.source === "fuel-card" &&
    x.month === cur)) {
    const asg = FLEET_ASSIGNMENTS.filter((a) => a.vehicleId ===
      l.holder.id);
    const open = asg.some((a) => a.to === null);
    const lastTo = asg.map((a) => a.to).filter((x): x is string =>
      x !== null).sort().at(-1);
    if (!open && lastTo !== undefined && l.billedOn > lastTo.slice(0, 10)) {
      out.push({ id: `f-card-${l.id}`, kind: "after-return",
        source: "fuel-card", supplier: l.supplier,
        title: `${l.product}: billed on ${l.billedOn}, after the car came ` +
          `back on ${lastTo.slice(0, 10)}`, why: "No one holds the car now.",
        personId: null, evidence: [l], monthly: l.amount,
        steps: [STEP("cancel", "it", "Block the card", "Ask the card " +
          "issuer to stop the card while the car is not in use."),
        STEP("reassign", "fleet", "Assign the car", "Give the car to a " +
          "driver, or confirm it is in the workshop."),
        STEP("ask-supplier", "hr", "Ask the issuer",
          "Ask what the charge was for.")] });
    }
  }
  // A charge that appears for the first time this month.
  const feeSeries = new Map<string, ChargeLine[]>();
  for (const l of lines.filter((x) => x.source === "bank-fee")) {
    feeSeries.set(l.product, [...(feeSeries.get(l.product) ?? []), l]);
  }
  for (const [k, ls] of feeSeries) {
    if (ls.length === 1 && ls[0]!.month === cur) {
      out.push({ id: `f-new-${k.replace(/\W+/g, "-").toLowerCase()}`,
        kind: "new-charge", source: "bank-fee", supplier: `${PayrollBank()}`,
        title: `${k}: new this month`, why: "It was not on last month's " +
          "statement.", personId: null, evidence: ls,
        monthly: ls[0]!.amount, steps: [STEP("ask-supplier", "hr",
          `Ask ${payrollBank()} what it is ` +
            `for`, `Ask ${payrollBank()} for the fee's ` +
          "terms and whether it applies to this company."),
        STEP("cancel", "it", "Ask to stop it", `Ask ${payrollBank()} to stop ` +
          "the fee if it does not apply."),
        STEP("reassign", "hr", "Note it", "Add it to the list of " +
          "expected charges if it is right.")] });
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

export const FINDER_BASIS = "Findings are prompts, not decisions: nothing " +
  "is cancelled and no supplier is contacted. Licence seats and the PRO " +
  "retainer are lines entered from supplier invoices (the demo seeds " +
  "them); fuel-card and bank-fee lines come from the fleet and " +
  "reconciliation data. There is no finance ledger yet.";
