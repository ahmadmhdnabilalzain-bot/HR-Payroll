import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { Outside } from "../shell/Outside";
import { mayEditSettings, mayReadSettings } from "./access";
import { settingNow, settingRows } from "./log";
import { isWholeDays } from "./window";
import type { InternalRequest, InternalSetting } from "./state";
import { fill, pick, W } from "./words";
import s from "./InternalJobs.module.css";

const label = (k: InternalSetting, lang: Lang): string =>
  pick(k === "windowDays" ? W.windowName : W.tellName, lang);

/** `#/internal-jobs/settings`: HR changes, the General manager reads. */
export function InternalSettings() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const [draft, setDraft] = useState(String(settingNow(state,
    "windowDays")));
  const [bad, setBad] = useState(false);
  if (!mayReadSettings(state.role)) return <Outside />;
  const may = mayEditSettings(state.role, state.readOnly);
  const who = personFor(data, state.role);
  const days = settingNow(state, "windowDays");
  const tell = settingNow(state, "tellManager") === 1;
  const act = (request: InternalRequest): void => {
    dispatch({ type: "internaljobs", request, by: who, role: state.role,
      on: data.hiring.asOf });
  };
  const saveDays = (): void => {
    const txt = draft.trim();
    const n = Number(txt);
    if (txt === "" || !isWholeDays(n)) { setBad(true); return; }
    setBad(false);
    if (n === days) return;
    act({ kind: "setting", key: "windowDays", value: n });
    toast.show(pick(W.saved, lang));
  };
  const value = (k: InternalSetting, v: number): string => k === "windowDays"
    ? fill(pick(W.windowValue, lang), { days: String(v) })
    : pick(v === 1 ? W.on : W.off, lang);
  const logRows = settingRows(state);
  return (
    <div className={t.page}>
      <PageHead title={pick(W.settingsTitle, lang)}
        lede={pick(W.settingsLede, lang)}
        back={{ label: pick(W.back, lang), href: hrefOf("internal-jobs") }} />
      {!may && (
        <div className={s.notice}>
          <StatusChip tone="info">{pick(W.readOnlyNote, lang)}</StatusChip>
        </div>
      )}
      <ul className={s.list}>
        <Card as="li" container>
          <div className={s.setting}>
            <div className={s.setText}>
              <SectionHeader level={2} title={pick(W.windowLabel, lang)} />
              <p className={s.muted}>{pick(W.windowHelp, lang)}</p>
              <p className={s.state}>{value("windowDays", days)}</p>
            </div>
            {may && (
              <div className={s.setActs}>
                <label className={t.field}>{pick(W.windowLabel, lang)}
                  <input type="number" inputMode="numeric" min={0} max={60}
                    step={1} value={draft} aria-invalid={bad}
                    onChange={(e) => setDraft(e.target.value)} /></label>
                {bad && <p role="alert" className={t.error}>
                  {pick(W.invalidDays, lang)}</p>}
                <Button variant="primary" onClick={saveDays}>
                  {pick(W.save, lang)}</Button>
              </div>
            )}
          </div>
        </Card>
        <Card as="li" container>
          <div className={s.setting}>
            <div className={s.setText}>
              <SectionHeader level={2} title={pick(W.tellLabel, lang)} />
              <p className={s.muted}>{pick(W.tellHelp, lang)}</p>
              <p className={s.state}>{value("tellManager", tell ? 1 : 0)}</p>
            </div>
            {may && (
              <div className={s.setActs}>
                <Button variant={tell ? "secondary" : "primary"}
                  onClick={() => act({ kind: "setting", key: "tellManager",
                    value: tell ? 0 : 1 })}>
                  {pick(tell ? W.turnOff : W.turnOn, lang)}</Button>
              </div>
            )}
          </div>
        </Card>
      </ul>
      <Card as="section" labelledBy="ilog-h" container>
        <SectionHeader level={2} id="ilog-h" title={pick(W.logTitle, lang)} />
        {logRows.length === 0 ? (
          <Empty compact title={pick(W.logNone, lang)} />
        ) : (
          <ul className={s.log}>
            {logRows.map((r) => (
              <li key={r.seq} className={s.logRow}>
                <span>{formatDate(r.on, lang)}: {fill(pick(W.logLine, lang),
                  { who: data.people.person(r.by)?.name[lang] ?? r.by,
                    setting: label(r.key, lang),
                    value: value(r.key, r.value) })}
                {!r.live ? ` (${pick(W.takenBack, lang)})` : ""}</span>
                {may && r.latest && (
                  <Button variant="quiet" onClick={() => act({ kind: "undo",
                    of: r.seq })}>{pick(W.undo, lang)}</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
