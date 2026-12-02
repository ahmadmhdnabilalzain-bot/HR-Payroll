import type { GoalView } from "../../demo/data/team-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import m from "../../me/mine.module.css";
import { Avatar, ProgressBar, StatusChip } from "../../ui/kit";
import { FilterList } from "../../ui/templates";
import { X } from "./words";

const W = X.kpi;
const TONE = { done: "positive", "on-track": "neutral",
  "at-risk": "attention" } as const;

/**
 * E13, My KPIs: the viewer's own goals for the year, their
 * department's, and for a manager their team's. Read only: the targets
 * are set in the KPI library and the appraisal cycle.
 */
export function MyKpis() {
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const dept = data.people.person(me)?.departmentId ?? "";
  const team = new Set(data.people.people().filter((p) =>
    p.approverId === me).map((p) => p.id));
  const isMgr = state.role === "manager";
  const all = data.team.goals();
  const own = (g: GoalView): boolean => g.employeeId === me;
  const rows = all.filter((g) => own(g) || (g.kind === "department" &&
    g.departmentId === dept) || (isMgr && g.employeeId !== null &&
    team.has(g.employeeId)));
  // A goal has no page of its own. A row names a person, so it opens
  // that person's review: the viewer's own appraisal, or for a manager
  // a report's review in Team reviews (the seats that may open each).
  // Department goals name no person and stay plain rows.
  const openFor = (g: GoalView): string | undefined => {
    if (g.employeeId === null) return undefined;
    return g.employeeId === me ? hrefOf("me", "appraisal")
      : hrefOf("me", "team-reviews");
  };
  const segs = [
    { id: "mine", label: W.mine, match: own },
    ...(isMgr ? [{ id: "team", label: W.team, match: (g: GoalView) =>
      g.employeeId !== null && team.has(g.employeeId) &&
      g.employeeId !== me }] : []),
    { id: "dept", label: W.dept, match: (g: GoalView) =>
      g.kind === "department" },
    { id: "all", label: W.all, match: () => true },
  ];
  return (
    <FilterList title={W.title} lede={isMgr ? W.lede2 : W.lede}
      rows={rows} rowKey={(g) => g.id}
      searchText={(g) => `${g.title} ${g.employeeName ?? ""}`}
      rowHref={openFor}
      segments={segs}
      columns={[
        { key: "g", label: W.goal, render: (g) => (
          <span className={m.person}>
            {g.employeeId !== null && g.employeeName !== null && (
              <Avatar id={g.employeeId} name={g.employeeName} size={32} />)}
            <span className={m.goal}>
              <span>{g.title}</span>
              <span className={m.sub}>
                {g.employeeName ?? g.departmentText}, {W.due} {
                  g.dueOn.display}</span>
            </span>
          </span>) },
        { key: "p", label: W.progress, render: (g) => (
          <span className={m.goal}>
            <span>{g.progressText}</span>
            <ProgressBar label={`${g.progressPct}%`} max={100}
              value={g.progressPct} size="sm" />
          </span>) },
        { key: "s", label: W.status, render: (g) => (
          <StatusChip tone={TONE[g.status]}>{g.statusText}</StatusChip>) },
      ]}
      empty={W.none} />
  );
}
