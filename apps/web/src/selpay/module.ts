// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { formatAed } from "@payroll/engine";
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import {
  reduceSelPay,
  SELPAY_INITIAL,
  type SelPayAction,
  type SelPaySlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends SelPaySlice {}
  interface ActionMap { selpay: SelPayAction }
  interface SectionMap { selpay: true }
}

const TYPES: Record<SelPayAction["type"], true> = { "selpay-split": true,
  "selpay-signoff": true, "selpay-release": true, "selpay-undo": true,
  "selpay-policy": true };

/** Pay, Changes: pay some now and the rest later. HR sets and
 * releases, the General manager reads and signs off. No count on the
 * nav and no To-do row, so the default story's counts are unchanged. */
const AREAS: readonly Area[] = [
  { id: "pay.selective-payments", section: "pay", group: "changes",
    label: { en: "Selective payments", ar: "الدفع الجزئي" },
    status: "live", archetype: "FA", roles: ["hr", "gm"], noIt: true,
    route: { section: "selpay" },
    keywords: "PAY-049 selective payments pay some now the rest later " +
      "partial pay split net held for later release carried next run " +
      "payment file part payment" },
];

/**
 * Selective payments (PAY-049): HR sets, per person, an amount or a
 * percent of the net to pay now; the rest is held for later and
 * released into the next run's file. Lives beside the salary hold,
 * which still keeps a whole salary back. Pure helpers in
 * packages/engine (splitNet); the file layering is payfx/selpay.ts.
 */
export default defineModule({
  id: "selpay",
  sections: ["selpay"],
  slices: () => [
    slice<SelPayAction>({ id: "selpay", initial: SELPAY_INITIAL,
      types: TYPES, reduce: reduceSelPay }),
  ],
  areas: () => [{ group: "selpay", areas: AREAS }],
  audit: () => [audit<SelPayAction>(TYPES, (a, c) => {
    const name = (id: string): string => c.d.employee(id).name.en;
    const person = (id: string) => ({ kind: "employee", id,
      label: name(id), personId: id });
    const find = (id: string) => c.s.selPay.splits.find((x) =>
      x.employeeId === id);
    switch (a.type) {
      case "selpay-split": {
        const x = a.split;
        const held = x.net - x.nowFils;
        return c.make("pay.selpay-split", "pay", person(x.employeeId),
          `${c.who} set ${name(x.employeeId)}'s pay to be part paid: ` +
          `AED ${formatAed(x.nowFils)} now, AED ${formatAed(held as
            typeof x.net)} held for later` + (x.reason === "" ? "."
            : ` (${x.reason}).`));
      }
      case "selpay-signoff":
        return c.make("pay.selpay-signoff", "pay", person(a.employeeId),
          `${c.who} signed off the part payment of ` +
          `${name(a.employeeId)}.`);
      case "selpay-release": {
        const x = find(a.employeeId);
        return c.make("pay.selpay-release", "pay", person(a.employeeId),
          `${c.who} released the held part of ${name(a.employeeId)}'s ` +
          "pay into the next run's payment file" + (x === undefined ? "."
            : `: AED ${formatAed((x.net - x.nowFils) as typeof x.net)}.`));
      }
      case "selpay-undo":
        return c.make("pay.selpay-undo", "pay", person(a.employeeId),
          a.step === "release"
            ? `${c.who} took back the release of ${name(a.employeeId)}'s ` +
              "held pay."
            : `${c.who} took back the part payment of ` +
              `${name(a.employeeId)}: paid in full again.`);
      case "selpay-policy":
        return c.make("setup.selpay-policy", "setup", { kind: "setting",
          id: "selpay-signoff", label: "Selective payments" },
        `${c.who} saved version ${c.s.selPay.versions.length + 1} of ` +
        `selective payments: ${a.signOff === "two" ? "two people sign " +
          "off a split" : "one person sets a split"}.`);
    }
  })],
});
