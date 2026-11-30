import type { Msg } from "./types";

/** Job-screen strings, group a (English). */
export const enA = {
  "leave.errType": "Choose a leave type.",
  "leave.errStart": "Write the first day as YYYY-MM-DD, for example 2026-12-01.",
  "leave.errEnd": "Write the last day as YYYY-MM-DD, for example 2026-12-03.",
  "leave.errOrder": "The last day cannot be before the first day.",
  "leave.datePlaceholder": "YYYY-MM-DD",
  "sign.webHint": "Signing is done on the web.",
  "today.at": "{what} at {time}",
  "payslips.hideNow": "Amounts are hidden by your setting.",
} as const satisfies Record<string, Msg>;
