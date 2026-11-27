import {
  appendAuditEvents,
  auditEvents,
  buildDemoCompany,
  DUTY_ROLE_TEXT,
  dutyOf,
  ownersFor,
  RESPONSIBILITY,
  type DemoCompany,
  type DutyKind,
  type DutyRole,
  type DutyRow,
} from "@payroll/demo-data";
import type { Fils } from "@payroll/engine";
import { auditDrafts, type AuditAddition, type AuditSubject }
  from "../audit-state";

export type { DutyKind, DutyRole, DutyRow };

/** One line of the audit trail as the item page reads it. */
export interface TrailEntry {
  seq: number;
  /** ISO, Dubai time, to the minute ("2026-10-27T09:28"). */
  at: string;
  actorId: string | null;
  action: string;
  summary: string;
  subject: AuditSubject;
}

/** What the item page reads from the package (item1). */
export interface ItemsData {
  /** The whole trail, seeded and made in the demo, oldest first. */
  trail(added: readonly AuditAddition[]): TrailEntry[];
  duty(kind: DutyKind): DutyRow;
  owners(kind: DutyKind, amount?: Fils | null): DutyRole[];
  roleText: Record<DutyRole, string>;
  matrix: readonly DutyRow[];
}

let company: DemoCompany | null = null;

/** Built once, on the first item page (not at load). */
export function buildItemsData(): ItemsData {
  const c = (company ??= buildDemoCompany());
  const seeded = auditEvents(c);
  let last: { added: readonly AuditAddition[]; out: TrailEntry[] } | null =
    null;
  return {
    trail: (added) => {
      if (last?.added === added) return last.out;
      const all = appendAuditEvents(seeded, auditDrafts(added,
        seeded.at(-1)!.at));
      const out = all.map((e): TrailEntry => ({ seq: e.seq, at: e.at,
        actorId: e.actorId, action: e.action, summary: e.summary,
        subject: e.subject as AuditSubject }));
      last = { added, out };
      return out;
    },
    duty: dutyOf, owners: (k, amount = null) => ownersFor(k, amount),
    roleText: DUTY_ROLE_TEXT, matrix: RESPONSIBILITY,
  };
}
