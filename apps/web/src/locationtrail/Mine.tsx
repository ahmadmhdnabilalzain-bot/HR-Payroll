import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { Button } from "../ui/Button";
import { PageHead } from "../ui/templates";
import { trailOf, trackingOn } from "./model";
import { Indicator, TrailList } from "./Parts";
import { BATCH, nextBatch, SHIFT_CAP } from "./state";
import { useTrail } from "./useTrail";
import s from "./locationtrail.module.css";

/**
 * `#/trail/me`: the person's own day trail (place, time, inside or
 * outside the work site; no map), the indicator, and the clearly
 * labelled Demo location source, which samples one batch of the demo
 * day only while the company switch is on and the person has agreed.
 */
export function Mine() {
  const { t, lang, w, me, date, dispatch, data, readOnly } = useTrail();
  const on = trackingOn(w, me);
  const more = nextBatch(w, me, date).length > 0;
  return (
    <div className={s.page}>
      <PageHead title={t("locationtrail.meTitle")}
        lede={t("locationtrail.meLede", { date: formatDate(date, lang) })}
        actions={<a className={s.link} href={hrefOf("trail", "consent")}>
          {t("locationtrail.toConsent")}</a>} />
      <Indicator />
      <section className={s.card} aria-labelledby="lt-demo">
        <h2 id="lt-demo" className={s.title}>
          {t("locationtrail.demoLabel")}</h2>
        <p className={s.muted}>{t("locationtrail.fictional")}</p>
        {!on ? <p className={s.text}>{t("locationtrail.runBlocked")}</p>
          : more ? <p className={s.muted}>{t("locationtrail.runNote",
            { n: BATCH })}</p>
            : <p className={s.muted}>{t("locationtrail.runDone",
              { cap: SHIFT_CAP })}</p>}
        {!readOnly && (
          <div className={s.row}>
            <Button variant="primary" disabled={!on || !more}
              onClick={() => dispatch({ type: "lt-sample", employeeId: me,
                date })}>{t("locationtrail.run")}</Button>
          </div>)}
      </section>
      <TrailList rows={trailOf(w, me, date)}
        who={data.employee(me).name[lang]} />
    </div>
  );
}
