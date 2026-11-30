import { EXPENSE_MAP_DEFS } from "@payroll/engine";
import { askHref, askRows } from "../asks/model";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import type { ExpenseView } from "../pay/types";
import { SEED_CLAIMS, seedClaimId } from "./claims-seed";

/**
 * Expense claims as the ledger sees them (LEDGER 24bn): one row for
 * every claim a person signed off in this session. A claim the data
 * holds as decided before the demo ("Signed off earlier") posts
 * nothing, so the untouched story has no claim journal. Pure.
 *
 * The demo's claims carry a free label, not a category code (the demo
 * data is not edited here), so `categoryOfLabel` bridges the label to a
 * code of the map. A label with no entry gives its own slug, which the
 * map does not know: that claim falls to the fallback account with a
 * finding, until the client chooses an account for it on the map.
 */
export interface ClaimIn {
  /** `claim:<approval id>` for a seeded claim, `seed:<id>` for one of
   * claims-seed.ts once booked, the ask's id otherwise. */
  id: string;
  employeeId: string;
  name: string;
  /** The label as the person or the data wrote it. */
  label: string;
  /** The map's category code. */
  category: string;
  /** The claim in full, in fils, VAT included. */
  gross: bigint;
  /** The VAT shown on the receipt, in fils; 0 when none was entered. */
  vat: bigint;
  href: string;
  /** When it reached the ledger, on the audit trail's clock (one line
   * per step, append only): a claim signed off or booked later sorts
   * after, so its journal number never moves when another is added. */
  bookedAt?: number;
}

const LABEL_CATEGORY: Readonly<Record<string, string>> = {
  "taxi and parking": "taxi",
  "client meal": "client-entertainment",
  "client lunch": "client-entertainment",
  "office supplies": "office-supplies",
  "books and courses": "training",
};

/** The category code of a claim's label, or the label's own slug. */
export function categoryOfLabel(label: string): string {
  const head = (label.split(",")[0] ?? "").trim().toLowerCase();
  const hit = LABEL_CATEGORY[head];
  if (hit !== undefined) return hit;
  const slug = head.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 32).replace(/-+$/, "");
  return /^[a-z]/.test(slug) ? slug : "unlabelled";
}

/** The shipped name of a category, or null for one the map lacks. */
export function categoryName(code: string, lang: "en" | "ar"):
  string | null {
  const d = EXPENSE_MAP_DEFS.find((x) => x.code === code);
  return d === undefined ? null : lang === "ar" ? d.ar : d.en;
}

/** The trail's position of the last line about a subject, or the end
 * of the trail when it has none (a state built without the trail). */
function clockOf(s: DemoState, kind: string, id: string,
  action?: string): number {
  const a = s.auditAdded ?? [];
  for (let i = a.length - 1; i >= 0; i -= 1) {
    const x = a[i]!;
    if (x.subject.kind === kind && x.subject.id === id &&
      (action === undefined || x.action === action)) return i;
  }
  return a.length;
}

const clean = (gross: bigint, vat: bigint): bigint =>
  vat < 0n || vat > gross ? 0n : vat;

/**
 * The claims signed off so far. `expenses` is the pay view's list (for
 * the VAT of a seeded claim); without it a seeded claim shows no VAT,
 * which is enough for what only needs a claim's id and total.
 */
export function claimsOf(d: DemoData, s: DemoState,
  expenses: readonly ExpenseView[] | null): ClaimIn[] {
  const out: ClaimIn[] = [];
  for (const a of d.approvalsInbox()) {
    if (a.kind !== "expense" || s.decided[a.id] !== "approve" ||
      a.employeeId === null) continue;
    const seed = expenses?.find((x) => x.id === a.subjectId);
    const gross = a.amountFils ?? 0n;
    out.push({ id: `claim:${a.id}`, employeeId: a.employeeId,
      name: d.employee(a.employeeId).name.en, label: a.title.en,
      category: categoryOfLabel(a.title.en), gross,
      vat: seed === undefined ? 0n : clean(gross, seed.vat),
      href: hrefOf("pay-run", "expenses", a.subjectId ?? ""),
      bookedAt: clockOf(s, "approval", a.id) });
  }
  for (const a of askRows(s)) {
    if (a.type !== "expense" || a.claim === undefined ||
      a.progress.state !== "ready") continue;
    const gross = a.claim.amount;
    out.push({ id: a.id, employeeId: a.employeeId,
      name: d.employee(a.employeeId).name.en, label: a.claim.kind,
      category: categoryOfLabel(a.claim.kind), gross,
      vat: clean(gross, a.claim.vat ?? 0n), href: askHref(d, s, a),
      bookedAt: clockOf(s, "request", a.id) });
  }
  // A seeded claim signed off before the demo posts once it is booked.
  for (const c of SEED_CLAIMS) {
    const e = s.ledgerLog.find((x) => x.kind === "claim-book" &&
      x.claim === c.id);
    if (e === undefined) continue;
    const gross = c.claim.amount;
    out.push({ id: seedClaimId(c.id), employeeId: c.employeeId,
      name: d.employee(c.employeeId).name.en, label: c.claim.kind,
      category: categoryOfLabel(c.claim.kind), gross,
      vat: clean(gross, c.claim.vat ?? 0n),
      href: hrefOf("ledger", "expense-map"),
      bookedAt: clockOf(s, "ledger", String(e.seq),
        "pay.ledger-claim-booked") });
  }
  return out.filter((c) => c.gross > 0n);
}

/** Every category label the claims in the demo use, once by code. */
export function claimCategories(d: DemoData, s: DemoState):
  { code: string; label: string }[] {
  const labels: string[] = [
    ...d.approvalsInbox().filter((a) => a.kind === "expense")
      .map((a) => a.title.en),
    ...askRows(s).flatMap((a) => a.type === "expense" &&
      a.claim !== undefined ? [a.claim.kind] : [])];
  const by = new Map<string, string>();
  for (const label of labels) {
    const code = categoryOfLabel(label);
    if (!by.has(code)) by.set(code, (label.split(",")[0] ?? "").trim());
  }
  return [...by].map(([code, label]) => ({ code, label }));
}
