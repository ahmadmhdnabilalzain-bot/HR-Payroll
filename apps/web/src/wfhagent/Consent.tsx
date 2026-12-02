import { formatDate } from "../i18n/format";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { Empty } from "../ui/templates";
import { useWfh } from "./useWfh";
import s from "./wfhagent.module.css";

/** What is never captured: shown first, on every agent page. */
export function NeverCaptured() {
  const { t } = useWfh();
  return (
    <Card as="section" labelledBy="wfh-never" variant="tinted" tone="info"
      informational>
      <SectionHeader level={2} id="wfh-never" title={t("wfh.neverTitle")} />
      <p className={s.text}>{t("wfh.neverText")}</p>
      <SectionHeader level={3} title={t("wfh.collectsTitle")} />
      <p className={s.text}>{t("wfh.collectsText")}</p>
    </Card>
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
    <Card as="section" labelledBy="wfh-consent" container>
      <SectionHeader id="wfh-consent" title={t("wfh.consentTitle")} />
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
    </Card>
  );
}
