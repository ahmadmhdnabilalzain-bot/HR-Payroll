import { SAMPLE } from "./sample";
import { ACCT_INITIAL, type AcctSlice } from "./state";

/**
 * The workspace as the demo opens it (G10): the General manager gave
 * the sample accountant a window on 1 October, shared the department
 * cost report, the accountant opened it and asked one question, and
 * the answer closed the thread. Fictional. Stamps name the person by
 * employee id, the role by its key and the day as ISO; the screens word
 * them in the reader's language (useWork). No figure, task or decision
 * is added anywhere else.
 */
const GM = { by: "emp-001", role: "gm" } as const;
const SHARE = "acct-shr-seed-1";

export const ACCT_SEED: AcctSlice = { ...ACCT_INITIAL,
  acctGrant: { ...SAMPLE, fromIso: "2026-10-01", toIso: "2026-11-30",
    stamp: { ...GM, on: "2026-10-01" } },
  acctChanges: [{ id: "acct-chg-seed-1", what: "given", toIso: null,
    stamp: { ...GM, on: "2026-10-01" } }],
  acctShares: [{ id: SHARE, kind: "report", ref: "reports.departments",
    on: "2026-10-02", note: "", stamp: { ...GM, on: "2026-10-02" },
    withdrawn: null }],
  acctComments: [
    { id: "acct-cmt-seed-1", shareId: SHARE, side: "accountant",
      by: SAMPLE.name, on: "2026-10-05",
      text: "Are employer costs in these department totals?" },
    { id: "acct-cmt-seed-2", shareId: SHARE, side: "finance",
      by: GM.by, on: "2026-10-06",
      text: "No. The report is gross pay only; employer costs are not " +
        "in it." }],
  acctResolved: [SHARE],
  acctViews: [{ id: "acct-view-seed-1", n: 1, shareId: SHARE,
    by: SAMPLE.name, on: "2026-10-05" }] };
