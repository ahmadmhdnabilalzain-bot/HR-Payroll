import { latestConsent } from "@payroll/time-client/location-trail";
import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { Button } from "../ui/Button";
import { PageHead } from "../ui/templates";
import { consentWord, timeText } from "./model";
import { Indicator, PrivacyNote } from "./Parts";
import { eventsOf } from "./state";
import { useTrail } from "./useTrail";
import s from "./locationtrail.module.css";

/**
 * `#/trail/consent`: the person's own decision. The consent text,
 * Agree or Withdraw, and every decision so far with its time (the
 * record is append-only). Withdrawing stops sampling at once and moves
 * the person's points out of every view. Only the person signed in
 * decides, for themselves.
 */
export function Consent() {
  const { t, lang, w, me, date, dispatch, readOnly } = useTrail();
  const events = eventsOf(w, me);
  const word = consentWord(events);
  const last = latestConsent(events);
  const when = last === null ? null : { time: timeText(last.at),
    date: formatDate(last.at.slice(0, 10), lang) };
  const go = (decision: "agree" | "withdraw") => dispatch({
    type: "lt-consent", employeeId: me, decision, date });
  return (
    <div className={s.page}>
      <PageHead title={t("locationtrail.consentTitle")}
        lede={t("locationtrail.consentLede")}
        actions={<a className={s.link} href={hrefOf("trail", "me")}>
          {t("locationtrail.toTrail")}</a>} />
      <Indicator />
      <section className={s.card} aria-labelledby="lt-consent">
        <h2 id="lt-consent" className={s.title}>
          {t("locationtrail.title")}</h2>
        <p className={s.text}>{t("locationtrail.consentText")}</p>
        <p className={s.text} role="status">{when === null
          ? t("locationtrail.consentNone")
          : t(word === "agreed" ? "locationtrail.consentAgreed"
            : "locationtrail.consentWithdrawn", when)}</p>
        {!w.companyOn && <p className={s.muted}>
          {t("locationtrail.companyOffNote")}</p>}
        {!readOnly && (
          <div className={s.row}>
            {word === "agreed"
              ? <Button variant="secondary" onClick={() => go("withdraw")}>
                {t("locationtrail.withdraw")}</Button>
              : <Button variant="primary" onClick={() => go("agree")}>
                {t("locationtrail.agree")}</Button>}
          </div>)}
        {events.length > 0 && (
          <>
            <h3 className={s.title}>{t("locationtrail.historyTitle")}</h3>
            <ul className={s.list} data-testid="lt-history">
              {events.map((e, i) => (
                <li key={`${e.at}-${i}`} className={s.muted}>
                  {t("locationtrail.historyLine", {
                    decision: t(e.decision === "agree"
                      ? "locationtrail.decAgree"
                      : "locationtrail.decWithdraw"),
                    time: timeText(e.at),
                    date: formatDate(e.at.slice(0, 10), lang) })}</li>))}
            </ul>
          </>)}
      </section>
      <PrivacyNote />
    </div>
  );
}
