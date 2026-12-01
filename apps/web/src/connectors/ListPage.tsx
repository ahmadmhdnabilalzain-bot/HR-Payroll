import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Page } from "../ledger/bits";
import { RowChevron, RowLink } from "../ui/RowLink";
import { PageFoot, PageHead } from "../ui/templates";
import { Outbox } from "./Outbox";
import { CONNECTORS, lastRun, ownCount, statusOf } from "./model";
import { useConn, useConnOn } from "./useConn";
import { directionWord, onOff, useSay, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./connectors.module.css";

/** The notice every connector page carries, word for word. */
export function Notice() {
  const say = useSay();
  const on = useConnOn();
  return <p className={l.note} role="note">
    {say(onOff(on, "c.notice", "c.notice.on"))}</p>;
}

/** `#/setup/connectors`: the registry. Every row opens its connector. */
export function ListPage() {
  const api = useConn();
  const say = useSay();
  const { lang } = useLocale();
  return (
    <Page>
      <PageHead title={say("c.title")}
        lede={say(onOff(api.on, "c.lede", "c.lede.on"))} />
      <section className={l.card} aria-label={say("c.title")}>
        <Notice />
        <div className={`${s.item} ${s.head}`} aria-hidden="true">
          {(["name", "direction", "mapping", "status", "last"] as const)
            .map((k) => <span key={k}>{say(`c.col.${k}` as WordKey)}</span>)}
        </div>
        <ul className={s.list}>
          {CONNECTORS.map((c) => {
            const run = lastRun(api.conn, c.id);
            const own = ownCount(api.conn, c.id);
            const dir = directionWord(api.on, c.direction);
            return (
              <li key={c.id}>
                <RowLink href={`#/setup/connectors/${c.id}`}
                  className={s.item}
                  label={say("c.open", { name: c.name })}>
                  <span className={`${s.cell} ${s.name}`}>{c.name}
                    <span className={s.demoTag}>{api.on
                      ? say("c.demoConnector") : say("c.demoTag")}</span>
                  </span>
                  <span className={s.cell}>{say(dir)}</span>
                  <span className={s.cell}>{own === 0 ? say("c.map.none")
                    : say("c.map.own", { n: own })}</span>
                  <span className={s.cell}>{say(`c.st.${statusOf(api.conn,
                    c.id)}` as WordKey)}</span>
                  <span className={s.cell}>{run === null
                    ? say("c.last.none") : formatDate(run.on, lang)}</span>
                  <RowChevron />
                </RowLink>
              </li>);
          })}
        </ul>
      </section>
      {api.on && <Outbox />}
      <PageFoot />
    </Page>
  );
}
