import { useState } from "react";
import { hrefOf } from "../demo/route";
import { postOf } from "../recruiting/log";
import { reqHref } from "../recruiting/reqs";
import { Button, buttonClass } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import { mayAct } from "./access";
import { BoardRow } from "./BoardRow";
import { CONNECTORS, type Connector } from "./connectors";
import { statusOf } from "./log";
import type { Outcome } from "./state";
import { fill, openPositions, useJb } from "./shared";
import { pick, W } from "./words";
import c from "./jobboards.module.css";

/** `#/job-boards/<reqKey>`: one position's posting, on each board. */
export function PositionPage({ reqKey }: { reqKey: string }) {
  const { data, state, send, toast, lang } = useJb();
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const back = { label: pick(W.backBoards, lang),
    href: hrefOf("job-boards") };
  const r = openPositions(data, state).find((x) => x.key === reqKey);
  if (r === undefined) return (
    <section className={c.page}>
      <PageHead title={pick(W.title, lang)} back={back} />
      <Empty compact title={pick(W.notFound, lang)} />
    </section>
  );
  const may = mayAct(state);
  const post = postOf(data, state, r).post;
  const today = data.hiring.asOf;
  const week = data.hiring.addDays(today, 7);
  const outcomeOf = (conn: Connector): Outcome => {
    const res = conn.build(post, today, week);
    return res.ok ? { ok: true } : { ok: false, reason: res.reason };
  };
  const publish = () => {
    const ids = chosen.filter((id) => statusOf(state.jbLog, r.key, id)
      .status !== "published");
    for (const conn of CONNECTORS) {
      if (!ids.includes(conn.id)) continue;
      send({ kind: "publish", reqKey: r.key, connectorId: conn.id,
        outcome: outcomeOf(conn) });
    }
    if (ids.length > 0) toast.show(fill(pick(W.publishedN, lang),
      { n: ids.length }));
    setChosen([]);
  };
  const toggle = (id: string, on: boolean) => setChosen((prev) => on
    ? [...prev, id] : prev.filter((x) => x !== id));
  return (
    <section className={c.page} aria-labelledby="jb-p">
      <PageHead id="jb-p" title={r.title} back={back}
        lede={`${r.departmentText}, ${r.place}`}
        actions={<a className={buttonClass("secondary")}
          href={reqHref(r.key)}>{pick(W.fixPost, lang)}</a>} />
      {!may && (
        <Card variant="tinted" tone="info" informational pad="sm">
          <p className={c.quiet}>{pick(W.readOnly, lang)}</p>
        </Card>
      )}
      <div className={c.grid}>
        {may && (
          <Card container pad="none" className={c.narrow}>
            <div className={c.head}>
              <fieldset className={c.fieldset} aria-labelledby="jb-choose">
                <SectionHeader level={2} id="jb-choose"
                  title={pick(W.chooseHead, lang)} />
                <div className={c.body}>
                  {CONNECTORS.map((conn) => {
                    const done = statusOf(state.jbLog, r.key, conn.id)
                      .status === "published";
                    return (
                      <label key={conn.id} className={c.check}>
                        <input type="checkbox" disabled={done}
                          checked={chosen.includes(conn.id)}
                          onChange={(e) => toggle(conn.id,
                            e.target.checked)} />
                        {conn.name[lang]}
                      </label>
                    );
                  })}
                  <div className={c.actions}>
                    <Button variant="primary"
                      disabled={chosen.length === 0}
                      onClick={publish}>
                      {pick(W.publishChosen, lang)}</Button>
                  </div>
                </div>
              </fieldset>
            </div>
          </Card>
        )}
        <Card as="section" labelledBy="jb-status" container pad="none"
          className={may ? c.wide : c.full}>
          <div className={c.head}>
            <SectionHeader level={2} id="jb-status"
              title={pick(W.statusHead, lang)} />
          </div>
          <ul className={c.list}>
            {CONNECTORS.map((conn) => (
              <BoardRow key={conn.id} r={r} conn={conn} may={may} />
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}
