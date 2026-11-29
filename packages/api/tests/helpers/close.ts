import {
  approvePeriodClose,
  requestPeriodClose,
  type CloseTarget,
} from "../../src/ledger/period-close";
import type { Person } from "./control-world";

/**
 * Moves a month the way production does: one holder of close-period
 * asks, a different holder approves in a step-up session.
 */
export async function closeMonth(asker: Person, approver: Person,
  month: string, to: CloseTarget): Promise<string> {
  const id = await asker.as((tx, p, s) =>
    requestPeriodClose(tx, p, s, month, to));
  await approver.as((tx, p, s) => approvePeriodClose(tx, p, s, id),
    { mfa: true });
  return id;
}
