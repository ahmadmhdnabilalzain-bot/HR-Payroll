import type { GeoPeople, GeoRule, GeoShifts, DemoFix }
  from "../demo/clock-state";
import b from "../ui/button.module.css";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { PageHead } from "../ui/templates";
import { meOf, todayOf } from "./model";
import s from "./clock.module.css";

const RULES: [GeoRule, MessageKey][] = [
  ["block", "geofence.ruleBlock"], ["reason", "geofence.ruleReason"],
  ["flag", "geofence.ruleFlag"]];
const PEOPLE: Record<GeoPeople, MessageKey> = {
  all: "geofence.peopleAll", hq: "geofence.peopleHq",
  branch: "geofence.peopleBranch" };
const SHIFTS: Record<GeoShifts, MessageKey> = {
  all: "geofence.shiftsAll", day: "geofence.shiftsDay",
  "late-night": "geofence.shiftsLate" };
const FIXES: [DemoFix, MessageKey][] = [
  ["hq-inside", "geofence.demoInside"], ["hq-180m", "geofence.demoHq180"],
  ["branch-inside", "geofence.demoBranch"], ["denied", "geofence.demoDenied"]];

/**
 * Work sites and geofence (HR only): each site's centre, radius, area
 * (no polygon yet), and the rule that applies to whom and on which
 * shifts. HR may change a site's rule; each change is audited. Site
 * centres are the company's own; nothing about a person's location is
 * shown here.
 */
export function WorkSites() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const me = meOf(data, state);
  const date = todayOf(data);
  const geo = state.clockGeo;
  const on = state.featureOn.geofence;
  return (
    <div className={s.page}>
      <PageHead title={t("geofence.sitesTitle")}
        lede={t("geofence.sitesLede")} />
      <section className={s.card} aria-labelledby="geo-state">
        <h2 id="geo-state" className={s.title}>{t("geofence.stateTitle")}</h2>
        <p className={s.note} role="status">{on
          ? t("geofence.sitesOn") : t("geofence.sitesOff")}</p>
        <p className={s.muted}>{t("geofence.privacy")}</p>
        <label className={s.field}>{t("geofence.demoLocation")}
          <select value={geo.demoFix} onChange={(e) => dispatch({
            type: "geo-demo-fix", demoFix: e.target.value as DemoFix })}>
            {FIXES.map(([v, l]) => (
              <option key={v} value={v}>{t(l)}</option>))}
          </select></label>
        <p className={s.muted}>{t("geofence.refuseNote")}</p>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-pressed={geo.refuseOutside} data-testid="geo-refuse"
          onClick={() => dispatch({ type: "geo-refuse",
            on: !geo.refuseOutside, by: me, when: date })}>
          {t(geo.refuseOutside ? "geofence.refuseOn"
            : "geofence.refuseOff")}
        </button>
      </section>
      <section className={s.stack} aria-labelledby="geo-sites">
        <h2 id="geo-sites" className={s.title}>{t("geofence.sitesHeading")}
        </h2>
        <ul className={s.events}>
          {data.clock.places.map((p) => {
            const r = geo.rules.find((x) => x.placeId === p.id);
            return (
              <li key={p.id}>
                <span className={s.stack}>
                  <strong>{p.name}</strong>
                  <span className={s.muted}>{t("geofence.centre",
                    { lat: p.lat, lng: p.lng })}. {t("geofence.radius",
                    { metres: p.radiusM })}. {t("geofence.polygonNone")}.
                  </span>
                  {r === undefined ? <span className={s.muted}>
                    {t("geofence.noRule")}</span> : (
                    <>
                      <span className={s.muted}>{t("geofence.appliesTo")}:{" "}
                        {t(PEOPLE[r.people])}, {t(SHIFTS[r.shifts])}.</span>
                      <label className={s.field}>{t("geofence.ruleFor",
                        { site: p.name })}
                        <select value={r.rule} onChange={(e) => dispatch({
                          type: "geo-rule", by: me, when: date,
                          rule: { ...r, rule: e.target.value as GeoRule } })}>
                          {RULES.map(([v, l]) => (
                            <option key={v} value={v}>{t(l)}</option>))}
                        </select></label>
                    </>)}
                </span>
              </li>);
          })}
        </ul>
      </section>
    </div>
  );
}
