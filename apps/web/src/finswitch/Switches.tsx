import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import s from "../talentx/switch/switch.module.css";
import { FIN_FEATURES, type FinFeature } from "./mirror";
import { FEATURE, pick, W } from "./words";

/**
 * `#/fin-switch`: the three optional finance features and their switches,
 * with a change log and an undo. HR and the General manager flip them;
 * everyone else who can open Setup only reads. Off by default.
 */
export function Switches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const flip = (feature: FinFeature, on: boolean) =>
    dispatch({ type: "fin-switch", feature, on, by: personFor(data,
      state.role), role: state.role, at: data.people.asOf });
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      <ul className={s.list} aria-label={pick(W.title, lang)}>
        {FIN_FEATURES.map((id) => {
          const on = state.finOn[id];
          const f = FEATURE[id];
          return (
            <li key={id} className={s.row} data-feature={id}>
              <div className={s.text}>
                <h2 className={s.h2}>{pick(f.title, lang)}</h2>
                <p className={s.muted}>{pick(f.what, lang)}</p>
                <p className={s.state}>{pick(on ? W.on : W.off, lang)}</p>
              </div>
              <div className={s.actions}>
                {may && <Button variant={on ? "secondary" : "primary"}
                  onClick={() => flip(id, !on)}>
                  {pick(on ? W.turnOff : W.turnOn, lang)}</Button>}
              </div>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="fin-log">
        <h2 id="fin-log" className={s.h2}>{pick(W.log, lang)}</h2>
        {state.finLog.length === 0 ? (
          <Empty compact title={pick(W.none, lang)} />
        ) : (
          <ul className={s.log}>
            {state.finLog.map((e) => (
              <li key={e.id} className={s.logRow}>
                <span>{formatDate(e.at, lang)}: {data.employee(e.by).name[
                  lang]}, {pick(FEATURE[e.feature].title, lang)} {pick(
                  e.on ? W.switchedOn : W.switchedOff, lang)}
                {e.undone ? ` (${pick(W.undone, lang)})` : ""}</span>
                {may && !e.undone && (
                  <Button variant="quiet"
                    onClick={() => dispatch({ type: "fin-switch-undo",
                      id: e.id })}>{pick(W.undo, lang)}</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
