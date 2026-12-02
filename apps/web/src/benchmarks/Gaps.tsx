import { useMemo } from "react";
import { ExplainLink } from "../components/explain";
import type { EquityRow } from "../intel/workforce/equity";
import { Card, StatusChip } from "../ui/kit";
import { amountsHidden } from "../ui/mask";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { explainGap, signed } from "./explain";
import { gapPairs, type GapPair, type GapResult } from "./gap";
import { Fig, NoSurvey, SampleNote, Tabs } from "./parts";
import { useBenchmarks, type BmApi } from "./useBenchmarks";
import s from "./benchmarks.module.css";

/** One gap cell: points of the band midpoint, or why there is none. */
function Cell(p: { o: BmApi; r: EquityRow; kind: "raw" | "ladder" |
  "survey"; pair: GapPair; g: GapResult }) {
  const { o, r } = p;
  const bps = p.kind === "raw" ? r.rawBps : r.adjustedBps;
  if (r.suppressed) return <td className={s.num}>{o.say("gap.hidden")}</td>;
  if (bps === null) return <td className={s.num}>{o.say("gap.cannot")}</td>;
  const f = <Fig text={o.say("gap.points", { n: signed(bps) })} />;
  return (
    <td className={s.num}>
      {p.kind === "survey" && !amountsHidden(o.state) ? (
        <ExplainLink explanation={explainGap(p.pair, p.g, o.say)}>{f}
        </ExplainLink>) : f}
      {p.kind === "survey" && r.highlight && !amountsHidden(o.state) && (
        <StatusChip tone="attention" className={s.where}>
          {o.say("gap.look")}</StatusChip>)}
    </td>);
}

/**
 * `#/benchmarks/gaps`: the existing pay-equity analysis, run against
 * the client's survey bands. The same groups and the same rule (a group
 * under five people is hidden). Aggregates only: no one is named, no
 * person is flagged and nothing in pay changes.
 */
export function Gaps() {
  const o = useBenchmarks();
  const { say } = o;
  const g = useMemo(() => gapPairs(o.seed.people, o.bands, o.seed.asOf),
    [o.seed, o.bands]);
  return (
    <section className={tpl.page} aria-labelledby="bm-h">
      <PageHead id="bm-h" title={say("gaps.title")}
        lede={say("gaps.lede")} />
      <Tabs current="gaps" />
      {o.bands.length === 0 ? <NoSurvey o={o} /> : (<>
        <SampleNote o={o} />
        <Card container className={s.block}>
          <p className={s.muted}>{say("gaps.matched", { n: g.matched,
            all: g.total })}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">{say("gaps.title")}
              </caption>
              <thead><tr>
                <th scope="col">{say("col.comparison")}</th>
                <th scope="col" className={s.num}>{say("col.rawGap")}</th>
                <th scope="col" className={s.num}>{say("col.ladderGap")}</th>
                <th scope="col" className={s.num}>{say("col.surveyGap")}
                </th></tr></thead>
              <tbody>
                {g.pairs.map((x) => (
                  <tr key={x.id}>
                    <th scope="row">{say(`grp.${x.id}`)}{x.survey.context
                      && <span className={s.muted}>{say("gap.context")}
                      </span>}</th>
                    <Cell o={o} r={x.survey} kind="raw" pair={x} g={g} />
                    <Cell o={o} r={x.ladder} kind="ladder" pair={x} g={g} />
                    <Cell o={o} r={x.survey} kind="survey" pair={x} g={g} />
                  </tr>))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card informational className={s.block}>
          <p className={s.note}>{say("gaps.basis")}</p>
          <p className={s.note}>{say("gaps.nationality")}</p>
        </Card>
      </>)}
    </section>
  );
}
