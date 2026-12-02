import type { OpsEvent } from "../../demo/intel-ops-state";
import { addDaysIso, type Ctx } from "./source";

/**
 * The bus-factor tester (spec idea 1). For each capability (a skill,
 * an approval authority, a system right, a project's open work, a
 * role) it counts the people who hold it and are not away. One is a
 * single point of failure, two is thin. A row is about the capability,
 * never about a person's worth or behaviour (register L16), and it
 * reads only role metadata: no message or document content.
 */
export type CapKind = "skill" | "approval" | "access" | "project" | "role";
export type Level = "uncovered" | "single" | "thin";
export type RiskState = "open" | "booked" | "declined";

export interface Proposal {
  successorId: string;
  title: string;
  dueDate: string;
  note: string;
}

export interface Risk {
  id: string;
  kind: CapKind;
  label: string;
  /** Everyone who holds it (anyone not left). */
  holders: string[];
  /** Holders and delegates who are not away today. */
  covering: string[];
  level: Level;
  /** What was read, in one sentence. */
  basis: string;
  proposal: Proposal | null;
  state: RiskState;
  taskId: string | null;
  /** Why the plan was declined, when it was (decline-reason.ts). */
  declineReason: string | null;
}

const KIND_ORDER: Record<CapKind, number> = { approval: 0, access: 1,
  skill: 2, project: 3, role: 4 };
const LEVEL_ORDER: Record<Level, number> = { uncovered: 0, single: 1,
  thin: 2 };

/** Job keys behind each signing role (a role with no job has no one). */
const SIGN_JOB: Readonly<Record<string, string | null>> = {
  hr: "hr-manager", "hr-officer": "hr-officer", gm: "general-manager",
  it: "it-manager", "it-officer": "systems-engineer", deputy: null };

const SIGN_WORD: Readonly<Record<string, string>> = { hr: "HR manager",
  "hr-officer": "HR officer", gm: "General manager", it: "IT manager",
  "it-officer": "IT officer", deputy: "Deputy General manager" };

const levelOf = (n: number): Level | null => n === 0 ? "uncovered"
  : n === 1 ? "single" : n === 2 ? "thin" : null;

/** The log's last word on a capability: booked, declined, or open. */
function stateOf(log: readonly OpsEvent[], capId: string): Last {
  let out: Last = { state: "open", taskId: null, reason: null };
  for (const e of log) {
    if (e.kind === "bf-book" && e.capId === capId) {
      out = { state: "booked", taskId: e.taskId, reason: null };
    } else if (e.kind === "bf-decline" && e.capId === capId) {
      out = { state: "declined", taskId: null, reason: e.reason };
    }
  }
  return out;
}

/** The last word on one capability, as the list reads it. */
interface Last {
  state: RiskState;
  taskId: string | null;
  reason: string | null;
}

/** Everyone's open work, to pick the lighter successor. */
const load = (c: Ctx, id: string): number => c.tasks.filter((t) =>
  t.assigneeId === id && t.phase !== "done").length;

/**
 * Who could be trained: not a holder, not away, same department as a
 * holder first, then the lighter workload, then the id (stable).
 */
function successorFor(c: Ctx, holders: readonly string[],
  also: readonly string[] = []): string | null {
  const depts = new Set(holders.map((h) => c.person(h)?.departmentId));
  const pool = c.staff.filter((p) => !holders.includes(p.id) &&
    !also.includes(p.id) && !c.away.has(p.id) && p.status !== "joining");
  const ranked = [...pool].sort((a, b) =>
    Number(depts.has(b.departmentId)) - Number(depts.has(a.departmentId)) ||
    load(c, a.id) - load(c, b.id) || a.id.localeCompare(b.id));
  return ranked[0]?.id ?? null;
}

function risk(c: Ctx, kind: CapKind, key: string, label: string,
  holders: string[], delegates: string[], basis: string): Risk | null {
  const alive = new Set(c.staff.map((p) => p.id));
  const hs = holders.filter((h) => alive.has(h));
  const covering = [...new Set([...hs, ...delegates.filter((x) =>
    alive.has(x))])].filter((x) => !c.away.has(x));
  const level = levelOf(covering.length);
  if (level === null) return null;
  const id = `${kind}:${key}`;
  const s = stateOf(c.s.ops.log, id);
  const succ = successorFor(c, hs, delegates);
  const proposal: Proposal | null = succ === null || hs.length === 0
    ? null : { successorId: succ, title: `Cross-train on ${label}: ` +
      `shadow ${c.name(hs[0]!)}`, dueDate: addDaysIso(c.asOf, 30),
    note: `Proposed by the bus-factor list: ${basis}` };
  return { id, kind, label, holders: hs, covering, level, basis, proposal,
    state: s.state, taskId: s.taskId, declineReason: s.reason };
}

