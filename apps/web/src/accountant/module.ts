import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { ACCT_SEED } from "./seed";
import { acctAudit } from "./audit";
import {
  ACCT_ACTIONS,
  reduceAcct,
  type AcctAction,
  type AcctSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends AcctSlice {}
  interface ActionMap { accountant: AcctAction }
  interface SectionMap { accountant: true }
}

const TYPES = Object.fromEntries(ACCT_ACTIONS.map((t) => [t, true])) as
  Record<AcctAction["type"], true>;

/**
 * The accountant workspace: an outside accountant is given a window of
 * days, the finance officer shares closed periods, journals and reports
 * with them, and they read and comment. It owns the section
 * `#/accountant`. It adds no figure to any default page.
 */
export default defineModule({
  id: "accountant",
  sections: ["accountant"],
  slices: () => [
    slice<AcctAction>({ id: "accountant", initial: ACCT_SEED,
      types: TYPES, reduce: reduceAcct }),
  ],
  areas: () => [{ group: "accountant", areas: AREAS }],
  audit: () => [audit<AcctAction>(TYPES, (a, c) => acctAudit(a, c))],
});
