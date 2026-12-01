import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { TALENT_IDS } from "./mirror";
import { FEATURE, pick, W } from "./words";
import s from "./switch.module.css";

/**
 * `#/talent-extras`: the four optional talent features and their
 * switches, with a change log and an undo. HR and the General manager
 * flip them; everyone else who can open Setup only reads. Off by
 * default, so nothing of the four shows until a person turns it on.
 */
export function Switches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const flip = (feature: (typeof TALENT_IDS)[number], on: boolean) =>
    dispatch({ type: "talent-switch", feature, on, by: personFor(data,
      state.role), role: state.role, at: data.people.asOf });
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      <ul className={s.list} aria-label={pick(W.title, lang)}>
        {TALENT_IDS.map((id) => {
          const on = state.talentOn[id];
          const f = FEATURE[id];
          return (
            <li key={id} className={s.row} data-feature={id}>
              <div className={s.text}>
                <h2 className={s.h2}>{pick(f.title, lang)}</h2>
                <p className={s.muted}>{pick(f.what, lang)}</p>
                <p className={s.state}>{pick(on ? W.on : W.off, lang)}</p>
              </div>
              <div className={s.actions}>
                {on && <a className={s.link} href={f.href}>
                  {pick(W.open, lang)}</a>}
                {may && <Button variant={on ? "secondary" : "primary"}
                  onClick={() => flip(id, !on)}>
                  {pick(on ? W.turnOff : W.turnOn, lang)}</Button>}
              </div>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="tx-log">
        <h2 id="tx-log" className={s.h2}>{pick(W.log, lang)}</h2>
        {state.talentLog.length === 0 ? (
          <Empty compact title={pick(W.none, lang)} />
        ) : (
          <ul className={s.log}>
            {state.talentLog.map((e) => (
              <li key={e.id} className={s.logRow}>
                <span>{formatDate(e.at, lang)}: {data.employee(e.by).name[
                  lang]}, {pick(FEATURE[e.feature].title, lang)} {pick(
                  e.on ? W.switchedOn : W.switchedOff, lang)}
                {e.undone ? ` (${pick(W.undone, lang)})` : ""}</span>
                {may && !e.undone && (
                  <Button variant="quiet"
                    onClick={() => dispatch({ type: "talent-switch-undo",
                      id: e.id, by: personFor(data, state.role),
                      role: state.role, at: data.people.asOf })}>{pick(
                      W.undo, lang)}</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
