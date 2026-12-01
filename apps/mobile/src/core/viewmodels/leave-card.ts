import type { Bi, LeaveBalanceView } from "../views";
import { keyText, type KeyText } from "./keys";

export interface LeaveRow {
  typeId: string;
  label: Bi;
  available: KeyText;
  pending: KeyText | null;
  taken: KeyText;
  availableDays: number;
  pendingDays: number;
  takenDays: number;
  /** Available over (available + pending + taken), 0 to 1. */
  share: number;
}

export interface LeaveCard { rows: LeaveRow[]; totalAvailable: number }

/** Whole or half days without a trailing ".0". */
const days = (n: number): string => String(Number(n.toFixed(2)));

export function leaveCard(balances: LeaveBalanceView[]): LeaveCard {
  let total = 0;
  const rows = balances.map((b): LeaveRow => {
    if (b.availableDays < 0) {
      throw new RangeError(`leaveCard: negative balance: ${b.typeId}`);
    }
    total += b.availableDays;
    const whole = b.availableDays + b.pendingDays + b.takenDays;
    return {
      typeId: b.typeId,
      label: b.label,
      available: keyText("leave.available", { days: days(b.availableDays) }),
      pending: b.pendingDays > 0
        ? keyText("leave.pending", { days: days(b.pendingDays) }) : null,
      taken: keyText("leave.taken", { days: days(b.takenDays) }),
      availableDays: Number(b.availableDays.toFixed(2)),
      pendingDays: Number(b.pendingDays.toFixed(2)),
      takenDays: Number(b.takenDays.toFixed(2)),
      share: whole > 0 ? b.availableDays / whole : 0,
    };
  });
  return { rows, totalAvailable: Number(total.toFixed(2)) };
}
