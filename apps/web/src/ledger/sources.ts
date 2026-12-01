import { useMemo } from "react";
import { runApprovalId } from "../demo/derive";
import type { DemoData } from "../demo/data/types";
import type { ExtrasSource } from "../demo/data/payroll-extras-types";
import { useExtras } from "../demo/data/payroll-extras-load";
import { useDemo, type DemoState } from "../demo/state";
import { meOf } from "../signoff/helpers";
import { requestState, requestsOf } from "../pay/derive";
import { usePay } from "../pay/load";
import type { PayView } from "../pay/types";
import { RUN } from "../demo/run";
import { CURRENT, resolutionsOf } from "../recon/model";
import { otherPostings } from "../otherpay/events";
import { bulkExitPostings } from "../bulkexit/events";
import { leaveAdvPostings } from "../leaveadv/events";
import { rejectedFils } from "../payrun/flow/model";
import { tenantConfig } from "../tenant/tenant";
import type { Mode } from "./accounts";
import type { OtherPosting } from "./derive";
import { claimsOf } from "./claims";
import { booksPostings, openingPostings } from "./books";
import { supplierPostings } from "./supplier";
import { gratuityPostingsOf } from "../gratacc/ledger";
import { chequeRefs } from "../pro/payables/links";
import {
  buildLedger,
  postedSystemIds,
  type Ledger,
  type ReconIn,
  type Sources,
} from "./derive";
import {
  mayActInLedger,
  type LedgerDraftEvent,
  type LedgerStep,
  type PayLineIn,
} from "./state";

/** The pay month the demo is running. */
export { RUN };

/** Financial institutions keep their own ledger (spec 1.2). */
export const modeOf = (): Mode =>
  tenantConfig().sector.profile === "sme" ? "B" : "S";

/** The statement's say on the pay file, for a month. */
export function reconIn(d: DemoData, s: DemoState): ReconIn {
  const loaded = s.recon.loaded[CURRENT] !== undefined;
  const r = d.recon.reconcile(CURRENT, { resolutions: resolutionsOf(s,
    CURRENT), manual: s.recon.manual, rules: s.recon.rules });
  const f = r.fileCheck;
  // The statement's debit is the one other field of the file check.
  const [debit] = f === null ? [] : Object.values({ ...f,
    expected: undefined, difference: undefined }).filter((v) =>
    v !== undefined);
  return { loaded, signed: s.recon.signed[CURRENT] !== undefined,
    file: f === null || debit === undefined ? null
      : { expected: f.expected, debit, difference: f.difference } };
}

/** The payroll journal report's lines, for the IBANs entered so far. */
export function payLinesOf(x: ExtrasSource,
  ibans: Readonly<Record<string, string>>): PayLineIn[] {
  return x.journal(ibans).lines.map((l) => ({ side: l.side,
    account: l.account, department: l.department, amount: l.amount }));
}

/**
 * A port for optional modules' journals (commercial-modules contract
 * 4): a module registers a function that reads its own state and
 * returns plain postings. The ledger never imports the module, so
 * removing the module removes its journals and nothing else.
 */
type PostingHook = (s: DemoState, mode: Mode) => readonly OtherPosting[];
const HOOKS: PostingHook[] = [];
export function addPostingHook(h: PostingHook): void {
  if (!HOOKS.includes(h)) HOOKS.push(h);
}

/** Everything the ledger reads, from the demo's state and its chunks. */
export function sourcesOf(d: DemoData, s: DemoState, x: ExtrasSource,
  pay: PayView): Sources {
  const run = runApprovalId(d);
  const heads = new Map(d.departments().map((e) =>
    [e.name.en, e.headcount]));
  return { today: d.payCalendar().asOf, mode: modeOf(), run: RUN,
    runSigned: run !== null && s.decided[run] === "approve",
    payLines: payLinesOf(x, s.ibans),
    headcounts: heads,
    settlements: pay.settlements.map((v) => ({ employeeId: v.employeeId,
      name: v.name, gratuity: v.gratuity, leavePay: v.leavePay,
      total: v.total, agreed: requestsOf(s, ["settlement"]).some((r) =>
        r.employeeId === v.employeeId &&
        requestState(s, r) === "agreed") })),
    claims: claimsOf(d, s, pay.expenses),
    recon: reconIn(d, s), log: s.ledgerLog,
    rejected: BigInt(rejectedFils(s.runFlow)),
    others: [...otherPostings(s.otherPay),
      ...bulkExitPostings(s.bulkExit),
      ...leaveAdvPostings(s.leaveAdv, modeOf() === "B" ? "books"
        : "sub-ledger")],
    supplier: [...supplierPostings(s.payables, modeOf(), chequeRefs(s)),
      ...HOOKS.flatMap((h) => h(s, modeOf()))],
    books: booksPostings(s, modeOf()),
    opening: openingPostings(s, modeOf(), chequeRefs(s)),
    ...gratuityPostingsOf(d, s, run !== null &&
      s.decided[run] === "approve") };
}

export interface LedgerApi {
  ledger: Ledger;
  d: DemoData;
  s: DemoState;
  today: string;
  mode: Mode;
  /** The signed-in person. */
  me: string;
  /** May add to the ledger: HR or the General manager, not read only. */
  canAct: boolean;
  /** The General manager decides what HR prepares. */
  canDecide: boolean;
  /** Adds one step to the log (who and when are filled in). */
  log(step: LedgerStep): void;
  posted(): string[];
}

/** The ledger for the signed-in person (suspends while chunks load). */
export function useLedger(): LedgerApi {
  const { data: d, state: s, dispatch } = useDemo();
  const x = useExtras();
  const pay = usePay();
  const ledger = useMemo(() => buildLedger(sourcesOf(d, s, x, pay)),
    [d, s, x, pay]);
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  const canAct = mayActInLedger(s);
  return { ledger, d, s, today, mode: modeOf(), me, canAct,
    canDecide: s.role === "gm" && !s.readOnly,
    log: (step) => dispatch({ type: "ledger-log", event: { ...step,
      by: me, on: today } as LedgerDraftEvent }),
    posted: () => postedSystemIds(ledger) };
}
