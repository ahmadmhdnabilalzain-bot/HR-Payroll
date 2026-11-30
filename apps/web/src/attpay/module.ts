// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import {
  ATTPAY_INITIAL,
  reduceAttPay,
  type AttPayAction,
  type AttPaySlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends AttPaySlice {}
  interface ActionMap { attpay: AttPayAction }
  interface SectionMap { attpay: true }
}

const TYPES: Record<AttPayAction["type"], true> = { "attpay-policy": true };

const WORD = { flag: "a flag only", "deduct-minutes":
  "a deduction for the minutes short", pay: "overtime pay" } as const;

/** Setup, Pay: the attendance policies, beside the pay settings. */
const AREAS: readonly Area[] = [
  { id: "setup.attendance-pay", section: "setup", group: "pay",
    label: { en: "Attendance in pay", ar: "الحضور في الرواتب" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "attpay" },
    keywords: "early leaving penalty short day hours below the standard " +
      "extra hours overtime attendance deduction grace cut-off policy" },
];

/**
 * Attendance in pay (24bl, 24ch; competitor gap 16): the company's
 * policies for a short day (early leaving) and extra hours, off by
 * default, and what the counted attendance days change in the run
 * month's payslips through the engine (`payfx/attendance.ts`).
 */
export default defineModule({
  id: "attpay",
  sections: ["attpay"],
  slices: () => [
    slice<AttPayAction>({ id: "attpay", initial: ATTPAY_INITIAL,
      types: TYPES, reduce: reduceAttPay }),
  ],
  areas: () => [{ group: "attpay", areas: AREAS }],
  audit: () => [audit<AttPayAction>(TYPES, (a, c) =>
    c.make("pay.attendance-policy", "setup", { kind: "setting",
      id: "attendance-pay", label: "Attendance in pay" }, `${c.who} saved ` +
      `version ${c.s.attPay.length + 1} of attendance in pay: a short ` +
      `day is ${WORD[a.shortDay]} (grace ${a.graceMinutes} min a day), ` +
      `extra hours are ${WORD[a.extraHours]}.`))],
});
