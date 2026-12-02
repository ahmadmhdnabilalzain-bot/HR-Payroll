import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, IconChip, StatusChip } from "../ui/kit";
import { Briefcase } from "../ui/kit/icons";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { mayReadSettings } from "./access";
import { positionsFor } from "./model";
import { windowText } from "./text";
import { pick, W } from "./words";
import s from "./InternalJobs.module.css";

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
        <Card pad="none" container>
          <ul className={s.rows} aria-label={pick(W.title, lang)}>
            {rows.map((r) => (
              <li key={r.key} className={s.row} data-position={r.key}>
                <IconChip icon={Briefcase} tone="accent" size={36} />
                <div className={s.text}>
                  <span className={s.title}>
                    <a href={hrefOf("internal-jobs", r.key)}>{r.title}</a>
                  </span>
                  <p className={s.muted}>{r.department}, {r.place}</p>
                </div>
                <StatusChip tone={r.internal ? "info" : "neutral"} quiet>
                  {windowText(r, lang)}
                </StatusChip>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
