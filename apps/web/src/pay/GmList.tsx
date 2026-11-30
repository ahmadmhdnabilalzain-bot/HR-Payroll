import { useDemo } from "../demo/state";
import { verdictOf } from "../demo/approvals";
import { useLocale } from "../i18n/LocaleProvider";
import { payApprovals, payApprovalHref } from "../payfx/decisions";
import { KIND_WORD } from "../payfx/notices";
import { Money } from "../ui/Money";
import { Empty, Guide, PageFoot, PageHead } from "../ui/templates";
import { RowLink } from "../ui/RowLink";
import { hrefOf } from "../demo/route";
import { dayMonth, whoIs } from "./derive";
import s from "./pay.module.css";

/**
 * The General manager's own list of pay requests (24aq): the loans,
 * advances, corrections, revisions, settlements and bonus runs that
 * wait for the GM, and the notes the pay desk sent them. HR sees the
 * same list (what is waiting, for whom). It reads the one approvals
 * source, so a decision made here or on the record closes the row.
 */
export function GmList() {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const gm = data.runPeople().checkerId;
  const waiting = payApprovals(data, state).filter((a) =>
    a.checkerId === gm && verdictOf(state, a) === undefined);
  const notes = state.payNotices.filter((n) => n.recipientId === gm);
  return (
    <div className={s.page}>
      <PageHead title={t("payfx.gmTitle")} lede={t("payfx.gmLede")} />
      {waiting.length === 0 && notes.length === 0 ? (
        <div data-testid="gm-none">
          <Guide title={t("payfx.gmGuideTitle")}
            why={t("payfx.gmGuideWhy")}
            steps={[t("payfx.gmGuide1"), t("payfx.gmGuide2"),
              t("payfx.gmGuide3")]}
            way={{ label: t("payfx.gmGuideWay"),
              href: hrefOf("pay-run") }} />
        </div>
      ) : (<>
      <section aria-labelledby="gm-req">
        <h2 id="gm-req" className={s.sectionTitle}>
          {t("payfx.gmRequests")}</h2>
        {waiting.length === 0 ? (
          <div data-testid="gm-requests-none">
            <Empty compact title={t("payfx.gmRequestsNone")} /></div>
        ) : (
          <ul className={s.list} data-testid="gm-requests">
            {waiting.map((a) => (
              <li key={a.id}>
                <RowLink href={payApprovalHref(a.subjectId)}>
                  <span>{lang === "ar" ? a.title.ar : a.title.en}</span>
                  <span className={s.note}>{whoIs(data, a.makerId)}, {
                    dayMonth(a.requestedOn, lang)}</span>
                  {a.amountFils !== null && (
                    <Money value={a.amountFils} size="sm" />)}
                </RowLink>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="gm-notes">
        <h2 id="gm-notes" className={s.sectionTitle}>
          {t("payfx.gmNotices")}</h2>
        {notes.length === 0 ? (
          <div data-testid="gm-notes-none">
            <Empty compact title={t("payfx.gmNoticesNone")} /></div>
        ) : (
          <ul className={s.list} data-testid="gm-notes">
            {notes.map((n) => (
              <li key={n.id}>
                <RowLink href={n.href} onActivate={() => dispatch({
                  type: "pay-notice-read", id: n.id })}>
                  <span>{t(KIND_WORD[n.kind])}: {n.subject}</span>
                  <span className={s.note}>{t("payfx.noticeFrom", {
                    name: whoIs(data, n.by),
                    date: dayMonth(n.on, lang) })}: {n.note}</span>
                </RowLink>
              </li>
            ))}
          </ul>
        )}
      </section>
      </>)}
      <PageFoot />
    </div>
  );
}
