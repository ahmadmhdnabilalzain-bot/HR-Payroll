import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { FEATURE_IDS, type FeatureId } from "./mirror";
import { fill, FEATURE, pick, W } from "./words";
import s from "./switch.module.css";

/**
 * `#/feature-switches`: one switch per optional feature (projects, the
 * revenue forecast, the demo connectors) with its last change. HR and
 * the General manager flip them; anyone else who opens Setup only reads.
 * Off by default, so nothing of the three shows until a person turns it
 * on.
 */
export function Switches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const flip = (feature: FeatureId, on: boolean) =>
    dispatch({ type: "feature-switch", feature, on, by: personFor(data,
      state.role), role: state.role, at: data.people.asOf });
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      <ul className={s.list} aria-label={pick(W.title, lang)}>
        {FEATURE_IDS.map((id) => {
          const on = state.featureOn[id];
          const f = FEATURE[id];
          const title = pick(f.title, lang);
          const last = state.featureLog.find((e) => e.feature === id);
          return (
            <li key={id} className={s.row} data-feature={id}>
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
                variant={on ? "secondary" : "primary"}
                onClick={() => flip(id, !on)}>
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
        })}
      </ul>
    </div>
  );
}
