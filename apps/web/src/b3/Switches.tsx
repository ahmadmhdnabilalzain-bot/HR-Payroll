import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { B3_DESCRIPTORS } from "./features";
import { featureTitle, featureWhat, pick, B3_WORDS as W } from "./words";
import s from "./switches.module.css";

/**
 * `#/b3-extras`: the three optional features and their switches. HR and
 * the General manager flip them; others only read. Each flip goes
 * through the feature's own action, so its own audit line is written.
 */
export function B3Switches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const w = (x: { en: string; ar: string }) => pick(x, lang);
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  return (
    <div className={t.page}>
      <PageHead title={w(W.title)} lede={w(W.lede)} />
      {!may && <p className={s.note}>{w(W.readOnly)}</p>}
      <ul className={s.list} aria-label={w(W.title)}>
        {B3_DESCRIPTORS.map((d) => {
          const on = d.on(state);
          return (
            <li key={d.id} className={s.row} data-feature={d.id}>
              <div className={s.text}>
                <h2 className={s.h2}>{featureTitle(d.id, w)}</h2>
                <p className={s.muted}>{featureWhat(d.id, w)}</p>
                <p className={s.state}>{w(on ? W.on : W.off)}</p>
              </div>
              {may && (
                <Button variant={on ? "secondary" : "primary"}
                  onClick={() => dispatch(d.set(!on,
                    personFor(data, state.role), data.people.asOf))}>
                  {w(on ? W.turnOff : W.turnOn)}</Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
