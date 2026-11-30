import type {
  ProCaseView,
  ProFlag,
  ProLinkView,
  ProSubmissionView,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import { toMoney } from "../db/money";
import { invoiceFlags } from "./match";
import type { CaseRow, LinkRow, SubmissionRow } from "./store";

const money = (v: bigint | string) => toMoney(fils(BigInt(v)));

export function caseView(r: CaseRow): ProCaseView {
  return { id: r.id, seq: Number(r.seq), ref: r.ref,
    paperKind: r.paper_kind as ProCaseView["paperKind"],
    requestType: r.request_type, holderName: r.holder_name,
    request: r.request, neededBy: r.needed_by,
    state: r.state as ProCaseView["state"], raisedBy: r.raised_by,
    raisedAt: r.raised_at,
    payment: r.paid_total === null || r.paid_on === null ||
      r.paid_method === null ? null
      : { total: money(r.paid_total), paidOn: r.paid_on,
        method: r.paid_method as "transfer" | "cheque" },
    closedAt: r.closed_at };
}

/** A link's state at `now`: revoked wins over expired. */
export function linkStatus(r: LinkRow, now: Date)
  : ProLinkView["status"] {
  if (r.revoked_at !== null) return "revoked";
  return new Date(r.expires_at) <= now ? "expired" : "active";
}

/** Never carries the token or its hash. */
export function linkView(r: LinkRow, now: Date): ProLinkView {
  return { id: r.id, caseId: r.case_id,
    scope: r.scope as ProLinkView["scope"], status: linkStatus(r, now),
    createdAt: r.created_at, expiresAt: r.expires_at,
    revokedAt: r.revoked_at, opened: Number(r.opened),
    lastOpenedAt: r.last_opened_at };
}

export function submissionView(r: SubmissionRow): ProSubmissionView {
  return { id: r.id, kind: r.kind as "quotation" | "invoice",
    total: money(r.total), days: r.days, reference: r.reference,
    note: r.note, flags: r.flags as ProFlag[],
    submittedAt: r.submitted_at };
}

const newest = (rows: SubmissionRow[], kind: string) =>
  [...rows].reverse().find((s) => s.kind === kind);

/** HR's match: the newest quotation, invoice and the payment. */
export function matchOf(c: CaseRow, subs: SubmissionRow[]) {
  const q = newest(subs, "quotation");
  const i = newest(subs, "invoice");
  const paid = c.paid_total === null ? null : BigInt(c.paid_total);
  const flags: ProFlag[] = i === undefined ? [] : invoiceFlags({
    invoiceTotal: BigInt(i.total),
    quotationTotal: q === undefined ? null : BigInt(q.total),
    paidTotal: paid,
    duplicate: (i.flags as string[]).includes("duplicate-invoice") });
  return { quotationTotal: q === undefined ? null : money(q.total),
    invoiceTotal: i === undefined ? null : money(i.total),
    paidTotal: paid === null ? null : money(paid), flags };
}

export { newest };
