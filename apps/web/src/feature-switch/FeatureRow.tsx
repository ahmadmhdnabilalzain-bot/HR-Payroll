import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import type { FeatureId } from "./mirror";
import { fill, FEATURE, pick, W } from "./words";
import s from "./switch.module.css";

/**
 * One feature's switch as a list row: its name, what it does, its last
 * change, the On or Off button and (HR and the General manager) undo of
 * the last change. The one row shared by the switch screen and by each
 * B8 feature's own Setup page, so the two can never disagree.
 */
export function FeatureRow(p: { feature: FeatureId }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const id = p.feature;
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const on = state.featureOn[id];
  const f = FEATURE[id];
  const title = pick(f.title, lang);
  const last = state.featureLog.find((e) => e.feature === id);
  const flip = () => dispatch({ type: "feature-switch", feature: id,
    on: !on, by: personFor(data, state.role), role: state.role,
    at: data.people.asOf });
  return (
    <li className={s.row} data-feature={id}>
      <div className={s.text}>
        <h2 className={s.h2}>{title}</h2>
        <p className={s.muted}>{pick(f.what, lang)}</p>
        <p className={s.muted}>{last === undefined
          ? pick(W.never, lang)
          : fill(pick(W.lastBy, lang), {
            by: data.employee(last.by).name[lang],
            date: formatDate(last.at, lang),
          })}</p>
      </div>
      <Button size="m" aria-pressed={on} disabled={!may}
        aria-label={`${title}: ${pick(on ? W.on : W.off, lang)}`}
        variant={on ? "secondary" : "primary"} onClick={flip}>
        {pick(on ? W.on : W.off, lang)}
      </Button>
      {id === "geofence" && (
        <Button size="m" variant="secondary" disabled={!may}
          aria-pressed={state.clockGeo.refuseOutside}
          data-testid="geo-refuse"
          onClick={() => dispatch({ type: "geo-refuse",
            on: !state.clockGeo.refuseOutside,
            by: personFor(data, state.role),
            when: data.people.asOf })}>
          {pick(state.clockGeo.refuseOutside ? W.refuseOn
            : W.refuseOff, lang)}
        </Button>
      )}
      {last !== undefined && !last.undone && may && (
        <Button size="m" variant="quiet"
          onClick={() => dispatch({ type: "feature-switch-undo",
            id: last.id, by: personFor(data, state.role),
            role: state.role, at: data.people.asOf })}>
          {pick(W.undo, lang)}
        </Button>
      )}
    </li>
  );
}
