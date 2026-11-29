import type { OpsEvent } from "../../demo/intel-ops-state";
import { okrView } from "../../okr/store";
import { annualNow } from "../../demo/time-off";
import { requestRows } from "../../demo/time-off";
import { addDaysIso, type Ctx } from "./source";

/**
 * The 1-on-1 copilot (spec idea 4). Two views of one meeting, cut in
 * the selector, never in the screen:
 *   - the BRIEF and the private notes exist only for the line manager;
 *   - the SHARED view (agenda, actions, date) is what the employee
 *     reads, and its object has no field that could hold a private note.
 * Everything in a brief is read from the app's own records (goals,
 * key results, tasks, leave, recognition notes, the last meeting). No
 * Slack or Jira reading, no recording (register L09).
 */

export const pairKey = (managerId: string, employeeId: string): string =>
  `${managerId}>${employeeId}`;

type Ev<K extends OpsEvent["kind"]> = Extract<OpsEvent, { kind: K }>;
const evs = <K extends OpsEvent["kind"]>(c: Ctx, kind: K, id: string)
  : Ev<K>[] => c.s.ops.log.filter((e): e is Ev<K> => e.kind === kind &&
  (e as unknown as { meetingId?: string }).meetingId === id);

/** The meetings of a pair marked held (typed). */
const heldOf = (c: Ctx, key: string): Ev<"oo-held">[] =>
  c.s.ops.log.filter((e): e is Ev<"oo-held"> => e.kind === "oo-held" &&
    e.meetingId.startsWith(`${key}#`));

/** The meeting being prepared: the pair's id and how many were held. */
export function upcomingId(c: Ctx, managerId: string, employeeId: string)
  : string {
  const key = pairKey(managerId, employeeId);
  return `${key}#${String(heldOf(c, key).length)}`;
}

export interface AgendaItem { seq: number; by: string; text: string }
export interface AgreedAction { seq: number; text: string; ownerId: string;
  due: string; taskId: string; done: boolean }

/** What both people may read about the next meeting. */
export interface SharedView {
  id: string;
  managerId: string;
  employeeId: string;
  date: string | null;
  time: string | null;
  agenda: AgendaItem[];
  actions: AgreedAction[];
  /** Questions left open last time, carried over (shared, by design). */
  carried: string[];
}

export interface PastMeeting { id: string; managerId: string;
  employeeId: string; on: string }

/** The line manager of a person (the approver in the staff list). */
export const managerOf = (c: Ctx, employeeId: string): string | null =>
  c.person(employeeId)?.approverId ?? null;

/** The seeded meetings plus the ones marked held here. */
export function pastMeetings(c: Ctx, managerId: string, employeeId: string)
  : PastMeeting[] {
  const seeded = c.d.intelOps.meetings.filter((m) =>
    m.managerId === managerId && m.employeeId === employeeId)
    .map((m) => ({ id: m.id, managerId, employeeId, on: m.on }));
  const key = pairKey(managerId, employeeId);
  const made = heldOf(c, key).map((e) => ({ id: e.meetingId,
    managerId, employeeId, on: e.on }));
  return [...seeded, ...made].sort((a, b) => a.on.localeCompare(b.on));
}

export function sharedView(c: Ctx, managerId: string, employeeId: string)
  : SharedView {
  const id = upcomingId(c, managerId, employeeId);
  const plan = [...evs(c, "oo-plan", id)].pop();
  const last = c.d.intelOps.meetings.filter((m) => m.managerId ===
    managerId && m.employeeId === employeeId).at(-1);
  const held = heldOf(c, pairKey(managerId, employeeId)).length;
  return { id, managerId, employeeId, date: plan?.date ?? null,
    time: plan?.time ?? null,
    agenda: evs(c, "oo-agenda", id).map((e) => ({ seq: e.seq, by: e.by,
      text: e.text })),
    actions: evs(c, "oo-action", id).map((e) => ({ seq: e.seq,
      text: e.text, ownerId: e.ownerId, due: e.due, taskId: e.taskId,
      done: c.tasks.find((t) => t.id === e.taskId)?.phase === "done" })),
    carried: held === 0 ? last?.openQuestions ?? [] : [] };
}

