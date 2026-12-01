import { useState } from "react";
import { Button } from "../../ui/Button";
import { ReportPage, type Cell } from "../../ui/templates";
import { benchByDept, roleRows } from "./model";
import { BenchDrawer, benchWord, DeptBenchList, href, readWord, riskWord }
  from "./parts";
import { useSucc } from "./use";
import s from "./succession.module.css";

/**
 * `#/talent-succession/report`: every critical role against its bench,
 * gaps first, then the bench by department and each successor's
 * development action with its due date. The CSV and the PDF come from
 * ReportPage (the same rows as the screen; the two lists go in the PDF
 * as sections). It holds no pay.
 */
export function Report() {
  const o = useSucc();
  const { say, view } = o;
  const [open, setOpen] = useState(false);
  const rows = roleRows(view);
  const cells: Cell[][] = rows.map(({ role, strength: st }) => [
    o.title(role.jobKey), o.dept(role.jobKey), riskWord(say, role.risk),
    riskWord(say, role.impact),
    st.counts.now, st.counts.soon, st.counts.later, st.counts.emergency,
    benchWord(say, st.level), st.score]);
  const sum = (i: number): Cell => cells.reduce((n, r) =>
    n + (r[i] as number), 0);
  const depts = benchByDept(rows.map(({ role, strength }) => ({
    key: o.deptKey(role.jobKey), label: o.dept(role.jobKey),
    level: strength.level })));
  const succ = rows.flatMap(({ role }) => view.successors.filter((x) =>
    x.jobKey === role.jobKey).map((x) => ({ x, role })));
  const deptCells: Cell[][] = depts.map((d) => [d.label, d.roles, d.gap,
    d.thin, d.covered, d.strong]);
  const actionCells: Cell[][] = succ.map(({ x, role }) => [
    o.name(x.personId), o.title(role.jobKey), readWord(say, x.readiness),
    x.action, o.day(x.due)]);
  return (
    <>
      <ReportPage title={say("repTitle")}
        period={say("repPeriod", { date: o.day(o.data.people.asOf) })}
        columns={[{ label: say("role") }, { label: say("dept") },
          { label: say("risk") }, { label: say("impact") },
          { label: say("r_now"), end: true },
          { label: say("r_soon"), end: true },
          { label: say("r_later"), end: true },
          { label: say("r_emergency"), end: true },
          { label: say("bench") }, { label: say("score"), end: true }]}
        rows={cells}
        total={[say("total"), "", "", "", sum(4), sum(5), sum(6), sum(7),
          "", sum(9)]}
        note={say("repNote")} csvName="succession-report"
        crumbs={[{ label: say("title"), href: href("map") }]}
        rowHref={(i) => rows[i] === undefined ? undefined
          : href("role", rows[i]!.role.jobKey)}
        pdf={{ sections: [
          { heading: say("deptBench"), table: { columns: [say("dept"),
            say("roles"), benchWord(say, "gap"), benchWord(say, "thin"),
            benchWord(say, "covered"), benchWord(say, "strong")],
            rows: deptCells } },
          succ.length === 0 ? { heading: say("devActions"),
            paragraphs: [say("devNone")] }
            : { heading: say("devActions"), table: { columns: [
              say("person"), say("role"), say("readiness"),
              say("action"), say("due")], rows: actionCells } },
        ] }}
        actions={<Button variant="secondary" onClick={() => setOpen(true)}>
          {say("repExplain")}</Button>} />
      <section className={s.section} aria-labelledby="sx-rdept">
        <h2 id="sx-rdept" className={s.h2}>{say("deptBench")}</h2>
        <p className={s.muted}>{say("deptLede")}</p>
        <DeptBenchList rows={depts} />
      </section>
      <section className={s.section} aria-labelledby="sx-rdev">
        <h2 id="sx-rdev" className={s.h2}>{say("devActions")}</h2>
        {succ.length === 0 ? <p className={s.muted}>{say("devNone")}</p> : (
          <ul className={s.list}>
            {succ.map(({ x, role }) => (
              <li key={`${role.jobKey}-${x.personId}`} className={s.row}>
                <span className={s.text}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("person", x.personId)}>
                    {o.name(x.personId)}</a>
                  <span className={s.muted}>{o.title(role.jobKey)}, {
                    readWord(say, x.readiness)}</span>
                  <span>{say("actionLine", { what: x.action,
                    date: o.day(x.due) })}</span>
                </span>
              </li>))}
          </ul>)}
      </section>
      <BenchDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
