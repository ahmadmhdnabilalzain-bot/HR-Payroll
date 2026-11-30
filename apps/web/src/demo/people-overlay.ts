import type { OrgChartNode, OrgPerson } from "./data/team-types";
import type { Person } from "./data/people-types";
import type { DemoData, Employee } from "./data/types";
import type { NewHire } from "./more-state";
import type { DemoState } from "./state";
import type { AuditAddition } from "./audit-state";
import { leftBy, type LeftSource } from "../resign/left";
import {
  hireOfSlip,
  joinerBalance,
  joinerExplain,
  joinerPayslipView,
} from "./joiner-pay";

/**
 * The company as the session has changed it: people who joined and
 * details that were updated. Derived, never stored: a record is a
 * joiner while its sign-off stands (the General manager's "approve" on
 * the hire, not withdrawn), and a detail is updated while the profile
 * request's last step is "done". Take back, Undo and Reopen therefore
 * undo it everywhere, with nothing to clean up.
 *
 * `withSessionPeople` sits next to `withMe` in DemoProvider and wraps
 * `people`, `employee`, `employees` and `team`. It leaves `headline()`,
 * `departments()` and the pay run alone, so the untouched story and the
 * run's own figures never move: a joiner is listed in the pay run as
 * "joins next run" (`joinersOf`), with no amount.
 *
 * With nothing to overlay the input object itself is returned.
 */
export type OverlayState = Pick<DemoState, "newHires" | "decided" |
  "reqSteps" | "reqMade"> & LeftSource;

/** A person made in this session by a signed-off new employee record. */
export interface Joiner {
  id: string;
  name: string;
  number: string;
  /** The job and department, in words. */
  jobTitle: string;
  department: string;
  /** ISO, the first day. */
  startOn: string;
  /** True when the first day is after the demo's today. */
  upcoming: boolean;
  hire: NewHire;
}

/** A detail updated through a profile change request. */
export interface DetailLine {
  employeeId: string;
  requestId: string;
  fieldId: string;
  label: string;
  value: string;
  /** ISO date of the update and who did it. */
  on: string;
  by: string;
}

const NAME_FIELD = "name";

function liveHires(s: OverlayState): NewHire[] {
  return s.newHires.filter((h) => !h.withdrawn &&
    s.decided[h.approvalId] === "approve");
}

function addMonths(iso: string, n: number): string {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1 + n, d));
  return at.toISOString().slice(0, 10);
}

const slug = (name: string): string => name.toLowerCase()
  .replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");

/** The people the session added, newest record first. */
export function joinersOf(d: DemoData, s: OverlayState): Joiner[] {
  const hires = liveHires(s);
  if (hires.length === 0) return [];
  const o = d.more.options();
  const asOf = d.people.asOf;
  return hires.map((h) => ({ id: h.id, name: h.name, number: h.number,
    jobTitle: o.jobs.find((j) => j.jobKey === h.jobKey)?.title ?? h.jobKey,
    department: o.departments.find((x) => x.id === h.departmentId)?.text
      ?? h.departmentId,
    startOn: h.startOn, upcoming: h.startOn > asOf, hire: h }));
}

/**
 * The details people asked to change that HR has now updated (the
 * profile request's step is "done"), oldest first so the latest wins.
 */
export function detailsOf(d: DemoData, s: OverlayState): DetailLine[] {
  const done = (id: string) => s.reqSteps[id]?.status === "done"
    ? s.reqSteps[id] : undefined;
  const label = (fieldId: string): string =>
    d.requests.changeFields.find((f) => f.id === fieldId)?.label ?? fieldId;
  const out: DetailLine[] = [];
  for (const m of [...s.reqMade].reverse()) {
    const step = m.kind === "profile" ? done(m.id) : undefined;
    const fieldId = m.values["field"] ?? "";
    if (step === undefined || fieldId === "") continue;
    out.push({ employeeId: m.employeeId, requestId: m.id, fieldId,
      label: label(fieldId), value: m.values["proposed"] ?? "",
      on: step.on, by: step.by });
  }
  for (const r of d.requests.profileChanges()) {
    const step = done(r.id);
    if (step === undefined) continue;
    out.push({ employeeId: r.employeeId, requestId: r.id,
      fieldId: r.fieldId, label: r.field, value: r.proposed, on: step.on,
      by: step.by });
  }
  return out;
}

/** Details on file for one person: the latest value of each field. */
export function detailsFor(d: DemoData, s: OverlayState,
  employeeId: string): DetailLine[] {
  const latest = new Map<string, DetailLine>();
  for (const x of detailsOf(d, s)) {
    if (x.employeeId === employeeId) latest.set(x.fieldId, x);
  }
  return [...latest.values()];
}

