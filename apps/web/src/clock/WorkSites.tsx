import type { DemoFix } from "../demo/clock-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { PageHead } from "../ui/templates";
import s from "./clock.module.css";

const FIXES: [DemoFix, "geofence.demoInside" | "geofence.demoHq180"
  | "geofence.demoBranch" | "geofence.demoDenied"][] = [
  ["hq-inside", "geofence.demoInside"], ["hq-180m", "geofence.demoHq180"],
  ["branch-inside", "geofence.demoBranch"], ["denied", "geofence.demoDenied"]];

/**
 * Work sites and geofence (HR only). Each site is a point and a radius
 * (no polygons). Every site uses the one in-fence rule and the one
 * company refusal setting; neither is set per site or per person here.
 * The refusal setting is switched on the feature's Setup row. Site
 * centres are the company's own; nothing about a person's location is
 * shown here.
 */
export function WorkSites() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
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
      </section>
      <section className={s.stack} aria-labelledby="geo-sites">
        <h2 id="geo-sites" className={s.title}>{t("geofence.sitesHeading")}
        </h2>
        <ul className={s.events}>
          {data.clock.places.map((p) => (
            <li key={p.id}>
              <span className={s.stack}>
                <strong>{p.name}</strong>
                <span className={s.muted}>{t("geofence.centre",
                  { lat: p.lat, lng: p.lng })}. {t("geofence.radius",
                  { metres: p.radiusM })}.
                </span>
              </span>
            </li>))}
        </ul>
      </section>
    </div>
  );
}
