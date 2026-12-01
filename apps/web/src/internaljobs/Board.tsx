import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { mayReadSettings } from "./access";
import { positionsFor } from "./model";
import { windowText } from "./text";
import { pick, W } from "./words";

/** `#/internal-jobs`: the open positions for the viewer. */
export function InternalBoard() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const rows = positionsFor(data, state);
  const settings = mayReadSettings(state.role) ? (
    <a href={hrefOf("internal-jobs", "settings")}>
      {pick(W.settingsLink, lang)}</a>) : null;
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)}
        actions={settings} />
      {rows.length === 0 ? <Empty compact title={pick(W.none, lang)} /> : (
        <ul className={t.list} aria-label={pick(W.title, lang)}>
          {rows.map((r) => (
            <li key={r.key} className={t.row} data-position={r.key}>
              <div className={t.rowText}>
                <a href={hrefOf("internal-jobs", r.key)}>{r.title}</a>
                <p className={t.note}>{r.department}, {r.place}</p>
                <p className={t.note}>{windowText(r, lang)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
