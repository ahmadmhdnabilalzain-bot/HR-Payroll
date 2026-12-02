import { demoServerListing, type FailReason } from "./index";
import { formatDate } from "../i18n/format";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import c from "./filedrop.module.css";
import { REPORT } from "./state";
import { say, type WordKey } from "./words";

const REASON_WORD: Record<FailReason, WordKey> = {
  "connect-refused": "reason.connect",
  "write-refused": "reason.write",
};

/**
 * The delivery log: every send with its report, destination, file name,
 * outcome and time; the inbox notes that failures wrote; and the demo
 * outbox, the files that reached the demo server.
 */
export function DeliveryLog() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const f = state.filedrop;
  const dest = new Map(f.destinations.map((d) => [d.id, d.name]));
  const outbox = demoServerListing(f.log);
  return (
    <div className={t.page}>
      <PageHead title={say(lang, "log.title")}
        lede={say(lang, "ui.demo")} />
      <Card as="section" labelledBy="fd-log" informational>
        <SectionHeader level={2} id="fd-log"
          title={say(lang, "log.title")} />
        {f.log.length === 0 ? (
          <Empty compact title={say(lang, "log.none")} />
        ) : (
          <div className={c.scroll}>
          <table className={t.table}>
            <thead>
              <tr>
                <th>{say(lang, "log.col.report")}</th>
                <th>{say(lang, "log.col.destination")}</th>
                <th>{say(lang, "log.col.file")}</th>
                <th>{say(lang, "log.col.outcome")}</th>
                <th>{say(lang, "log.col.when")}</th>
              </tr>
            </thead>
            <tbody>
              {f.log.map((e) => (
                <tr key={e.id} data-log={e.id}>
                  <td>{say(lang, REPORT[e.report].title)}</td>
                  <td>{dest.get(e.destinationId) ?? ""}</td>
                  <td>{e.fileName}</td>
                  <td>{e.outcome === "delivered" ? (
                    <StatusChip tone="positive" quiet>
                      {say(lang, "outcome.delivered")}</StatusChip>
                  ) : (
                    <StatusChip tone="critical" quiet>
                      {say(lang, "log.failed", { reason: say(lang,
                        REASON_WORD[e.reason === "" ? "connect-refused"
                          : e.reason]) })}</StatusChip>
                  )}</td>
                  <td>{formatDate(e.at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </Card>
      <Card as="section" labelledBy="fd-inbox" informational>
        <SectionHeader level={2} id="fd-inbox"
          title={say(lang, "inbox.title")} />
        {f.inbox.length === 0 ? null : (
          <ul className={c.list}>
            {f.inbox.map((n) => (
              <li key={n.id} className={c.row}>
                <strong>{n.title[lang]}</strong> <span>{n.body[lang]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card as="section" labelledBy="fd-outbox" informational>
        <SectionHeader level={2} id="fd-outbox"
          title={say(lang, "outbox.title")} />
        <p className={c.note}>{say(lang, "outbox.lede")}</p>
        {outbox.length === 0 ? (
          <Empty compact title={say(lang, "outbox.none")} />
        ) : (
          <ul className={c.list}>
            {outbox.map((x) => (
              <li key={`${x.destinationId}-${x.name}-${x.at}`}
                className={c.row}>
                <span>{x.name}</span>
                <span>{dest.get(x.destinationId) ?? ""}</span>
                <span>{x.bytes}</span>
                <span>{formatDate(x.at, lang)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
