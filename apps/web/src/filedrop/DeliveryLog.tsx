import { demoServerListing, type FailReason } from "./index";
import { formatDate } from "../i18n/format";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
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
      <section aria-labelledby="fd-log">
        <h2 id="fd-log">{say(lang, "log.title")}</h2>
        {f.log.length === 0 ? (
          <Empty compact title={say(lang, "log.none")} />
        ) : (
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
                  <td>{e.outcome === "delivered"
                    ? say(lang, "outcome.delivered")
                    : say(lang, "log.failed", { reason: say(lang,
                      REASON_WORD[e.reason === "" ? "connect-refused"
                        : e.reason]) })}</td>
                  <td>{formatDate(e.at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section aria-labelledby="fd-inbox">
        <h2 id="fd-inbox">{say(lang, "inbox.title")}</h2>
        {f.inbox.length === 0 ? null : (
          <ul className={t.list}>
            {f.inbox.map((n) => (
              <li key={n.id} className={t.row}>
                <strong>{n.title[lang]}</strong> <span>{n.body[lang]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="fd-outbox">
        <h2 id="fd-outbox">{say(lang, "outbox.title")}</h2>
        <p className={t.note}>{say(lang, "outbox.lede")}</p>
        {outbox.length === 0 ? (
          <Empty compact title={say(lang, "outbox.none")} />
        ) : (
          <ul className={t.list}>
            {outbox.map((x) => (
              <li key={`${x.destinationId}-${x.name}-${x.at}`}
                className={t.row}>
                <span>{x.name}</span>
                <span>{dest.get(x.destinationId) ?? ""}</span>
                <span>{x.bytes}</span>
                <span>{formatDate(x.at, lang)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
