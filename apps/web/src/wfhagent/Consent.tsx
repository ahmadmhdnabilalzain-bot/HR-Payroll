import { formatDate } from "../i18n/format";
import { Button } from "../ui/Button";
import { Empty } from "../ui/templates";
import { useWfh } from "./useWfh";
import s from "./wfhagent.module.css";

/** What is never captured: shown first, on every agent page. */
export function NeverCaptured() {
  const { t } = useWfh();
  return (
    <section className={`${s.card} ${s.never}`} aria-labelledby="wfh-never">
      <h2 id="wfh-never" className={s.title}>{t("wfh.neverTitle")}</h2>
      <p className={s.text}>{t("wfh.neverText")}</p>
      <h3 className={s.title}>{t("wfh.collectsTitle")}</h3>
      <p className={s.text}>{t("wfh.collectsText")}</p>
    </section>
  );
}

/**
 * The person's own decision: the notice text, Agree or Decline, and
 * once agreed, Withdraw (with or without moving their samples to the
 * archive). Only the person signed in decides for themselves.
 */
export function Consent() {
  const { t, lang, w, me, asOf, dispatch, readOnly } = useWfh();
  const c = w.consents[me];
  const go = (decision: "granted" | "declined") => dispatch({
    type: "wfha-consent", employeeId: me, decision, on: asOf });
  const out = (archive: boolean) => dispatch({ type: "wfha-withdraw",
    employeeId: me, archive, on: asOf });
  const status = c === undefined ? t("wfh.consentNone")
    : t(c.decision === "granted" ? "wfh.consentGranted"
      : c.decision === "declined" ? "wfh.consentDeclined"
        : "wfh.consentWithdrawn", { date: formatDate(c.on, lang) });
  return (
    <section className={s.card} aria-labelledby="wfh-consent">
      <h2 id="wfh-consent" className={s.title}>{t("wfh.consentTitle")}</h2>
      <p className={s.text}>{t("wfh.consentText",
        { version: w.noticeVersion })}</p>
      {c === undefined ? <Empty compact title={status} />
        : <p className={s.text} role="status">{status}</p>}
      {!readOnly && (c?.decision === "granted" ? (
        <>
          <div className={s.row}>
            <Button variant="secondary" onClick={() => out(false)}>
              {t("wfh.withdraw")}</Button>
            <Button variant="secondary" onClick={() => out(true)}>
              {t("wfh.withdrawArchive")}</Button>
          </div>
          <p className={s.muted}>{t("wfh.withdrawNote")}</p>
        </>
      ) : (
        <div className={s.row}>
          <Button variant="primary" onClick={() => go("granted")}>
            {t("wfh.agree")}</Button>
          {c?.decision !== "declined" && (
            <Button variant="secondary" onClick={() => go("declined")}>
              {t("wfh.decline")}</Button>)}
        </div>
      ))}
    </section>
  );
}
