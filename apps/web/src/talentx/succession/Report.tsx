import { useState } from "react";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/kit";
import { ReportPage, type Cell } from "../../ui/templates";
import { benchByDept, impactOf, roleRows } from "./model";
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
  const { say, view, ext } = o;
  const [open, setOpen] = useState(false);
  const rows = roleRows(view);
  // With the extras on, the impact column sits after the risk column.
  const n = ext ? 1 : 0;
  const cells: Cell[][] = rows.map(({ role, strength: st }) => [
    o.title(role.jobKey), o.dept(role.jobKey), riskWord(say, role.risk),
    ...(ext ? [riskWord(say, impactOf(role))] : []),
    st.counts.now, st.counts.soon, st.counts.later, st.counts.emergency,
    benchWord(say, st.level), st.score]);
  const sum = (i: number): Cell => cells.reduce((n2, r) =>
    n2 + (r[i] as number), 0);
  const depts = benchByDept(rows.map(({ role, strength }) => ({
    key: o.deptKey(role.jobKey), label: o.dept(role.jobKey),
    level: strength.level })));
  const succ = rows.flatMap(({ role }) => view.successors.filter((x) =>
    x.jobKey === role.jobKey).map((x) => ({ x, role })));
  const deptCells: Cell[][] = depts.map((d) => [d.label, d.roles, d.gap,
    d.thin, d.covered, d.strong]);
  const actionCells: Cell[][] = !ext ? [] : succ.map(({ x, role }) => [
    o.name(x.personId), o.title(role.jobKey),
    readWord(say, x.readiness, ext), x.action ?? "",
    o.day(x.due ?? "")]);
  const extras = ext ? {
    pdf: { sections: [
      { heading: say("deptBench"), table: { columns: [say("dept"),
        say("roles"), benchWord(say, "gap"), benchWord(say, "thin"),
        benchWord(say, "covered"), benchWord(say, "strong")],
        rows: deptCells } },
      succ.length === 0 ? { heading: say("devActions"),
        paragraphs: [say("devNone")] }
        : { heading: say("devActions"), table: { columns: [
          say("person"), say("role"), say("readiness"),
          say("action"), say("due")], rows: actionCells } },
    ] },
  } : {};
  return (
    <>
      <ReportPage title={say("repTitle")}
        period={say("repPeriod", { date: o.day(o.data.people.asOf) })}
        columns={[{ label: say("role") }, { label: say("dept") },
          { label: say("risk") },
          ...(ext ? [{ label: say("impact") }] : []),
          { label: say("r_now"), end: true },
          { label: say("r_soon"), end: true },
          { label: say("r_later"), end: true },
          { label: say(ext ? "r_emergency_ext" : "r_emergency"),
            end: true },
          { label: say("bench") }, { label: say("score"), end: true }]}
        rows={cells}
        total={[say("total"), "", "", ...(ext ? [""] : []), sum(3 + n),
          sum(4 + n), sum(5 + n), sum(6 + n), "", sum(8 + n)]}
        note={say("repNote")} csvName="succession-report"
        crumbs={[{ label: say("title"), href: href("map") }]}
        rowHref={(i) => rows[i] === undefined ? undefined
          : href("role", rows[i]!.role.jobKey)}
        {...extras}
        actions={<Button variant="secondary" onClick={() => setOpen(true)}>
          {say("repExplain")}</Button>} />
      {ext && (
        <>
          <Card as="section" labelledBy="sx-rdept" informational pad="md"
            className={s.section}>
            <SectionHeader id="sx-rdept" title={say("deptBench")} />
            <p className={s.muted}>{say("deptLede")}</p>
            <DeptBenchList rows={depts} />
          </Card>
          <Card as="section" labelledBy="sx-rdev" container pad="md"
            className={s.section}>
            <SectionHeader id="sx-rdev" title={say("devActions")} />
            {succ.length === 0 ? <p className={s.muted}>
              {say("devNone")}</p> : (
              <ul className={s.list}>
                {succ.map(({ x, role }) => (
                  <li key={`${role.jobKey}-${x.personId}`} className={s.row}>
                    <span className={s.text}>
                      <a className={`${s.link} ${s.head}`}
                        href={href("person", x.personId)}>
                        {o.name(x.personId)}</a>
                      <span className={s.muted}>{o.title(role.jobKey)}, {
                        readWord(say, x.readiness, ext)}</span>
                      <span>{say("actionLine", { what: x.action ?? "",
                        date: o.day(x.due ?? "") })}</span>
                    </span>
                  </li>))}
              </ul>)}
          </Card>
        </>)}
      <BenchDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
