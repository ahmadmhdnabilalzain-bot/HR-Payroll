import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Actions } from "./Actions";
import { RunTable } from "./RunTable";
import { useFmt } from "./bits";
import { logFor, rowsFor } from "./derive";
import { runsExplain } from "./explain";
import { useSched } from "./useSched";
import s from "./schedule.module.css";

/** `#/schedule/s/<id>`: one schedule, its actions and its own runs. */
export function Detail(p: { id: string }) {
  const sched = useSched();
  const f = useFmt();
  const { data, state, say } = sched;
  const row = rowsFor(data, state).find((r) => r.s.id === p.id);
  const crumbs = [{ label: say("detail.back"), href: hrefOf("schedule") }];
  if (row === undefined) {
    return (
      <div className={tp.page}>
        <PageHead title={say("detail.back")} crumbs={crumbs}
          lede={say("detail.gone")} />
      </div>
    );
  }
  const runs = logFor(data, state).filter((x) => x.scheduleId === p.id);
  return (
    <div className={tp.page}>
      <PageHead title={row.s.name} crumbs={crumbs} lede={f.report(row)}
        badge={<StatusChip tone={row.status === "active" ? "positive"
          : "neutral"}>{say(`status.${row.status}`)}</StatusChip>}
        actions={<Actions row={row} sched={sched} />} />
      <Card as="section" container>
        <p className={s.note}>{f.freq(row.s)}. {say("col.next")}: {
          row.next === null ? say("next.paused") : f.when(row.next)}.</p>
        <p className={s.note}>{say("col.recipients")}: {
          f.people(row.s.recipients)}. {say("col.format")}: {
          say(`fmt.${row.s.format}`)}. {say("col.owner")}: {
          f.owner(row.s.ownerId)}. {say("detail.created", { date:
          formatDate(row.s.createdOn, f.lang) })}.</p>
        <SectionHeader level={2} title={say("detail.runs")} />
        {runs.length > 0 && (
          <p className={s.note}>
            <Explainable explanation={runsExplain(f.lang, row.s.id,
              row.s.name, runs, f.freq(row.s))}>
              {say("runs.cell", { queued: row.queued,
                failed: row.failed })}</Explainable></p>)}
      </Card>
      <RunTable runs={runs} />
    </div>
  );
}
