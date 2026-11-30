import { hiresOf, visibleHires, type Milestone } from "./ramp";
import { Empty } from "../../ui/templates";
import { Basis, Page, useOps } from "./ui";
import s from "./ops.module.css";

function line(m: Milestone, daysIn: number): string {
  const med = m.median === null ? `Not enough past hires to compare (` +
    `${String(m.n)} so far).` : `Past hires: median day ` +
    `${String(m.median)}, from ${String(m.n)} hires.`;
  if (m.reached) {
    return `${m.recorded ? `Reached on day ${String(m.days)}.`
      : "Reached (the date was not recorded)."} ${med}`;
  }
  return `Not yet (day ${String(daysIn)}). ${med}`;
}

/**
 * `#/intel/ramp`: a new hire's first weeks beside how past hires went.
 * Milestones against a median: no score, no rank, no colour verdict.
 */
export function RampPage() {
  const c = useOps();
  const rows = visibleHires(c, hiresOf(c));
  return (
    <Page id="intel-ramp" title="New-hire progress"
      state={{ word: rows.length === 0 ? "No new hires"
        : `${String(rows.length)} new ${rows.length === 1 ? "hire" : "hires"}`
      }}
      lede="How a new hire's first weeks compare with how past hires in the
        same department went. It shows where they are, not how good they
        are.">
      <ul className={s.list} aria-label="New hires">
        {rows.map((h) => (
          <li key={h.employeeId} className={s.card}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>{c.name(h.employeeId)}</h2>
              <span className={s.meta}>{`Started ${h.startedOn}, day ` +
                `${String(h.daysIn)}`}</span>
            </div>
            <ul className={s.list}>
              {h.milestones.map((m) => (
                <li key={m.id}>
                  <strong>{m.label}</strong>
                  <span className={s.meta}>{` ${line(m, h.daysIn)}`}</span>
                </li>))}
            </ul>
          </li>))}
        {rows.length === 0 && (
          <li><Empty compact title="No new hires to show"
            why="No new hires in the last year are yours to see." /></li>)}
      </ul>
      <Basis>Read from: tasks done, goals set, training done and the joiner
        checklist in this app, and the onboarding records of past hires in
        the same department. A median needs at least three past hires.
        No attendance, location or message data is used.</Basis>
    </Page>
  );
}
