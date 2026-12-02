import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Page } from "../ledger/bits";
import { Card, StatusChip, type KitTone } from "../ui/kit";
import { RowChevron, RowLink } from "../ui/RowLink";
import { PageFoot, PageHead } from "../ui/templates";
import { Outbox } from "./Outbox";
import { CONNECTORS, lastRun, ownCount, statusOf } from "./model";
import { useConn, useConnOn } from "./useConn";
import { directionWord, onOff, useSay, type WordKey } from "./words";
import s from "./connectors.module.css";

/** The tone of each run status; the word says it too. */
const TONE: Record<ReturnType<typeof statusOf>, KitTone> = {
  never: "neutral", passed: "positive", problems: "attention",
};

/** The notice every connector page carries, word for word. */
export function Notice() {
  const say = useSay();
  const on = useConnOn();
  return (
    <Card variant="tinted" tone="info" pad="sm" informational>
      <p className={s.note} role="note">
        {say(onOff(on, "c.notice", "c.notice.on"))}</p>
    </Card>
  );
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
      <Card as="section" ariaLabel={say("c.title")} container pad="sm">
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
            const st = statusOf(api.conn, c.id);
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
                  <span className={s.cell}>
                    <StatusChip tone={TONE[st]} quiet>
                      {say(`c.st.${st}` as WordKey)}
                    </StatusChip>
                  </span>
                  <span className={s.cell}>{run === null
                    ? say("c.last.none") : formatDate(run.on, lang)}</span>
                  <RowChevron />
                </RowLink>
              </li>);
          })}
        </ul>
      </Card>
      {api.on && <Outbox />}
      <PageFoot />
    </Page>
  );
}
