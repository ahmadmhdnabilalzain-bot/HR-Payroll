import { addDays, fils } from "@payroll/engine";
import { tenantCompany } from "../tenant/company";
import { buildDoc, CHOICE_INITIAL, resolveChoice } from "./model";
import {
  EXIT_POLICY_INITIAL,
  EXITDOC_INITIAL,
  plainDoc,
  referenceOf,
  type ExitDocSlice,
  type PlainDoc,
} from "./state";

/**
 * The settlement document the demo starts with, so the leaver's
 * Settlement document tab and their own page are not empty. It is the
 * story's one leaver (the first final settlement): HR issued it before
 * the leaver's last day and the leaver signed it with their typed name
 * on that day, so it is on record and asks nothing of anyone: no To-do,
 * no bell row and no decision is added for any seat.
 *
 * Nothing in it is typed: the lines and the total come from `buildDoc`,
 * the same function the Settlement document tab runs, fed with the
 * engine's settlement (gratuity and leave pay, as the Final settlements
 * page shows them), the company's default notice and choices, and the
 * contract wage the papers hold (basic plus cash allowances). The
 * notice is the default period, served in full, which is what the
 * attendance record derives for this leaver (tests prove it, and that
 * the document is not out of date when the tab rebuilds it), so the
 * route adds no line and the total is the settlement's own figure.
 *
 * It is kept as plain data (amounts as strings of fils, `PlainDoc`) so
 * the start state stays JSON; `liveDoc` reads it back as fils.
 *
 * Like the other seeds it is history from before the demo clock, and
 * the counter starts after it, so the next document HR issues is the
 * second reference.
 */
export const SEED_DOC_ID = "sd-s1";

/** The day HR issued it (the leaver signed on their last day). */
const ISSUED_ON = "2026-10-13";

type Company = ReturnType<typeof tenantCompany>;

/** Pay-by: the settlement is due 14 days after the last working day
 * (DL Art 53, our reading), as the Final settlements page counts it. */
const DUE_DAYS = 14;

/** "15 October": the date as the Final settlements page writes it. */
const dayMonth = (iso: string): string => new Intl.DateTimeFormat(
  "en-GB", { timeZone: "UTC", day: "numeric", month: "long" })
  .format(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10))));

/** The contract wage, as `papers.contractSalary` works it out. */
const wageOf = (c: Company, id: string) => {
  const e = c.employees.find((x) => x.id === id);
  return e === undefined ? null : fils(e.basicMonthly +
    e.allowances.reduce((n, a) => n + a.monthly, 0n));
};

/** The seeded documents for a company: one, for its first leaver. */
export function seedDocs(c: Company): PlainDoc[] {
  const x = c.payRun.settlements[0];
  const e = c.employees.find((y) => y.id === x?.employeeId);
  const hr = c.approvals.find((a) => a.kind === "pay-run")?.makerEmployeeId;
  const last = e?.leavingDate ?? null;
  if (x === undefined || e === undefined || hr === undefined ||
    last === null) return [];
  const noticeDays = EXIT_POLICY_INITIAL.noticeDays;
  // The issue form's defaults, as HR's tab starts them.
  const { choices } = resolveChoice(CHOICE_INITIAL, EXIT_POLICY_INITIAL,
    noticeDays);
  const built = buildDoc({ route: "resignation", noticeDays,
    noticeServedDays: noticeDays, wage: wageOf(c, x.employeeId),
    settlement: { gratuity: x.result.gratuity,
      leavePay: x.result.leavePay },
    dues: undefined, choices });
  return [plainDoc({ id: SEED_DOC_ID, reference: referenceOf(ISSUED_ON, 1),
    employeeId: x.employeeId, route: "resignation", issuedBy: hr,
    issuedOn: ISSUED_ON, lastDay: dayMonth(last),
    payBy: dayMonth(addDays(last, DUE_DAYS)),
    noticeDays, noticeServedDays: noticeDays, choices,
    lines: built.lines, total: built.total,
    sign: { by: x.employeeId, on: last, method: "typed",
      typed: e.fullName },
    refusal: null, withdrawn: false })];
}

/** The slice the demo starts with: the seeded document, the counter
 * after it. Worked out when the start state is first read. */
export function exitDocStart(c: Company = tenantCompany()):
  ExitDocSlice {
  const docs = seedDocs(c);
  return { ...EXITDOC_INITIAL, settleDocs: docs,
    nextSettleDoc: docs.length + 1 };
}
