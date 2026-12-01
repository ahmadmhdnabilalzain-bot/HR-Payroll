import { hrefOf } from "../demo/route";
import { Empty, PageHead } from "../ui/templates";
import { mayAct } from "./access";
import { CONNECTORS } from "./connectors";
import { fill, openPositions, useJb } from "./shared";
import { W, pick } from "./words";
import { statusOf } from "./log";
import c from "./jobboards.module.css";

/** `#/job-boards`: the four Demo connectors and the open positions. */
export function BoardsList() {
  const { data, state, lang } = useJb();
  const open = openPositions(data, state);
  return (
    <section className={c.page} aria-labelledby="jb-h">
      <PageHead id="jb-h" title={pick(W.title, lang)}
        lede={pick(W.lede, lang)} />
      {!mayAct(state) && <p className={c.note}>{pick(W.readOnly, lang)}</p>}
      <div className={c.block}>
        <h2 className={c.h2}>{pick(W.connectorsHead, lang)}</h2>
        <ul className={c.list}>
          {CONNECTORS.map((k) => (
            <li key={k.id} className={c.card}>
              <strong>{k.name[lang]}</strong>
              <p className={c.quiet}>{k.kind[lang]}</p>
              <p className={c.quiet}>{k.rule[lang]}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className={c.block}>
        <h2 className={c.h2}>{pick(W.positionsHead, lang)}</h2>
        {open.length === 0 ? <Empty compact title={pick(W.noPositions,
          lang)} /> : (
          <ul className={c.list}>
            {open.map((r) => {
              const n = CONNECTORS.filter((k) => statusOf(state.jbLog,
                r.key, k.id).status === "published").length;
              return (
                <li key={r.key} className={c.card}>
                  <a className={c.link} href={hrefOf("job-boards", r.key)}>
                    {r.title}</a>
                  <p className={c.quiet}>{r.departmentText}. {fill(
                    pick(W.boardsOf, lang), { n, total: CONNECTORS.length })}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <a className={c.link} href={hrefOf("job-boards", "report")}>
          {pick(W.reportLink, lang)}</a>
      </div>
    </section>
  );
}
