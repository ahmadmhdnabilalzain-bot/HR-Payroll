// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import {
  MIDMONTH_INITIAL,
  midPolicyOf,
  reduceMidMonth,
  type MidMonthAction,
  type MidMonthSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends MidMonthSlice {}
  interface ActionMap { midmonth: MidMonthAction }
  interface SectionMap { midmonth: true }
}

const TYPES: Record<MidMonthAction["type"], true> = {
  "midmonth-policy": true, "midmonth-add": true,
  "midmonth-signoff": true };

/** Setup, Pay: the mid-month salary change policy and the changes. */
const AREAS: readonly Area[] = [
  { id: "setup.mid-month-change", section: "setup", group: "pay",
    label: { en: "Mid-month salary change",
      ar: "تغيير الراتب في منتصف الشهر" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "midmonth" },
    keywords: "salary change raise cut pro-rate by days effective date " +
      "old rate new rate basic allowances mid month revision policy" },
];

/**
 * Mid-month salary change (PAY-031): the company's policy for a change
 * dated inside the run month, a flag by default, and the changes HR
 * enters and the General manager signs off. With "prorate" the run
 * month's payslip is worked out again through the engine
 * (`payfx/midmonth.ts`).
 */
export default defineModule({
  id: "midmonth",
  sections: ["midmonth"],
  slices: () => [
    slice<MidMonthAction>({ id: "midmonth", initial: MIDMONTH_INITIAL,
      types: TYPES, reduce: reduceMidMonth }),
  ],
  areas: () => [{ group: "midmonth", areas: AREAS }],
  audit: () => [audit<MidMonthAction>(TYPES, (a, c) => {
    switch (a.type) {
      case "midmonth-policy":
        return c.make("pay.mid-month-policy", "setup", { kind: "setting",
          id: "mid-month-change", label: "Mid-month salary change" },
        `${c.who} saved version ${c.s.midPolicy.length + 1} of the ` +
          `mid-month salary change policy: ${a.value === "flag"
            ? "a change is a flag only" : "a change is pro-rated by days"}` +
          ` (was ${midPolicyOf(c.s)}).`);
      case "midmonth-add": {
        const who = c.d.employee(a.employeeId).name.en;
        return c.make("pay.mid-month-change", "pay", { kind: "employee",
          id: a.employeeId, label: who }, `${c.who} entered a salary ` +
          `change for ${who} from ${a.effective}, to be signed off.`);
      }
      case "midmonth-signoff": {
        const ch = c.s.midChanges.find((x) => x.id === a.id);
        const who = ch === undefined ? a.id
          : c.d.employee(ch.employeeId).name.en;
        return c.make("pay.mid-month-signoff", "pay", { kind: "employee",
          id: ch?.employeeId ?? a.id, label: who }, `${c.who} signed ` +
          `off the salary change for ${who}` + (ch === undefined ? "."
            : ` from ${ch.effective}.`));
      }
    }
  })],
});
