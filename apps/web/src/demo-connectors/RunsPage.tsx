import { Page } from "../ledger/bits";
import { Card } from "../ui/kit";
import { RowChevron, RowLink } from "../ui/RowLink";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import type { Connector } from "./connector";
import { Notice } from "./ListPage";
import { useDc } from "./useDc";
import type { WordKey } from "./words";
import s from "./demo-connectors.module.css";

/**
 * `#/demo-connectors/<id>/runs`: the run log of one connector, newest
 * first. It is only ever added to; there is nothing here to change.
 */
export function RunsPage(p: { connector: Connector }) {
  const dc = useDc();
  const { say } = dc;
  const c = p.connector;
  const name = dc.nameOf(c);
  const runs = dc.runs(c.id);
  return (
    <Page>
      <PageHead title={say("r.title")} lede={say("r.lede")}
        back={{ label: name, href: `#/demo-connectors/${c.id}` }} />
      <Card as="section" ariaLabel={say("r.title")} pad="md">
        <Notice />
        {runs.length === 0
          ? <Empty compact kicker="" title={say("r.none")} />
          : (
            <ul className={s.list}>
              {runs.map((r) => (
                <li key={r.seq} className={s.run}>
                  <RowLink href={`#/demo-connectors/${c.id}`}
                    className={`${s.item} ${s.runItem}`}
                    label={say("r.open", { name })}>
                    <span className={s.stack}>
                      <span className={s.name}>{say("r.row", { n: r.seq,
                        date: dc.day(r.on), name: dc.name(r.by) })}</span>
                      <span className={s.sub}>{say("r.counts", {
                        created: r.created, updated: r.updated,
                        skipped: r.skipped, failed: r.failed })}</span>
                    </span>
                    <RowChevron />
                  </RowLink>
                  <h2 className={s.sub}>{say("r.problems")}</h2>
                  {r.problems.length === 0
                    ? <p className={s.sub}>{say("r.noProblems")}</p> : (
                      <ul className={s.problems}>
                        {r.problems.map((x, i) => (
                          <li key={`${x.ext}-${String(i)}`}>
                            {say("r.problem", { ext: x.ext,
                              text: say(`p.${x.code}` as WordKey) })}</li>))}
                      </ul>)}
                </li>))}
            </ul>)}
      </Card>
      <PageFoot />
    </Page>
  );
}
