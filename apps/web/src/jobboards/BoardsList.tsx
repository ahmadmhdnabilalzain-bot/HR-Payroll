import { hrefOf } from "../demo/route";
import { buttonClass } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { RowChevron, RowLink } from "../ui/RowLink";
import { Empty, PageHead } from "../ui/templates";
import { mayAct } from "./access";
import { CONNECTORS } from "./connectors";
import { statusOf } from "./log";
import { fill, openPositions, useJb } from "./shared";
import { pick, W } from "./words";
import c from "./jobboards.module.css";

/** `#/job-boards`: the four Demo connectors and the open positions. */
export function BoardsList() {
  const { data, state, lang } = useJb();
  const open = openPositions(data, state);
  return (
    <section className={c.page} aria-labelledby="jb-h">
      <PageHead id="jb-h" title={pick(W.title, lang)}
        lede={pick(W.lede, lang)} />
      {!mayAct(state) && (
        <Card variant="tinted" tone="info" informational pad="sm">
          <p className={c.quiet}>{pick(W.readOnly, lang)}</p>
        </Card>
      )}
      <div className={c.grid}>
        <Card as="section" labelledBy="jb-conn" informational pad="none"
          className={c.half}>
          <div className={c.head}>
            <SectionHeader level={2} id="jb-conn"
              title={pick(W.connectorsHead, lang)} />
          </div>
          <ul className={c.list}>
            {CONNECTORS.map((k) => (
              <li key={k.id} className={c.item}>
                <strong>{k.name[lang]}</strong>
                <p className={c.quiet}>{k.kind[lang]}</p>
                <p className={c.quiet}>{k.rule[lang]}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card as="section" labelledBy="jb-pos" container pad="none"
          className={c.half}>
          <div className={c.head}>
            <SectionHeader level={2} id="jb-pos"
              title={pick(W.positionsHead, lang)}
              action={<a className={buttonClass("quiet")}
                href={hrefOf("job-boards", "report")}>
                {pick(W.reportLink, lang)}</a>} />
          </div>
          {open.length === 0 ? (
            <div className={c.emptyWrap}>
              <Empty compact title={pick(W.noPositions, lang)} />
            </div>
          ) : (
            <ul className={c.list}>
              {open.map((r) => {
                const n = CONNECTORS.filter((k) => statusOf(state.jbLog,
                  r.key, k.id).status === "published").length;
                return (
                  <li key={r.key} className={c.rowLi}>
                    <RowLink className={c.rowItem}
                      href={hrefOf("job-boards", r.key)}>
                      <span className={c.rowText}>
                        <span className={c.rowTitle}>{r.title}</span>
                        <span className={c.quiet}>{r.departmentText}. {fill(
                          pick(W.boardsOf, lang),
                          { n, total: CONNECTORS.length })}</span>
                      </span>
                      <RowChevron />
                    </RowLink>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </section>
  );
}
