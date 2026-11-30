// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { meOf } from "../payrun/flow/view";
import { loanAskAudit } from "./audit";
import { LOANASK_INITIAL, type LoanAskSlice } from "./model";
import {
  LOANASK_ACTIONS,
  reduceLoanAsk,
  type LoanAskAction,
} from "./state";
import { loanAskNotes, loanAskTasks, waitingFor } from "./work";

declare module "../demo/state" {
  interface DemoState extends LoanAskSlice {}
  interface ActionMap { loanask: LoanAskAction }
  interface SectionMap { loanask: true }
}

const TYPES = Object.fromEntries(LOANASK_ACTIONS.map((t) => [t, true])) as
  Record<LoanAskAction["type"], true>;

/**
 * A loan asked for from the portal (LEDGER 24da row 30): the limit is
 * the company's policy applied to the person's accrued gratuity (the
 * engine's figure), the client's chain signs it off, and the pay run
 * recovers it (payfx). The count is what waits for this person; it is
 * not a decision in the approvals inbox, so "Waiting for a decision"
 * never moves.
 */
const AREAS: readonly Area[] = [
  { id: "me.loan-ask", section: "me", group: "mine",
    label: { en: "Loan request", ar: "طلب قرض" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager", "employee"], route: { section: "loanask" },
    keywords: "loan staff loan borrow ask request gratuity limit " +
      "instalments repay" },
  { id: "loanask.list", section: "pay", group: "changes",
    label: { en: "Loan requests", ar: "طلبات القروض" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "loanask" },
    count: (c) => {
      const n = waitingFor(c.state, meOf(c.data, c.state)).length;
      return n === 0 ? null : n;
    },
    keywords: "loan requests portal gratuity limit chain sign off " +
      "instalments" },
];

export default defineModule({
  id: "loanask",
  sections: ["loanask"],
  slices: () => [
    slice<LoanAskAction>({ id: "loanask", initial: LOANASK_INITIAL,
      types: TYPES, reduce: reduceLoanAsk }),
  ],
  areas: () => [{ group: "loanask", areas: AREAS }],
  audit: () => [audit<LoanAskAction>(TYPES, (a, c) =>
    loanAskAudit(a, c))],
  notes: () => [
    { id: "loanask", place: "main", provide: (d, s) =>
      loanAskNotes(d, s) },
  ],
  tasks: () => [
    { id: "loanask", provide: (d, s) => loanAskTasks(d, s) },
  ],
});
