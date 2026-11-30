import {
  RESPONSE_DAYS_DEFAULT,
  REQUEST_KINDS,
  PRIVACY_NOTICE,
  auditEvents,
  privacyCategories,
  retentionRun,
  subjectRequests,
  type PrivacyCategory,
  type RetentionRow,
  type SubjectRequest,
} from "@payroll/demo-data";
import type { PersonAudit, PersonRecord } from "@payroll/engine";
import { demoCompany } from "../../tenant/company";

export type { PrivacyCategory, SubjectRequest };

/** An audit line the demo added in this tab, as the source takes it. */
export interface AddedAudit {
  at: string;
  action: string;
  personId: string | null;
  summary: string;
}

/** The privacy pages' data (a lazy chunk): the package's selectors. */
export interface PrivacySource {
  notice: string;
  categories: PrivacyCategory[];
  defaultDays: number;
  kinds: typeof REQUEST_KINDS;
  requests(days: number): SubjectRequest[];
  run(months: Record<string, number>): RetentionRow[];
  /** A person's record as removal reads it (fictional data), or null. */
  person(employeeId: string, added: readonly AddedAudit[]):
    PersonRecord | null;
}

type Company = ReturnType<typeof demoCompany>;

/**
 * Everything the demo holds about one person, sorted into what removal
 * treats differently: personal fields, pay figures, legal records and
 * audit entries. Phone, address, passport and notes are not in the
 * demo's data, so they are null.
 */
function personOf(c: Company, id: string, added: readonly AddedAudit[])
  : PersonRecord | null {
  const e = c.employees.find((x) => x.id === id);
  if (e === undefined) return null;
  const pay = c.payRun.payslips.filter((p) => p.employeeId === id)
    .map((p) => ({ id: p.id, on: p.payslip.payEnd,
      label: `Payslip ${p.payslip.payEnd}`,
      grossFils: p.payslip.gross.toString(),
      netFils: p.payslip.net.toString() }));
  const legal = [
    { id: `contract-${id}`, kind: "contract", on: e.joiningDate,
      title: `Employment contract, ${e.fullName}` },
    ...c.payRun.settlements.filter((s) => s.employeeId === id)
      .map((s) => ({ id: `settlement-${id}`, kind: "settlement",
        on: e.leavingDate ?? c.asOf,
        title: `Final settlement, ${e.fullName}` })),
    ...c.documents.filter((d) => d.employeeId === id).map((d) => ({
      id: d.id, kind: d.kind, on: d.expiresOn, title: d.kind })),
  ];
  const audit: PersonAudit[] = [
    ...auditEvents(c).filter((a) => a.subject.personId === id ||
      a.summary.includes(e.fullName)).map((a) => ({ id: a.id, at: a.at,
      action: a.action, summary: a.summary })),
    ...added.filter((a) => a.personId === id ||
      a.summary.includes(e.fullName)).map((a, i) => ({
      id: `added-${i}`, at: a.at, action: a.action, summary: a.summary })),
  ];
  return { id, number: e.number, leftOn: e.leavingDate,
    personal: { name: e.fullName, nameAr: e.fullNameAr, email: e.email,
      phone: null, address: null, emiratesId: e.emiratesId.value,
      passport: null, iban: e.iban?.value ?? null,
      photo: `photo-${id}.jpg`, notes: null },
    pay, legal, health: [], freeText: [], audit, anonymisedAs: null };
}

export function buildPrivacySource(): PrivacySource {
  const c = demoCompany();
  return { notice: PRIVACY_NOTICE, categories: privacyCategories(c),
    defaultDays: RESPONSE_DAYS_DEFAULT, kinds: REQUEST_KINDS,
    requests: (days) => subjectRequests(c, days),
    run: (months) => retentionRun(c, months),
    person: (id, added) => personOf(c, id, added) };
}