/** The manager's own notes for the meeting: nobody else's to read. */
export function privateNotes(c: Ctx, managerId: string, employeeId: string)
  : { seq: number; text: string }[] {
  if (c.viewer.me !== managerId || c.viewer.readOnly) return [];
  const id = upcomingId(c, managerId, employeeId);
  const held = heldOf(c, pairKey(managerId, employeeId)).length > 0;
  const seed = held ? [] : c.d.intelOps.meetings.filter((m) =>
    m.managerId === managerId && m.employeeId === employeeId).map((m) =>
    ({ seq: 0, text: m.privateNote }));
  return [...seed, ...evs(c, "oo-note", id).filter((e) => e.by ===
    managerId).map((e) => ({ seq: e.seq, text: e.text }))];
}

export interface Brief {
  employeeId: string;
  goals: { title: string; progressText: string; status: string }[];
  krs: { title: string; daysSince: number; status: string }[];
  tasks: { open: number; overdue: { title: string; due: string }[];
    soon: { title: string; due: string }[] };
  leave: { availableDays: number | null; nextBooked: string | null;
    waiting: number };
  recognition: { from: string; on: string; text: string }[];
  lastMeeting: { on: string; open: string[] } | null;
  /** What was read, in words (shown as the brief's basis). */
  basis: string[];
}

/** May this viewer prepare a brief for this person? Their line manager. */
export const mayBrief = (c: Ctx, employeeId: string): boolean =>
  !c.viewer.readOnly && managerOf(c, employeeId) === c.viewer.me;

/** The private brief: null unless the viewer is the line manager. */
export function briefFor(c: Ctx, employeeId: string): Brief | null {
  if (!mayBrief(c, employeeId)) return null;
  const mine = c.tasks.filter((t) => t.assigneeId === employeeId &&
    t.phase !== "done");
  const horizon = addDaysIso(c.asOf, 14);
  const rows = requestRows(c.d, c.s).filter((r) =>
    r.employeeId === employeeId);
  const next = rows.filter((r) => r.state === "booked" &&
    r.endDate >= c.asOf).sort((a, b) => a.startDate.localeCompare(
    b.startDate))[0];
  const view = okrView(c.d, c.s);
  const past = pastMeetings(c, c.viewer.me, employeeId).at(-1);
  const seeded = c.d.intelOps.meetings.filter((m) => m.managerId ===
    c.viewer.me && m.employeeId === employeeId).at(-1);
  return {
    employeeId,
    goals: c.d.appraisal.goals(employeeId).map((g) => ({ title: g.title,
      progressText: `${String(g.progressPct)}% of target`,
      status: g.status })),
    krs: view.krs.filter((k) => k.ownerId === employeeId).map((k) => ({
      title: k.title, daysSince: k.daysSince, status: k.status })),
    tasks: { open: mine.length,
      overdue: mine.filter((t) => t.phase === "overdue").map((t) => ({
        title: t.title, due: t.dueDate })),
      soon: mine.filter((t) => t.phase !== "overdue" &&
        t.dueDate <= horizon).map((t) => ({ title: t.title,
        due: t.dueDate })) },
    leave: { availableDays: annualNow(c.d, c.s, employeeId)?.availableDays
      ?? null, nextBooked: next?.startDate ?? null,
    waiting: rows.filter((r) => r.state === "waiting").length },
    recognition: c.d.intelOps.recognition.filter((r) =>
      r.employeeId === employeeId).map((r) => ({ from: c.name(r.fromId),
      on: r.on, text: r.text })),
    lastMeeting: past === undefined ? null : { on: past.on,
      open: seeded?.openQuestions ?? [] },
    basis: ["goals and key results", "tasks and due dates",
      "leave balance and requests", "recognition notes",
      "the last meeting's open questions"],
  };
}

/** Meetings HR may list: that one took place, never what was said. */
export function heldList(c: Ctx): PastMeeting[] {
  return c.staff.flatMap((p) => {
    const m = managerOf(c, p.id);
    return m === null ? [] : pastMeetings(c, m, p.id);
  }).sort((a, b) => b.on.localeCompare(a.on));
}
