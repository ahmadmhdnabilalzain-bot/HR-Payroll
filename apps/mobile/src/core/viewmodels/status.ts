import type {
  PaperView, PayslipSummary, RequestStatus, TeamTodayRowView,
  WaitingView,
} from "../views";
import { keyText, type KeyText, type ViewKey } from "./keys";

export type AnyStatus =
  | RequestStatus
  | PayslipSummary["status"]
  | PaperView["state"]
  | WaitingView["sla"]
  | TeamTodayRowView["status"];

const KEYS: Record<AnyStatus, ViewKey> = {
  "pending": "status.pending",
  "approved": "status.approved",
  "rejected": "status.rejected",
  "paid": "status.paid",
  "held": "status.held",
  "valid": "status.valid",
  "expiring": "status.expiring",
  "expired": "status.expired",
  "overdue": "status.overdue",
  "due-today": "status.dueToday",
  "on-time": "status.onTime",
  "present": "status.present",
  "leave": "status.leave",
  "absent": "status.absent",
  "no-record": "status.noRecord",
};

export function statusKey(status: AnyStatus): ViewKey {
  const key = KEYS[status];
  if (key === undefined) {
    throw new RangeError(`statusKey: unknown status "${status}"`);
  }
  return key;
}

/** "Expired 3 days ago", "Today", "1 day left", "12 days left". */
export function daysLeftText(daysLeft: number): KeyText {
  if (!Number.isInteger(daysLeft)) {
    throw new RangeError(`daysLeftText: not whole days: ${daysLeft}`);
  }
  if (daysLeft < 0) return keyText("days.expired", { days: -daysLeft });
  if (daysLeft === 0) return keyText("days.today");
  if (daysLeft === 1) return keyText("days.one");
  return keyText("days.many", { days: daysLeft });
}
