import { DownloadDoc } from "../ui/DownloadDoc";
import { useMaskText } from "../ui/mask";
import { PageHead } from "../ui/templates";
import { CycleBar, Strip } from "./bits";
import { reportDoc } from "./doc";
import { fmtValue, pctText } from "./fmt";
import { NotAvailable } from "./NotAvailable";
import { krHref, okrHref, StatusMark, useName } from "./parts";
import { defaultCycle, inCycle, tally } from "./select";
import { useOkr } from "./store";
import s from "./okr.module.css";

/**
 * `#/okr/report`: every visible objective and key result of a cycle as
 * one table, with the official PDF, CSV and Excel. The files are made
 * from the same rows as the screen, so they agree, and they hold only
 * what the viewer may see. Hide amounts masks money in all of them.
 */
export function Report(p: { cycleId?: string | undefined }) {
  const { view } = useOkr();
  const name = useName();
  const mask = useMaskText();
  const id = p.cycleId ?? defaultCycle(view).id;
  const cycle = view.cycle(id);
  if (cycle === undefined) return <NotAvailable />;
  const objs = inCycle(view, id);
  const krs = objs.flatMap((o) => o.krs);
  const t = tally(objs, krs);
  return (
    <section className={s.page} aria-labelledby="rep-h">
      <PageHead id="rep-h"
        state={{ word: cycle.label }} title="OKR report"
        lede={`${cycle.label}: every objective and key result you may see,
          as one table.`}
        back={{ label: "Objectives", href: okrHref() }}
        actions={<DownloadDoc doc={() => reportDoc(view, cycle, name)}
          filename={`okr-report-${id}`} />} />
      <CycleBar current={id} to={(c) => okrHref("report", c)} />
      <Strip items={[["Objectives", t.objectives], ["Key results", t.krs],
        ["At risk", t.atRisk], ["Reached", t.done]]} />
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Key results of {cycle.label}
          </caption>
          <thead><tr><th scope="col">Objective</th>
            <th scope="col">Key result</th><th scope="col">Owner</th>
            <th scope="col">Now</th><th scope="col">Target</th>
            <th scope="col">Progress</th><th scope="col">State</th></tr>
          </thead>
          <tbody>
            {krs.map((k) => (
              <tr key={k.id}>
                <td>{view.obj(k.objectiveId)!.title}</td>
                <td><a href={krHref(k.id)}>{mask(k.title)}</a></td>
                <td>{name(k.ownerId)}</td>
                <td>{mask(fmtValue(k.unit, k.current))}</td>
                <td>{mask(fmtValue(k.unit, k.target))}</td>
                <td>{pctText(k.progress)}</td>
                <td><StatusMark status={k.status} /></td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