export function risksOf(c: Ctx): Risk[] {
  const out: (Risk | null)[] = [];
  // Approval authority: who signs each request type, by role.
  const rows = c.d.signing.table;
  const used = new Map<string, number>();
  for (const r of rows) {
    for (const st of r.steps) used.set(st.role, (used.get(st.role) ?? 0) + 1);
  }
  for (const [role, n] of used) {
    if (!(role in SIGN_JOB)) continue;
    const job = SIGN_JOB[role];
    const holders = job === null ? [] : c.d.grades.roles()
      .find((x) => x.jobKey === job)?.holderIds ?? [];
    const dj = SIGN_JOB[c.d.signing.delegateOf[role as never] as string];
    const delegates = dj === null || dj === undefined ? [] : c.d.grades
      .roles().find((x) => x.jobKey === dj)?.holderIds ?? [];
    out.push(risk(c, "approval", role, `Signs as ${SIGN_WORD[role] ??
      role}`, [...holders], [...delegates],
    `${String(n)} request types name this signer; held by ` +
      `${String(holders.length)}, with ${String(delegates.length)} in ` +
      "the delegate role."));
  }
  // System access: admin roles held by one person.
  for (const role of c.d.intelOps.accessRoles) {
    const holders = c.d.intelOps.access.filter((a) =>
      a.roleIds.includes(role.id)).map((a) => a.employeeId);
    if (holders.length === 0) continue;
    out.push(risk(c, "access", role.id, `System role: ${role.label}`,
      holders, [], `The access list gives this admin role to ` +
      `${String(holders.length)} ${holders.length === 1 ? "person"
        : "people"}.`));
  }
  // Skills: people who meet the required level.
  for (const sk of c.d.talent.skills()) {
    const rows2 = c.d.talent.skillMatrix();
    const holders = rows2.filter((r) => r.skills.some((x) =>
      x.skillId === sk.id && x.gap === 0)).map((r) => r.employeeId);
    const any = rows2.some((r) => r.skills.some((x) => x.skillId === sk.id));
    if (!any || holders.length > 2) continue;
    out.push(risk(c, "skill", sk.id, `Skill: ${sk.name}`, holders, [],
      `${String(holders.length)} ${holders.length === 1 ? "person meets"
        : "people meet"} the level the grade needs (skill matrix).`));
  }
  // Projects: open tasks all held by one or two people.
  const byProject = new Map<string, { label: string; ids: string[] }>();
  for (const t of c.tasks) {
    if (t.phase === "done" || t.linkedTo === null ||
      t.linkedTo.type !== "project") continue;
    const e = byProject.get(t.linkedTo.id) ?? { label: t.linkedTo.label,
      ids: [] };
    e.ids.push(t.assigneeId);
    byProject.set(t.linkedTo.id, e);
  }
  for (const [pid, e] of byProject) {
    if (e.ids.length < 2) continue;
    out.push(risk(c, "project", pid, `Project: ${e.label}`,
      [...new Set(e.ids)], [], `${String(e.ids.length)} open tasks, all ` +
      "assigned to the people listed."));
  }
  // Roles held by one person.
  for (const r of c.d.grades.roles()) {
    if (r.holderIds.length !== 1 || r.responsibilities.length === 0) continue;
    out.push(risk(c, "role", r.jobKey, `Role: ${r.title}`, r.holderIds, [],
      `Only one person holds this role; its profile lists ` +
      `${String(r.responsibilities.length)} responsibilities.`));
  }
  return out.filter((r): r is Risk => r !== null).sort((a, b) =>
    LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] ||
    KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.id.localeCompare(b.id));
}

/**
 * The rows a viewer may see: the office and the chairman see all; a
 * manager sees the rows that touch their team (a holder or the person
 * proposed); everyone else none. Pure, so a test reads it.
 */
export function visibleRisks(c: Ctx, all: readonly Risk[]): Risk[] {
  const v = c.viewer;
  if (v.role === "hr" || v.role === "gm") return [...all];
  if (v.role !== "manager") return [];
  return all.filter((r) => r.holders.some((h) => v.reports.has(h)) ||
    (r.proposal !== null && v.reports.has(r.proposal.successorId)));
}

export const isOpen = (r: Risk): boolean => r.state === "open";

/** A booked plan's task: done or not (for the "in progress" word). */
export function bookedDone(c: Ctx, r: Risk): boolean {
  return c.tasks.find((x) => x.id === r.taskId)?.phase === "done";
}
