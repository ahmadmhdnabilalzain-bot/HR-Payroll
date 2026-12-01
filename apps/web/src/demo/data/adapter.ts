import { RUN_CHAIN_SEED } from "@payroll/demo-data/run-seed";
import { ACCESS_ROLES, accessUserRows } from "@payroll/demo-data";
import {
  applyIbanFix,
  approvalsInbox,
  costByDepartment,
  DEMO_AR_REVIEWED,
  DEMO_LABELS,
  employeeById,
  fakeIban,
  headline,
  isDemoLabelKey,
  issuesOf,
  overtimePreApprovals,
  payCalendar,
  PENSION_NOT_COMPUTED,
  sifSummary,
  type DemoCompany,
  type DemoIssue,
} from "@payroll/demo-data";
import { adaptAppraisal } from "./appraisal";
import { adaptBoard } from "./board";
import { adaptChecks } from "./checks";
import { adaptClock } from "./clock";
import { adaptFiles } from "./files";
import { adaptHiring } from "./hiring";
import { adaptFinish } from "./finish";
import { adaptPapers } from "./papers";
import { adaptMore } from "./more";
import { adaptVerify } from "./verify";
import { adaptExpiry } from "./expiry";
import { adaptPro } from "./pro";
import { adaptPolicies } from "./policies";
import { adaptSigning } from "./signing";
import { adaptIt } from "./it";
import { adaptFleet } from "./fleet";
import { adaptGrades } from "./grades";
import { adaptMessages } from "./messages";
import { adaptGovernance } from "./governance";
import { adaptOkr } from "./okr";
import { adaptWorkforce } from "./intel-workforce";
import { adaptIntelOps } from "./intel-ops";
import { adaptRecon } from "./recon";
import { adaptShifts } from "./shifts";
import { adaptRecruiting } from "./recruiting";
import { adaptEsign } from "./esign";
import { adaptMoves } from "./moves";
import { adaptHome } from "./home";
import { adaptPeople } from "./people";
import { adaptSafety } from "./safety";
import { adaptRequests } from "./requests";
import { adaptTalent } from "./talent";
import { adaptTeam } from "./team";
import type {
  Approval,
  DemoData,
  DemoSource,
  Employee,
  Issue,
  Localized,
} from "./types";
import { demoCompany } from "../../tenant/company";

/** A package label in both languages; unknown keys fail loudly. */
function label(key: string): Localized {
  if (!isDemoLabelKey(key)) throw new Error(`DEMO_NO_LABEL: ${key}`);
  return { en: DEMO_LABELS.en[key], ar: DEMO_LABELS.ar[key] };
}

/** English stands in where the package has no Arabic yet. */
const both = (en: string, ar = ""): Localized =>
  ({ en, ar: ar === "" ? en : ar });

function toIssue(x: DemoIssue, n: number): Issue {
  return { id: `${x.code}:${x.subjectId ?? x.employeeId ?? n}`,
    code: x.code, kind: x.kind, severity: x.severity,
    employeeId: x.employeeId, subjectId: x.subjectId, fixKind: x.fixKind,
    title: both(x.title), reason: both(x.plainReason.en, x.plainReason.ar),
    suggestedFix: both(x.suggestedFix.en, x.suggestedFix.ar) };
}

function toEmployee(c: DemoCompany, id: string): Employee {
  const e = employeeById(c, id);
  const dept = c.departments.find((d) => d.id === e.departmentId);
  return { id, name: { en: e.fullName, ar: e.fullNameAr ?? e.fullName },
    department: dept === undefined ? both("") : label(dept.labelKey),
    role: label(`job.${e.jobKey}`) };
}

function payRunApproval(c: DemoCompany) {
  const a = c.approvals.find((x) => x.kind === "pay-run");
  if (a === undefined) throw new Error("DEMO_NO_PAY_RUN_APPROVAL");
  return a;
}

