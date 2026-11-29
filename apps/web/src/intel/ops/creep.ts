import type { OpsEvent } from "../../demo/intel-ops-state";
import { addDaysIso, type Ctx } from "./source";

/**
 * The role-creep indicator (spec idea 6). It compares the work a person
 * was actually given (tasks in a window) with their role profile and
 * raises a PROMPT for HR and the line manager to review the role or the
 * grade. It never changes a grade, shows its basis, and fires only above
 * a tenant threshold with a minimum count of items, so one odd task
 * never raises anything (register L11).
 */
const WINDOW_BEFORE = 60;
const WINDOW_AFTER = 30;

const STOP = new Set(["the", "and", "for", "with", "from", "that", "this",
  "into", "your", "their", "have", "will", "are", "was", "all", "any",
  "not", "its", "per", "new", "old", "one", "two", "out", "off", "day",
  "week", "month", "year", "task", "work", "make", "keep", "make"]);

/** Lower-case words of four letters or more, without filler. */
export function wordsOf(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of text.toLowerCase().split(/[^a-z]+/)) {
    if (w.length >= 4 && !STOP.has(w)) {
      out.add(w.endsWith("s") && w.length > 4 ? w.slice(0, -1) : w);
    }
  }
  return out;
}

const overlap = (a: ReadonlySet<string>, b: ReadonlySet<string>): string[] =>
  [...a].filter((x) => b.has(x));

export interface CreepItem {
  id: string;
  title: string;
  due: string;
  /** The profile line it matches, or null when none does. */
  matched: string | null;
  /** The role it looks like, when it belongs to a higher one. */
  higherRole: string | null;
}

export type CreepState = "open" | "booked" | "declined";

export interface Creep {
  employeeId: string;
  roleTitle: string;
  gradeText: string;
  items: CreepItem[];
  outside: CreepItem[];
  sharePct: number;
  /** True when the threshold and the minimum count are both met. */
  prompt: boolean;
  state: CreepState;
  reason: string | null;
  basis: string;
}

function stateOf(log: readonly OpsEvent[], id: string)
  : { state: CreepState; reason: string | null } {
  let out: { state: CreepState; reason: string | null } =
    { state: "open", reason: null };
  for (const e of log) {
    if (e.kind === "cr-book" && e.employeeId === id) {
      out = { state: "booked", reason: null };
    } else if (e.kind === "cr-decline" && e.employeeId === id) {
      out = { state: "declined", reason: e.reason };
    }
  }
  return out;
}

export function creepOf(c: Ctx, employeeId: string): Creep | null {
  const role = c.d.grades.roleOf(employeeId);
  const person = c.person(employeeId);
  if (role === null || person === undefined) return null;
  const from = addDaysIso(c.asOf, -WINDOW_BEFORE);
  const to = addDaysIso(c.asOf, WINDOW_AFTER);
  const own = role.responsibilities.map((r) => ({ line: r,
    words: wordsOf(r) }));
  const scope = wordsOf(`${role.purpose} ${role.kpis.join(" ")}`);
  const higher = c.d.grades.roles().filter((r) => r.jobKey !== role.jobKey &&
    r.starting.grade > role.starting.grade).flatMap((r) =>
    r.responsibilities.map((line) => ({ title: r.title, words: wordsOf(
      line) })));
  const items: CreepItem[] = c.tasks.filter((t) =>
    t.assigneeId === employeeId && t.dueDate >= from && t.dueDate <= to)
    .map((t) => {
      const w = wordsOf(`${t.title} ${t.note}`);
      const hit = own.find((o) => overlap(w, o.words).length > 0);
      const inScope = overlap(w, scope).length > 0;
      const own2 = t.linkedTo !== null && t.linkedTo.type === "goal" &&
        t.linkedTo.id.startsWith(`goal-${role.departmentId.replace(
          /^dept-/, "")}-`);
      const hi = higher.find((h) => overlap(w, h.words).length >= 2);
      return { id: t.id, title: t.title, due: t.dueDate,
        matched: hit?.line ?? (own2 ? "A goal of the department" : null) ??
          (inScope ? role.purpose : null),
        higherRole: hit === undefined && !own2 && hi !== undefined
          ? hi.title : null };
    });
  const outside = items.filter((i) => i.matched === null);
  const sharePct = items.length === 0 ? 0 : Math.round(100 *
    outside.length / items.length);
  const th = c.set.creep;
  const st = stateOf(c.s.ops.log, employeeId);
  return { employeeId, roleTitle: role.title,
    gradeText: `Grade ${String(person.grade)} (${role.gradeRange})`,
    items, outside, sharePct,
    prompt: outside.length >= th.minItems && sharePct >= th.sharePct,
    state: st.state, reason: st.reason,
    basis: `${String(items.length)} tasks due between ${from} and ${to} ` +
      `matched against ${String(role.responsibilities.length)} ` +
      `responsibilities, the purpose and the KPIs of the ${role.title} ` +
      "profile, by shared words. It is a prompt to look, not a finding." };
}

/** Everyone the viewer may see a row for: HR and GM all, a manager theirs. */
export function creepRows(c: Ctx): Creep[] {
  const v = c.viewer;
  if (v.role !== "hr" && v.role !== "gm" && v.role !== "manager") return [];
  return c.staff.filter((p) => v.role !== "manager" ||
    v.reports.has(p.id)).map((p) => creepOf(c, p.id))
    .filter((x): x is Creep => x !== null && x.items.length > 0)
    .sort((a, b) => Number(b.prompt) - Number(a.prompt) ||
      b.outside.length - a.outside.length ||
      a.employeeId.localeCompare(b.employeeId));
}
