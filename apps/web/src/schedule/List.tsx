import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { formatDate, formatNumber } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import { Guide, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Actions } from "./Actions";
import { useFmt } from "./bits";
import { logFor, rowsFor, type Row } from "./derive";
import { runsExplain } from "./explain";
import { maySchedule } from "./rules";
import { useSched } from "./useSched";
import s from "./schedule.module.css";

/** `#/schedule`: every schedule the viewer may see, with its actions. */
export function List() {
  const sched = useSched();
  const f = useFmt();
  const { data, state, ctx, say } = sched;
  const rows = rowsFor(data, state);
  const log = logFor(data, state);
  const runsOf = (r: Row) => log.filter((x) => x.scheduleId === r.s.id);
  const cell = (r: Row) => {
    const text = say("runs.cell", { queued: r.queued, failed: r.failed });
    return (
      <Explainable explanation={runsExplain(f.lang, r.s.id, r.s.name,
        runsOf(r), f.freq(r.s))}>{text}</Explainable>
    );
  };
  return (
    <div className={tp.page}>
      <PageHead title={say("list.title")} lede={say("list.lede")}
        crumbs={[]} actions={(
          <>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("schedule", "log")}>{say("list.log")}</a>
            {maySchedule(ctx) && (
              <a className={`${b.btn} ${b.primary}`}
                href={hrefOf("schedule", "new")}>{say("list.new")}</a>)}
          </>)} />
      <p className={s.note}>{say("list.clock", { date: formatDate(
        data.people.asOf, f.lang) })}</p>
      {rows.length === 0 ? (
        <Guide title={say("list.none")} why={say("list.noneWhy")}
          steps={[say("list.noneS1"), say("list.noneS2"),
            say("list.noneS3")]} />) : (
        <Card pad="none">
          <div className={tp.tableScroll} role="region" tabIndex={0}
            aria-label={say("list.title")}>
            <table className={tp.table}>
              <thead>
                <tr>{(["name", "report", "freq", "next", "recipients",
                  "format", "status", "owner", "runs", "actions"] as const)
                  .map((k) => <th key={k} scope="col">{say(`col.${k}`)}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.s.id}>
                    <td><a className={tp.rowLink}
                      href={hrefOf("schedule", "s", r.s.id)}>{r.s.name}</a>
                    </td>
                    <td data-label={say("col.report")}>{f.report(r)}</td>
                    <td data-label={say("col.freq")}>{f.freq(r.s)}</td>
                    <td data-label={say("col.next")}>{r.next === null
                      ? say("next.paused") : f.when(r.next)}</td>
                    <td data-label={say("col.recipients")}>
                      {f.people(r.s.recipients)}</td>
                    <td data-label={say("col.format")}>
                      {say(`fmt.${r.s.format}`)}</td>
                    <td data-label={say("col.status")}>
                      <StatusChip tone={r.status === "active"
                        ? "positive" : "neutral"}>
                        {say(`status.${r.status}`)}</StatusChip></td>
                    <td data-label={say("col.owner")}>{f.owner(r.s.ownerId)}
                    </td>
                    <td data-label={say("col.runs")}>
                      {r.queued + r.failed === 0 ? formatNumber(0, f.lang)
                        : cell(r)}</td>
                    <td><Actions row={r} sched={sched} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
