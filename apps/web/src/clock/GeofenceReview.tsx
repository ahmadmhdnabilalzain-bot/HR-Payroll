import { hhmmOf, type ClockEvent } from "../demo/clock-state";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { useWho } from "../time/shared";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { todayOf } from "./model";
import s from "./clock.module.css";

/**
 * Outside clock-ins for a manager to review: their own team only, for
 * today. Each flagged clock-in has two actions, "Looks right" and
 * "Query". Each action writes one audit line. The list is served by the
 * route guard to managers only (time/routes.ts); no server endpoint yet.
 */
export function GeofenceReview() {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const who = useWho();
  const me = personFor(data, state.role);
  const date = todayOf(data);
  const rows = state.clockEvents.filter((e) => !e.undone && !e.queued &&
    e.date === date && e.geoFlagged && e.review === null &&
    who.visible.has(e.employeeId));
  const review = (e: ClockEvent, verdict: "looks-right" | "query") =>
    dispatch({ type: "geo-review", eventId: e.id, verdict, by: me,
      on: date });
  return (
    <div className={s.page}>
      <PageHead title={t("geofence.reviewTitle")}
        lede={t("geofence.reviewLede")} />
      {rows.length === 0 ? <p className={s.muted} role="status">
        {t("geofence.reviewNone")}</p> : (
        <ul className={s.events}>
          {rows.map((e) => (
            <li key={e.id} data-testid="geo-review-row">
              <span className={s.stack}>
                <strong>{data.employee(e.employeeId).name[lang]}</strong>
                <span className={s.muted}>{hhmmOf(e.minute)}{" "}
                  {e.placeName !== null
                    ? t("geofence.outsideWord", { site: e.placeName })
                    : ""}</span>
              </span>
              <span className={s.row}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => review(e, "looks-right")}>
                  {t("geofence.looksRight")}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => review(e, "query")}>
                  {t("geofence.query")}</button>
              </span>
            </li>))}
        </ul>)}
    </div>
  );
}
