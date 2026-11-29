import { daysBetweenIso, median, type Ctx } from "./source";

/**
 * Time to productivity (spec idea 3): a new hire's milestones against
 * the median of past hires in the same department, from the app's own
 * tasks, goals, training and joiner checklist. It is aggregate and
 * about the onboarding, not a score of the person (register L10): no
 * rank, no verdict word, and no attendance, location or message data.
 */
export type MilestoneId = "firstTask" | "fiveTasks" | "firstGoal" |
  "training" | "checklist";

export const MILESTONES: readonly { id: MilestoneId; label: string }[] = [
  { id: "firstTask", label: "First task done" },
  { id: "fiveTasks", label: "Five tasks done" },
  { id: "firstGoal", label: "First goal set" },
  { id: "training", label: "Training done" },
  { id: "checklist", label: "Joiner checklist complete" }];

export interface Milestone {
  id: MilestoneId;
  label: string;
  /** Reached (true) or not yet. */
  reached: boolean;
  /** Days from the start date, when the date was recorded. */
  days: number | null;
  /** True when the app holds the date it was reached on. */
  recorded: boolean;
  /** The median days of past hires, or null with too little history. */
  median: number | null;
  n: number;
}

export interface HireRamp {
  employeeId: string;
  startedOn: string;
  daysIn: number;
  milestones: Milestone[];
}

/** Under this many past hires no median is shown. */
export const MIN_HISTORY = 3;

/** People who started within a year of the demo's today. */
const WINDOW_DAYS = 365;

function reachedOf(c: Ctx, id: string, startedOn: string)
  : Record<MilestoneId, { reached: boolean; on: string | null }> {
  const mine = c.tasks.filter((t) => t.assigneeId === id &&
    t.phase === "done");
  const doneOn = mine.map((t) => c.s.taskDoneBy[t.id]?.on ?? null)
    .sort((a, b) => (a ?? "~").localeCompare(b ?? "~"));
  const goal = c.d.team.goals().some((g) => g.employeeId === id &&
    g.kind === "individual");
  const recs = c.d.talent.records({ employeeId: id });
  const trained = recs.length > 0 && recs.every((r) => r.status === "done");
  const trainedOn = trained ? recs.map((r) => r.completedOn?.iso ?? "")
    .sort().at(-1) ?? null : null;
  const join = c.d.moves.joiners().find((j) => j.employeeId === id);
  const checked = join !== undefined && join.items.length > 0 &&
    join.items.every((i) => i.state === "done");
  const checkedOn = checked ? join.items.map((i) => i.doneOn?.iso ?? "")
    .sort().at(-1) ?? null : null;
  void startedOn;
  return {
    firstTask: { reached: mine.length >= 1, on: doneOn[0] ?? null },
    fiveTasks: { reached: mine.length >= 5, on: doneOn[4] ?? null },
    firstGoal: { reached: goal, on: null },
    training: { reached: trained, on: trainedOn === "" ? null : trainedOn },
    checklist: { reached: checked, on: checkedOn === "" ? null : checkedOn },
  };
}

export function hiresOf(c: Ctx): HireRamp[] {
  const out: HireRamp[] = [];
  for (const p of c.staff) {
    const age = daysBetweenIso(p.joinedOn, c.asOf);
    if (age < 0 || age > WINDOW_DAYS) continue;
    const got = reachedOf(c, p.id, p.joinedOn);
    const past = c.d.intelOps.pastHires.filter((h) =>
      h.departmentId === p.departmentId);
    out.push({ employeeId: p.id, startedOn: p.joinedOn, daysIn: age,
      milestones: MILESTONES.map((m) => {
        const g = got[m.id];
        const days = g.on === null ? null : Math.max(0,
          daysBetweenIso(p.joinedOn, g.on));
        return { id: m.id, label: m.label, reached: g.reached, days,
          recorded: g.on !== null,
          median: past.length >= MIN_HISTORY ? median(past.map((h) =>
            h[m.id])) : null, n: past.length };
      }) });
  }
  return out.sort((a, b) => a.daysIn - b.daysIn ||
    a.employeeId.localeCompare(b.employeeId));
}

/** Whose milestones the viewer may open. */
export function visibleHires(c: Ctx, all: readonly HireRamp[]): HireRamp[] {
  const v = c.viewer;
  if (v.role === "it") return [];
  if (v.role === "hr" || v.role === "gm") return [...all];
  return all.filter((h) => h.employeeId === v.me ||
    (v.role === "manager" && v.reports.has(h.employeeId)));
}
