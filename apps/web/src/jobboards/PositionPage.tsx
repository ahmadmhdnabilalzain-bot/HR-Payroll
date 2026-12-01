import { useState } from "react";
import { hrefOf } from "../demo/route";
import { postOf } from "../recruiting/log";
import { reqHref } from "../recruiting/reqs";
import { Button } from "../ui/Button";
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
        lede={`${r.departmentText}, ${r.place}`} />
      <p><a className={c.link} href={reqHref(r.key)}>
        {pick(W.fixPost, lang)}</a></p>
      {!may && <p className={c.note}>{pick(W.readOnly, lang)}</p>}
      {may && (
        <fieldset className={c.block}>
          <legend className={c.h2}>{pick(W.chooseHead, lang)}</legend>
          {CONNECTORS.map((conn) => {
            const done = statusOf(state.jbLog, r.key, conn.id).status ===
              "published";
            return (
              <label key={conn.id} className={c.check}>
                <input type="checkbox" disabled={done}
                  checked={chosen.includes(conn.id)}
                  onChange={(e) => toggle(conn.id, e.target.checked)} />
                {conn.name[lang]}
              </label>
            );
          })}
          <div className={c.row}>
            <Button variant="primary" disabled={chosen.length === 0}
              onClick={publish}>{pick(W.publishChosen, lang)}</Button>
          </div>
        </fieldset>
      )}
      <div className={c.block}>
        <h2 className={c.h2}>{pick(W.statusHead, lang)}</h2>
        <ul className={c.list}>
          {CONNECTORS.map((conn) => (
            <BoardRow key={conn.id} r={r} conn={conn} may={may} />
          ))}
        </ul>
      </div>
    </section>
  );
}
