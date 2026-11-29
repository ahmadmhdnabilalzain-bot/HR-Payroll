import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { CodedError } from "../coded-error";
import { provisionTieOut } from "./accrual-store";
import type { Principal } from "./principal";
import { closeChecklist, NO_STATEMENT_LINES } from "./reports/close";
import { openScope } from "./reports/scope";

/**
 * What a period close reads before it moves a month (LEDGER 24bq): the
 * close checklist, rebuilt from the books under the head lock, plus the
 * provision tie-out. An item that blocks refuses the move with its id
 * and count and nothing else: never an amount, never a name. The gate
 * sees every amount whoever asks (a hidden amount must not let a close
 * through), and it only answers yes or no.
 */
export async function assertMayClose(tx: Db, key: CompanyKey,
  p: Principal, now: string, period: string): Promise<void> {
  const scope = await openScope(tx, p, now, now.slice(0, 10));
  const seeing = { ...scope, canSeePay: true };
  const tie = await provisionTieOut(tx, key, p.companyId, p.entityId);
  const differing = tie.filter((r) => r.difference !== 0n).length;
  const r = await closeChecklist(seeing, period, NO_STATEMENT_LINES,
    differing);
  const stops = r.items.filter((i) => i.blocks ||
    (i.id === "clearing-wrong-side" && i.status === "unavailable"));
  if (stops.length === 0) return;
  throw new CodedError("CLOSE_BLOCKED",
    "The period has open items that stop it closing: " + stops.map((i) =>
      `${i.id} ${i.count === null ? "unknown" : String(i.count)}`)
      .join(", "), { period });
}
