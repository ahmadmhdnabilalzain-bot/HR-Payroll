import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import {
  ACCT_SPLIT_INITIAL,
  reduceAcctSplit,
  type AcctSplitAction,
  type AcctSplitSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends AcctSplitSlice {}
  interface ActionMap { acctSplit: AcctSplitAction }
  interface SectionMap { "acct-split": true }
  interface SectionMap { "acct-split-me": true }
}

const TYPES: Record<AcctSplitAction["type"], true> = {
  "acct-split-setting": true, "acct-split-request": true,
  "acct-split-hr": true, "acct-split-second": true,
  "acct-split-decline": true };

/** Pay, Changes: HR and the General manager (and the employee, for the
 * request). Off by default, so no area shows until the setting is on. */
const AREAS: readonly Area[] = [
  { id: "pay.acct-split", section: "pay", group: "changes",
    label: { en: "Several accounts", ar: "عدة حسابات" },
    status: "live", archetype: "FA", roles: ["hr", "gm"], noIt: true,
    route: { section: "acct-split" },
    keywords: "pay to several accounts split net pay between accounts " +
      "remittance split main account extra account IBAN second sign-off" },
  { id: "me.acct-split", section: "me", group: "mine",
    label: { en: "Split my pay", ar: "تقسيم راتبي" },
    status: "live", archetype: "FA", roles: ["employee"], noIt: true,
    route: { section: "acct-split-me" },
    keywords: "split my net pay two accounts employee request" },
];

/**
 * Pay to several accounts (ROW 3): an employee asks to split net pay
 * between accounts; HR signs off and picks the pay month; a second
 * person signs off a change of bank details. Off by default.
 */
export default defineModule({
  id: "acct-split",
  title: "Pay to several accounts",
  // No sector switches it on: the Modules setting (or ?on=acct-split for
  // a demo visit) is the only way in. Off in the default demo run.
  sectors: [],
  sections: ["acct-split", "acct-split-me"],
  slices: () => [
    slice<AcctSplitAction>({ id: "acct-split", initial: ACCT_SPLIT_INITIAL,
      types: TYPES, reduce: reduceAcctSplit }),
  ],
  areas: () => [{ group: "acct-split", areas: AREAS }],
  audit: () => [audit<AcctSplitAction>(TYPES, (a, c) => {
    const who = (id: string): string => c.d.employee(id).name.en;
    const reqOf = (id: number) => c.s.acctSplit.requests.find((r) =>
      r.id === id);
    const subject = (id: string) => ({ kind: "employee", id,
      label: who(id), personId: id });
    switch (a.type) {
      case "acct-split-setting":
        return c.make("setup.acct-split-setting", "setup",
          { kind: "setting", id: "acct-split",
            label: "Pay to several accounts" },
          `${c.who} turned pay to several accounts ` +
          `${a.enabled ? "on" : "off"}.`);
      case "acct-split-request":
        return c.make("pay.acct-split-request", "pay", subject(a.employeeId),
          `${c.who} asked to split ${who(a.employeeId)}'s net pay ` +
          `across ${a.input.extras.length + 1} accounts.`);
      case "acct-split-hr": {
        const r = reqOf(a.id);
        return c.make("pay.acct-split-hr", "pay",
          subject(r?.employeeId ?? "unknown"),
          `${c.who} signed off the split for ${who(r?.employeeId ?? "")}, ` +
          `effective from ${a.effectiveMonth}. A change of bank ` +
          "details is held until a second person signs off.");
      }
      case "acct-split-second": {
        const r = reqOf(a.id);
        return c.make("pay.acct-split-second", "pay",
          subject(r?.employeeId ?? "unknown"),
          `${c.who} gave the second sign-off to the split for ` +
          `${who(r?.employeeId ?? "")}. The split is in force.`);
      }
      case "acct-split-decline": {
        const r = reqOf(a.id);
        return c.make("pay.acct-split-decline", "pay",
          subject(r?.employeeId ?? "unknown"),
          `${c.who} declined the split for ${who(r?.employeeId ?? "")}.`);
      }
    }
  })],
});
