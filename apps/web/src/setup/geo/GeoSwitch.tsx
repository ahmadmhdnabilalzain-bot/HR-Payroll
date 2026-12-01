import { meOf, todayOf } from "../../clock/model";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";

/**
 * The Setup switch for geofence rules at clock-in. Off by default; on,
 * a clock-in is placed against the work sites and their rules. The
 * change is dispatched with the current person and the demo's date.
 */
export function GeoSwitch() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const on = state.clockGeo.on;
  return (
    <section aria-labelledby="geo-sw">
      <h2 id="geo-sw">{t("geo.title")}</h2>
      <p>{t("geo.what")}</p>
      <p>{t("geo.defaultNote")}</p>
      <p role="status" data-on={on}>
        {t(on ? "geo.isOn" : "geo.isOff")}
      </p>
      <button type="button" className={`${b.btn} ${b.primary}`}
        aria-pressed={on} data-testid="geo-switch"
        onClick={() => dispatch({ type: "geo-switch", on: !on,
          by: meOf(data, state), when: todayOf(data) })}>
        {t(on ? "geo.turnOff" : "geo.turnOn")}
      </button>
      <p>{t("geo.privacy")}</p>
    </section>
  );
}
