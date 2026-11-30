import { formatAed } from "@payroll/engine";
import { displayDate } from "./display";
import { letters, warnings } from "./papers";
import { employeeById, payslipByEmployee } from "./selectors";
import type { DemoCompany } from "./types";
import { departmentText, jobTitleText } from "./wp3";
import { sha256Hex } from "./wp7";
import { SalaryFile, salaryFile, theEmployer } from "./workforce";

/**
 * Idea 4 (spec 4): the evidence binder. Pure: the web side gathers what
 * lives in session state (policy acknowledgements, audit rows) and
 * hands it in; everything else is read from the company. The content
 * hash is over the CANONICAL content (the sections as compiled, before
 * any masking): a copy with hidden amounts carries the same code, and
 * the file says so. It is a record of what the system holds. It makes
 * no claim about admissibility or about any dispute.
 */

export const BINDER_REASONS: readonly { id: string; label: string }[] =
  [{ id: "dispute-filed", label: "A labour dispute has been filed" },
    { id: "dispute-expected", label: "A dispute is expected" },
    { id: "disciplinary", label: "A disciplinary process is open" },
    { id: "exit", label: "A contested exit or settlement" },
    { id: "audit", label: "A review asked for the records" }];

export const BINDER_DISCLAIMER = "This file is a record of what the " +
  "system holds on the date shown. It makes no claim about whether it " +
  "would be accepted in any proceeding, and it is not legal advice.";

export interface BinderTable { columns: string[]; rows: string[][] }

export interface BinderSection {
  id: string;
  title: string;
  paragraphs: string[];
  table?: BinderTable;
  /** Shows pay: masked while amounts are hidden. */
  pay: boolean;
}

export interface BinderInput {
  employeeId: string;
  /** Whether this tenant uses WPS (never for a bank). */
  usesWps: boolean;
  /** The route is not confirmed (an insurer, register SP01). */
  wpsUnconfirmed?: boolean;
  acks: readonly { title: string; version: string;
    on: string | null }[];
  trail: readonly { when: string; who: string; summary: string }[];
}

export interface BinderDoc {
  employeeId: string;
  employeeName: string;
  compiledOn: string;
  sections: BinderSection[];
  hash: string;
  code: string;
}

const late = (clockIn: string): boolean =>
  Number(clockIn.slice(11, 13)) * 60 + Number(clockIn.slice(14, 16)) >
  8 * 60 + 15;

/** "VB-1A2B-3C4D-5E6F" from the first twelve hex digits of the hash. */
export const codeOfHash = (hash: string): string => "VB-" +
  hash.slice(0, 12).toUpperCase().replace(/(.{4})/g, "$1-")
    .replace(/-$/, "");

export function buildBinder(c: DemoCompany, input: BinderInput,
  compiledOn: string): BinderDoc {
  const e = employeeById(c, input.employeeId);
  const sections: BinderSection[] = [];
  sections.push({ id: "person", title: "The person", pay: false,
    paragraphs: [], table: { columns: ["Item", "Record"], rows: [
      ["Name", e.fullName], ["Staff number", e.number],
      ["Job", jobTitleText(e.jobKey)],
      ["Department", departmentText(e.departmentId)],
      ["Joined", displayDate(e.joiningDate)],
      ["Left", e.leavingDate === null ? "Still employed"
        : displayDate(e.leavingDate)],
      ["Emirates ID", e.emiratesId.masked]] } });
  const ws = warnings(c).filter((w) => w.employeeId === e.id);
  sections.push({ id: "warnings", title: "Warnings", pay: false,
    paragraphs: ws.length === 0 ? ["No warnings are on file."] : [
      "Only a warning marked issued has been signed and given."],
    ...(ws.length === 0 ? {} : { table: { columns: ["Level", "Reason",
      "Status"], rows: ws.map((w) => [w.level, w.reason,
      w.status === "closed" ? "Issued and closed"
        : "Draft, not issued"]) } }) });
  const days = c.attendance.filter((a) => a.employeeId === e.id);
  const count = (s: string): number => days.filter((d) =>
    d.status === s).length;
  const lates = days.filter((d) => d.clockIn !== null && late(d.clockIn));
  sections.push({ id: "attendance", title: "Attendance, October 2026",
    pay: false, paragraphs: [], table: { columns: ["Item", "Days"], rows: [
      ["Present", String(count("present"))],
      ["On leave", String(count("leave"))],
      ["Absent, unpaid", String(count("absent-unpaid"))],
      ["Arrived after 08:15", String(lates.length)]] } });
  const slip = payslipByEmployee(c, e.id);
  const rows: string[][] = slip === null ? [] : [
    ["Gross pay", formatAed(slip.payslip.gross)],
    ["Deductions", formatAed(slip.payslip.totalDeductions)],
    ["Net pay", formatAed(slip.payslip.net)]];
  sections.push({ id: "pay", pay: true,
    title: input.usesWps ? `Payslip and ${salaryFile()} entry` : "Payslip",
    paragraphs: [...(slip === null
      ? ["No payslip is on file for this month."] : []),
    ...(input.usesWps && input.wpsUnconfirmed === true
      ? [`Whether the ${salaryFile()} route applies to ` +
        `${theEmployer()} is not confirmed; ${theEmployer()} decides.`]
      : [])], ...(rows.length === 0 ? {} : { table: { columns: ["Line",
      "Amount"], rows: [...rows, ...(input.usesWps && slip !== null ? [
        [`${SalaryFile()}`, slip.sif.included ? "Included in the file"
          : `Held: ${slip.sif.reason}`],
        ["Account", e.iban === null ? "None on file" : e.iban.masked]]
        : [])] } }) });
  sections.push({ id: "policies", title: "Policy acknowledgements",
    pay: false, paragraphs: input.acks.length === 0
      ? ["No policy has been acknowledged."] : [],
    ...(input.acks.length === 0 ? {} : { table: { columns: ["Policy",
      "Version", "Acknowledged"], rows: input.acks.map((a) => [a.title,
      a.version, a.on === null ? "Not yet" : displayDate(a.on)]) } }) });
  const ls = letters(c).filter((l) => l.employeeId === e.id);
  sections.push({ id: "letters", title: "Letters", pay: false,
    paragraphs: ls.length === 0 ? ["No letters are on file."] : [],
    ...(ls.length === 0 ? {} : { table: { columns: ["Letter", "Asked",
      "Status", "Reference"], rows: ls.map((l) => [l.display.kind,
      displayDate(l.requestedOn), l.display.status,
      l.reference.masked]) } }) });
  sections.push({ id: "trail", title: "Audit trail excerpts", pay: false,
    paragraphs: input.trail.length === 0
      ? ["The trail holds no entry about this person."] : [],
    ...(input.trail.length === 0 ? {} : { table: { columns: ["When",
      "Who", "Entry"], rows: input.trail.map((t) => [t.when, t.who,
      t.summary]) } }) });
  const hash = sha256Hex(JSON.stringify({ e: e.id, sections }));
  return { employeeId: e.id, employeeName: e.fullName, compiledOn,
    sections, hash, code: codeOfHash(hash) };
}

/** Who may open a binder: the HR manager and the General manager. */
export const mayOpenBinder = (role: string): boolean =>
  role === "hr" || role === "gm";

/** The reason is real: a listed reason and a note of some length. */
export function reasonProblem(reasonId: string, note: string): string | null {
  if (!BINDER_REASONS.some((r) => r.id === reasonId)) {
    return "Pick the reason for opening this case.";
  }
  return note.trim().length < 10 ? "Add a line on the case, at least " +
    "10 characters." : null;
}
