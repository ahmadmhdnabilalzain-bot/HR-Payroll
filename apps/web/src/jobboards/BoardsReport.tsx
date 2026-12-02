import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Button } from "../ui/Button";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import { reportRows } from "./log";
import { WhyDrawer, type WhyOpen } from "./Why";
import { candidateRows, fill, openPositions, useJb } from "./shared";
import { pick, W, type Pair } from "./words";
import c from "./jobboards.module.css";

/** `#/job-boards/report`: per Demo connector, the postings, the
 * applications, the candidates on the pipeline from it, the cost and
 * the cost per application. Whole fils; every figure has its rule. */
export function BoardsReport() {
  const { data, state, lang } = useJb();
  const [why, setWhy] = useState<WhyOpen | null>(null);
  const keys = openPositions(data, state).map((r) => r.key);
  const rows = reportRows(state.jbLog, keys, candidateRows(data, state));
  const back = { label: pick(W.backBoards, lang), href: hrefOf("job-boards") };
  const whyBtn = (col: Pair, rule: Pair) => {
    const fig = pick(col, lang);
    return (
      <Button variant="quiet" aria-label={fill(pick(W.whyFor, lang),
        { fig })} onClick={() => setWhy({ fig, rule })}>
        {pick(W.why, lang)}</Button>
    );
  };
  return (
    <section className={c.page} aria-labelledby="jb-r">
      <PageHead id="jb-r" title={pick(W.reportTitle, lang)} back={back}
        lede={pick(W.reportLede, lang)} />
      <Card container pad="none" className={c.full}>
        <div className={c.scroll} role="region" tabIndex={0}
          aria-label={pick(W.reportTable, lang)}>
          <table className={c.table}>
            <caption className="visually-hidden">
              {pick(W.reportTitle, lang)}</caption>
            <thead><tr>
              <th scope="col">{pick(W.colBoard, lang)}</th>
              <th scope="col">{pick(W.colPostings, lang)}</th>
              <th scope="col">{pick(W.colApps, lang)}</th>
              <th scope="col">{pick(W.colPipeline, lang)}</th>
              <th scope="col">{pick(W.colCost, lang)}</th>
              <th scope="col">{pick(W.colPerApp, lang)}</th>
            </tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.connectorId}>
                  <th scope="row">{row.name[lang]}
                    <div className={c.quiet}>{pick(W.demo, lang)}</div></th>
                  <td>{row.postings} {whyBtn(W.colPostings,
                    W.whyPostings)}</td>
                  <td>{row.applications} {whyBtn(W.colApps, W.whyApps)}</td>
                  <td>{row.onPipeline} {whyBtn(W.colPipeline,
                    W.whyPipeline)}</td>
                  <td>{row.costed === 0 ? pick(W.notEntered, lang)
                    : <Money value={row.cost} size="sm" />}{" "}
                  {whyBtn(W.colCost, W.whyCost)}</td>
                  <td>{row.perApplication === null ? pick(W.none, lang)
                    : <Money value={row.perApplication} size="sm" />}{" "}
                  {whyBtn(W.colPerApp, W.whyPerApp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <WhyDrawer open={why} onClose={() => setWhy(null)} />
    </section>
  );
}