/** The audit line for "Update the record" on a profile request. */
export function detailAudit(d: DemoData, who: { id: string; name: string },
  employeeId: string, label: string, requestId: string): AuditAddition {
  const name = d.employee(employeeId).name.en;
  return { action: "people.record-updated", area: "people",
    actorId: who.id, on: d.payCalendar().asOf,
    subject: { kind: "profile-change", id: requestId,
      label: `${label}, ${name}`, personId: employeeId },
    summary: `${who.name} updated the record for ${name}: ${label}.` };
}

/** Who decides a joiner's requests: a more senior colleague of the
 * same department, near them first; else the General manager (the same
 * rule as the package's `approverIn`, over the people as listed). */
function approverFor(h: NewHire, branch: string, people: readonly Person[],
  gmId: string): string {
  const senior = people.filter((x) => x.departmentId === h.departmentId &&
    x.grade > h.grade && x.status !== "left")
    .sort((a, b) => b.grade - a.grade);
  const local = senior.filter((x) => x.branch.en === branch);
  return (local[0] ?? senior[0])?.id ?? gmId;
}

const nonEmpty = (v: string | undefined, fallback: string): string =>
  v === undefined || v.trim() === "" ? fallback : v.trim();

function personFrom(d: DemoData, j: Joiner, people: readonly Person[]):
  Person {
  const h = j.hire;
  const o = d.more.options();
  const branch = o.places.find((x) => x.id === h.location)?.text
    ?? h.location;
  const asOf = d.people.asOf;
  const ends = addMonths(h.startOn, h.probationMonths);
  const [status, statusDate]: [Person["status"], string | null] =
    j.upcoming ? ["joining", h.startOn]
      : ends > asOf ? ["probation", ends] : ["active", null];
  const domain = people.find((x) => x.email.includes("@"))?.email
    .split("@")[1] ?? "";
  return { id: h.id, number: h.number,
    name: { en: h.name, ar: nonEmpty(h.nameAr, h.name) },
    role: { en: j.jobTitle, ar: nonEmpty(h.roleAr, j.jobTitle) },
    departmentId: h.departmentId,
    department: { en: j.department, ar: j.department },
    branch: { en: branch, ar: branch }, status, statusDate,
    joinedOn: h.startOn, leftOn: null, probationEndsOn: ends,
    grade: h.grade, nationality: h.nationality,
    // Asked on the form; a record from before that reads as male.
    gender: h.gender ?? "male", uaeNational: h.nationality === "AE",
    email: domain === "" ? "" : `${slug(h.name)}@${domain}`,
    emiratesIdMasked: "", ibanMasked: null,
    approverId: approverFor(h, branch, people, d.people.personas().gmId) };
}

function nodeOf(p: Person): OrgChartNode {
  return { employeeId: p.id, name: p.name.en, title: p.role.en,
    departmentText: p.department.en, locationText: p.branch.en,
    grade: p.grade, children: [] };
}

/** The chart with each joiner under the person who decides for them. */
function chartWith(root: OrgChartNode, add: readonly Person[]):
  OrgChartNode {
  const under = (n: OrgChartNode): OrgChartNode => {
    const kids = add.filter((p) => p.approverId === n.employeeId)
      .map(nodeOf);
    const children = n.children.map(under);
    return children.every((c, i) => c === n.children[i]) &&
      kids.length === 0 ? n : { ...n, children: [...children, ...kids] };
  };
  const out = under(root);
  const placed = new Set<string>();
  const walk = (n: OrgChartNode): void => {
    placed.add(n.employeeId);
    n.children.forEach(walk);
  };
  walk(out);
  const lost = add.filter((p) => !placed.has(p.id)).map(nodeOf);
  return lost.length === 0 ? out
    : { ...out, children: [...out.children, ...lost] };
}

// NEEDS NATIVE REVIEW
const scope = { en: "UAE mainland rules", ar: "قواعد البر الرئيسي" };
const ends = (j: Joiner): string => addMonths(j.startOn,
  j.hire.probationMonths);

const seen = new WeakMap<DemoData, { key: string; out: DemoData }>();

/** The key says whether the overlay changed since the last build. */
const keyOf = (j: readonly Joiner[], x: readonly DetailLine[]): string =>
  JSON.stringify([j.map((y) => [y.id, y.name, y.startOn, y.hire.grade,
    y.hire.departmentId, y.hire.location, y.hire.gender,
    y.hire.nameAr, y.hire.roleAr, String(y.hire.basic)]),
  x.map((y) => [y.requestId, y.value])]);

