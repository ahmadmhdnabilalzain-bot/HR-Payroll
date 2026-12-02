import { useState } from "react";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { isAnyFamily } from "./model";
import { NoSurvey, SampleNote, Tabs } from "./parts";
import { useBenchmarks } from "./useBenchmarks";
import s from "./benchmarks.module.css";

/** Two steps, so a clear is never one slip: Clear, then Yes, clear. */
function Clear() {
  const o = useBenchmarks();
  const toast = useToast();
  const [sure, setSure] = useState(false);
  if (!o.imports) return null;
  if (!sure) {
    return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setSure(true)}>{o.say("clear.ask")}</button>);
  }
  return (
    <span className={s.row} role="group" aria-label={o.say("clear.ask")}>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => {
          o.act({ type: "bm-clear", by: o.me, on: o.stamp() });
          setSure(false);
          toast.show(o.say("clear.done"));
        }}>{o.say("clear.yes")}</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => setSure(false)}>{o.say("clear.keep")}</button>
    </span>
  );
}

/** `#/benchmarks`: the bands the client imported, and where from. */
export function Bands() {
  const o = useBenchmarks();
  const { say, bands } = o;
  return (
    <section className={tpl.page} aria-labelledby="bm-h">
      <PageHead id="bm-h" title={say("page.title")} lede={say("page.lede")}
        {...(bands.length > 0 && o.imports ? { actions: <Clear /> } : {})} />
      <Tabs current="" />
      {bands.length === 0 ? <NoSurvey o={o} /> : (<>
        <SampleNote o={o} />
        <Card informational className={s.block}>
          <p className={s.muted}>{say("bands.count", { n: bands.length })}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">{say("bands.title")}
              </caption>
              <thead><tr>
                <th scope="col">{say("col.grade")}</th>
                <th scope="col">{say("col.family")}</th>
                <th scope="col" className={s.num}>{say("col.min")}</th>
                <th scope="col" className={s.num}>{say("col.mid")}</th>
                <th scope="col" className={s.num}>{say("col.max")}</th>
                <th scope="col">{say("col.source")}</th>
                <th scope="col">{say("col.date")}</th></tr></thead>
              <tbody>
                {bands.map((x) => (
                  <tr key={`${x.grade}|${x.family}`}>
                    <th scope="row">{x.grade}</th>
                    <td>{isAnyFamily(x.family) ? say("family.all")
                      : x.family}</td>
                    <td className={s.num}><Money value={x.min} size="sm" />
                    </td>
                    <td className={s.num}><Money value={x.mid} size="sm" />
                    </td>
                    <td className={s.num}><Money value={x.max} size="sm" />
                    </td>
                    <td>{x.source}</td>
                    <td>{o.day(x.date)}</td></tr>))}
              </tbody>
            </table>
          </div>
          <p className={s.muted}>{say("bands.basis")}</p>
        </Card>
      </>)}
    </section>
  );
}
