import { EngineError, type Fils } from "@payroll/engine";
import type { AcctRequest, AcctSplit } from "./state";
import { last4, splitLines, type BankAccount } from "./rules";

/**
 * What the payslip and the salary file show for a split, for one pay
 * month. Both return nothing when the setting is off, so a company that
 * has not turned the feature on sees exactly what it saw before.
 */

/** The request that applies to this person in this pay month, or null. */
export function inForceFor(s: AcctSplit, employeeId: string,
  payMonth: string): AcctRequest | null {
  if (!s.enabled) return null;
  let best: AcctRequest | null = null;
  for (const r of s.requests) {
    if (r.employeeId !== employeeId || r.status !== "in-force") continue;
    if (r.effectiveMonth === null || r.effectiveMonth > payMonth) continue;
    if (best === null || (best.effectiveMonth ?? "") < r.effectiveMonth) {
      best = r;
    }
  }
  return best;
}

export interface PayslipLine {
  readonly accountId: string;
  readonly label: string;
  readonly bankName: string;
  readonly last4: string;
  readonly amount: Fils;
  readonly main: boolean;
}

/**
 * The payslip's split lines for one person, or null when no split
 * applies. A refused split (for example, a fixed amount above the
 * current net) returns the refusal so the page can say so; it is never
 * paid partly.
 */
export function payslipSplit(s: AcctSplit, employeeId: string,
  payMonth: string, net: Fils)
  : { lines: PayslipLine[] } | { refused: string } | null {
  const r = inForceFor(s, employeeId, payMonth);
  if (r === null) return null;
  const out = splitLines(r.input, net);
  if (!out.ok) return { refused: out.code };
  const byId = new Map<string, BankAccount>([[r.input.main.id,
    r.input.main], ...r.input.extras.map((x): [string, BankAccount] =>
    [x.id, x])]);
  return { lines: out.lines.map((l) => {
    const a = byId.get(l.id);
    return { accountId: l.id, label: a?.label ?? l.id,
      bankName: a?.bankName ?? "", last4: a === undefined ? ""
        : last4(a.iban), amount: l.amount, main: l.main };
  }) };
}

/**
 * The salary file's account lines by person id, for the WPS builder
 * (packages/wps account-split-file.ts). Empty when no split applies, so
 * the builder then writes the default file unchanged. `netOf` gives each
 * person's net; a person with no net is left out. A split that no longer
 * fits its net throws, so the file is not built.
 */
export function fileSplits(s: AcctSplit, payMonth: string,
  netOf: (employeeId: string) => Fils | undefined)
  : Record<string, { routingCode: string; account: string; amount: Fils }[]> {
  const out: Record<string, { routingCode: string; account: string;
    amount: Fils }[]> = {};
  if (!s.enabled) return out;
  const people = new Set(s.requests.map((r) => r.employeeId));
  for (const id of people) {
    const net = netOf(id);
    if (net === undefined) continue;
    const r = inForceFor(s, id, payMonth);
    if (r === null) continue;
    const got = splitLines(r.input, net);
    // Never pay the whole net to the default account by mistake.
    if (!got.ok) {
      throw new EngineError("ACCT_SPLIT_REFUSED",
        "A split no longer fits the net pay; the file is not built",
        { id, code: got.code });
    }
    const accounts = new Map<string, BankAccount>([[r.input.main.id,
      r.input.main], ...r.input.extras.map((x): [string, BankAccount] =>
      [x.id, x])]);
    out[id] = got.lines.map((l) => {
      const a = accounts.get(l.id)!;
      return { routingCode: a.routingCode, account: a.iban,
        amount: l.amount };
    });
  }
  return out;
}