export function withSessionPeople(d: DemoData, s: OverlayState): DemoData {
  const joiners = joinersOf(d, s);
  const names = detailsOf(d, s).filter((x) => x.fieldId === NAME_FIELD);
  const left = leftBy(s, d.people.asOf, d.people.personas().gmId);
  if (joiners.length === 0 && names.length === 0 && left.size === 0) {
    return d;
  }
  const key = keyOf(joiners, names) + JSON.stringify([...left]);
  const hit = seen.get(d);
  if (hit !== undefined && hit.key === key) return hit.out;
  const rename = new Map(names.map((x) => [x.employeeId, x.value]));
  const base = d.people.people().map((p) => {
    const to = rename.get(p.id);
    const named = to === undefined || to === "" ? p
      : { ...p, name: { ...p.name, en: to } };
    const gone = left.get(p.id);
    return gone === undefined ? named : { ...named, status: "left" as const,
      statusDate: gone, leftOn: gone };
  });
  const added = joiners.map((j) => personFrom(d, j, base));
  const all = [...base, ...added];
  const byId = new Map(all.map((p) => [p.id, p]));
  const isNew = (id: string): boolean => added.some((p) => p.id === id);
  const orgPerson = (p: Person): OrgPerson =>
    ({ employeeId: p.id, name: p.name.en, title: p.role.en });
  const people: DemoData["people"] = { ...d.people,
    people: () => all, person: (id) => byId.get(id) ?? null,
    approverOf: (id) => byId.get(id)?.approverId ?? d.people.approverOf(id),
    payslip: (id) => {
      const j = joiners.find((x) => x.id === id);
      return j === undefined ? d.people.payslip(id)
        : joinerPayslipView(j.hire, ends(j), d.people.payslip(
          d.people.personas().employeeId)?.rulesScope ?? scope);
    },
    explain: (slipId, traceId, title, lang) => {
      const j = joiners.find((x) => x.id === hireOfSlip(slipId));
      return j === undefined
        ? d.people.explain(slipId, traceId, title, lang)
        : joinerExplain(j.hire, ends(j), traceId, title, lang,
          lang === "ar" ? nonEmpty(j.hire.nameAr, j.name) : j.name,
          (d.people.payslip(d.people.personas().employeeId)?.rulesScope
            ?? scope)[lang]);
    },
    documentsOf: (id) => isNew(id) ? [] : d.people.documentsOf(id),
    emiratesIdFull: (id) => isNew(id) ? null : d.people.emiratesIdFull(id),
    annualBalance: (id, uses) => {
      const j = joiners.find((x) => x.id === id);
      return j === undefined ? d.people.annualBalance(id, uses)
        : joinerBalance(j.hire, d.people.asOf);
    } };
  const employee = (id: string): Employee => {
    const p = byId.get(id);
    return p === undefined || (!isNew(id) && !rename.has(id))
      ? d.employee(id) : { id, name: p.name, department: p.department,
        role: p.role };
  };
  const team: DemoData["team"] = { ...d.team,
    chart: () => chartWith(renameChart(d.team.chart(), rename), added),
    directReports: (id) => [...d.team.directReports(id),
      ...added.filter((p) => p.approverId === id).map(orgPerson)],
    reportingLine: (id) => {
      const me = byId.get(id);
      if (me === undefined || !isNew(id)) return d.team.reportingLine(id);
      const boss = byId.get(me.approverId);
      return [...(boss === undefined ? [] : [orgPerson(boss)]),
        ...d.team.reportingLine(me.approverId)];
    },
    overview: () => {
      const o = d.team.overview();
      const soon = joiners.filter((j) => j.upcoming).length;
      return soon === 0 ? o : { ...o, upcomingJoiners:
        o.upcomingJoiners + soon };
    } };
  const out: DemoData = { ...d, people, team, employee,
    employees: () => [...d.employees().map((e) => employee(e.id)),
      ...added.map((p) => employee(p.id))] };
  seen.set(d, { key, out });
  return out;
}

function renameChart(n: OrgChartNode, rename: ReadonlyMap<string, string>):
  OrgChartNode {
  if (rename.size === 0) return n;
  const to = rename.get(n.employeeId);
  return { ...n, ...(to === undefined || to === "" ? {} : { name: to }),
    children: n.children.map((k) => renameChart(k, rename)) };
}

/** A row of the headcount report (reports/types.ts DeptHeads). */
interface HeadRow { name: string; joined: number; now: number }

/**
 * The headcount report with the session's joiners added to their
 * department's "Joined" and "Now". Rows are the report's own; a joiner
 * whose department is not in the report is left out of the rows.
 */
export function headsWithJoiners<T extends HeadRow>(rows: readonly T[],
  total: T, joiners: readonly Joiner[]):
  { rows: T[]; total: T } {
  const by = new Map<string, number>();
  for (const j of joiners) by.set(j.department, (by.get(j.department) ?? 0)
    + 1);
  const out = rows.map((r) => {
    const n = by.get(r.name) ?? 0;
    return n === 0 ? r : { ...r, joined: r.joined + n, now: r.now + n };
  });
  const n = out.reduce((sum, r, i) => sum + (r.now - (rows[i]?.now ?? 0)),
    0);
  return { rows: out,
    total: n === 0 ? total : { ...total, joined: total.joined + n,
      now: total.now + n } };
}