/** The screens' view of one state of the demo company. */
export function adapt(c: DemoCompany): DemoData {
  const issues = issuesOf(c).map(toIssue);
  const approvals: Approval[] = approvalsInbox(c).map((a) => ({ id: a.id,
    kind: a.kind, employeeId: a.employeeId, title: label(a.titleKey),
    requestedOn: a.requestedOn, amountFils: a.amount,
    makerId: a.makerEmployeeId, checkerId: a.checkerEmployeeId,
    subjectId: a.subjectId }));
  const h = headline(c);
  const run = payRunApproval(c);
  const people = adaptPeople(c);
  const expiry = adaptExpiry(c);
  const pro = adaptPro(c);
  const crew: Approval[] = overtimePreApprovals(c).map((p) => ({
    id: p.id, kind: "overtime", employeeId: p.requestedBy,
    title: both(`Crew overtime for ${p.people.length} people, ` +
      p.display.date), requestedOn: c.asOf, amountFils: p.estimate,
    makerId: p.requestedBy, checkerId: people.approverOf(p.requestedBy),
    subjectId: p.id }));
  return {
    companyName: { en: c.company.name, ar: c.company.nameAr },
    arReviewed: DEMO_AR_REVIEWED,
    headline: () => ({
      runMonth: `${c.payRun.year}-${String(c.payRun.month)
        .padStart(2, "0")}`,
      netTotalFils: h.net, netNote: both(h.netNote),
      grossTotalFils: h.gross,
      deductionsFils: h.deductions,
      employerCostFils: c.payRun.totals.employerCost,
      sifTotalFils: h.sifTotal, heldNetFils: h.heldNet,
      headcount: h.payslips, activeToday: h.activeToday,
      sifPeople: sifSummary(c).employees,
      issuesOpen: h.issuesOpen, needsConfirmation: h.needsConfirmation,
      approvalsPending: h.pendingApprovals }),
    departments: () => costByDepartment(c).map((d) => ({
      id: d.departmentId, name: label(d.labelKey),
      headcount: d.headcount, costFils: d.gross })),
    issues: () => issues,
    heldIds: () => c.payRun.payslips.filter((s) => !s.sif.included)
      .map((s) => s.employeeId),
    badIbanIds: () => [...new Set(issues.filter((i) =>
      i.code === "IBAN_CHECKSUM" && i.employeeId !== null)
      .map((i) => i.employeeId ?? ""))],
    approvalsInbox: () => approvals,
    crewApprovals: () => crew,
    employee: (id) => toEmployee(c, id),
    employees: () => c.employees.map((e) => toEmployee(c, e.id)),
    // bb6: the one expiry feed (people's papers; licences are in
    // expiry.feed() only), so every surface counts the same rows.
    documents: () => expiry.feed().flatMap((d) => d.employeeId === null
      ? [] : [{ id: d.id, employeeId: d.employeeId, expiresOn: d.expiresOn,
        daysLeft: d.daysLeft, kind: label(`doc.${d.kind}`) }]),
    payCalendar: () => {
      const p = payCalendar(c);
      return { asOf: p.asOf, cutOff: p.cutOff, approveBy: p.approveBy,
        sifDue: p.salaryFileSent, payday: p.payday };
    },
    basis: () => ({ ruleSet: label("scope.rules"),
      pension: both(PENSION_NOT_COMPUTED.en, PENSION_NOT_COMPUTED.ar) }),
    runPeople: () => ({ makerId: run.makerEmployeeId,
      checkerId: run.checkerEmployeeId,
      financeId: RUN_CHAIN_SEED.financeEmployeeId,
      makerAt: RUN_CHAIN_SEED.makerAt,
      financeAt: RUN_CHAIN_SEED.financeAt }),
    people,
    papers: adaptPapers(c),
    team: adaptTeam(c),
    talent: adaptTalent(c),
    safety: adaptSafety(c),
    requests: adaptRequests(c),
    moves: adaptMoves(c),
    files: adaptFiles(c),
    clock: adaptClock(c),
    home: adaptHome(c),
    more: adaptMore(c),
    verify: adaptVerify(c),
    expiry,
    pro,
    finish: adaptFinish(c),
    esign: adaptEsign(c),
    checks: adaptChecks(c),
    hiring: adaptHiring(c, people.personas().managerId),
    policies: adaptPolicies(),
    signing: adaptSigning(c),
    it: adaptIt(c),
    fleet: adaptFleet(c),
    recruiting: adaptRecruiting(c),
    board: adaptBoard(c),
    grades: adaptGrades(c),
    messages: adaptMessages(c),
    recon: adaptRecon(c),
    appraisal: adaptAppraisal(c),
    shifts: adaptShifts(c),
    okr: adaptOkr(c),
    workforce: adaptWorkforce(c),
    governance: adaptGovernance(c),
    intelOps: adaptIntelOps(c),
  };
}

/** The company after the IBANs entered, each through applyIbanFix. */
export function withIbans(base: DemoCompany,
  ibans: Readonly<Record<string, string>>): DemoCompany {
  return Object.entries(ibans).reduce((c, [id, iban]) => {
    const r = applyIbanFix(c, id, iban);
    return r.ok ? r.demo : c;
  }, base);
}

export function buildDemoSource(): DemoSource {
  const base = demoCompany();
  const cache = new Map<string, DemoData>();
  return {
    at: (ibans) => {
      const key = JSON.stringify(Object.entries(ibans).sort());
      const hit = cache.get(key);
      if (hit !== undefined) return hit;
      const view = adapt(withIbans(base, ibans));
      cache.set(key, view);
      return view;
    },
    tryIban: (ibans, employeeId, iban) => {
      const r = applyIbanFix(withIbans(base, ibans), employeeId, iban);
      return r.ok ? { ok: true } : { ok: false, reason: both(r.reason) };
    },
    bankLetterIban: (employeeId) =>
      fakeIban(Number(employeeId.replace(/\D/g, ""))).value,
  };
}

/** One state for tests and tools: the company as built. */
export function buildDemoData(): DemoData {
  return adapt(demoCompany());
}

/** Seat id per employee, from the access data (directory sync reads it). */
export function seatIdsOf(c: DemoCompany): Map<string, string> {
  const seats = new Map<string, string>();
  for (const u of accessUserRows(c)) {
    const first = u.rolesText.split(", ")[0] ?? "";
    const role = ACCESS_ROLES.find((r) => r.label === first);
    seats.set(u.employeeId, role?.id ?? "employee");
  }
  return seats;
}

/** Seat label by seat id, for screens (directory sync). */
export function seatLabelOf(id: string): string {
  return ACCESS_ROLES.find((r) => r.id === id)?.label ?? id;
}
