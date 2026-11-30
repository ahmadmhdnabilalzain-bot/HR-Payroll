import { useState } from "react";
import { Button } from "../../ui/Button";
import { ReportPage, type Cell } from "../../ui/templates";
import { roleRows } from "./model";
import { BenchDrawer, benchWord, href, riskWord } from "./parts";
import { useSucc } from "./use";

/**
 * `#/talent-succession/report`: every critical role against its bench,
 * gaps first. The CSV and the PDF come from ReportPage (the same rows
 * as the screen). It holds no pay.
 */
export function Report() {
  const o = useSucc();
  const { say, view } = o;
  const [open, setOpen] = useState(false);
  const rows = roleRows(view);
  const cells: Cell[][] = rows.map(({ role, strength: st }) => [
    o.title(role.jobKey), o.dept(role.jobKey), riskWord(say, role.risk),
    st.counts.now, st.counts.soon, st.counts.later, st.counts.emergency,
    benchWord(say, st.level), st.score]);
  const sum = (i: number): Cell => cells.reduce((n, r) =>
    n + (r[i] as number), 0);
  return (
    <>
      <ReportPage title={say("repTitle")}
        period={say("repPeriod", { date: o.day(o.data.people.asOf) })}
        columns={[{ label: say("role") }, { label: say("dept") },
          { label: say("risk") }, { label: say("r_now"), end: true },
          { label: say("r_soon"), end: true },
          { label: say("r_later"), end: true },
          { label: say("r_emergency"), end: true },
          { label: say("bench") }, { label: say("score"), end: true }]}
        rows={cells}
        total={[say("total"), "", "", sum(3), sum(4), sum(5), sum(6), "",
          sum(8)]}
        note={say("repNote")} csvName="succession-report"
        crumbs={[{ label: say("title"), href: href("map") }]}
        rowHref={(i) => rows[i] === undefined ? undefined
          : href("role", rows[i]!.role.jobKey)}
        actions={<Button variant="secondary" onClick={() => setOpen(true)}>
          {say("repExplain")}</Button>} />
      <BenchDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
