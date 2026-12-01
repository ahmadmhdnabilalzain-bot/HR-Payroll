import { useDemo } from "../demo/state";
import { verdictOf } from "../demo/approvals";
import { useLocale } from "../i18n/LocaleProvider";
import { payApprovals, payApprovalHref } from "../payfx/decisions";
import { KIND_WORD } from "../payfx/notices";
import { Money } from "../ui/Money";
import { Empty, Guide, PageFoot, PageHead } from "../ui/templates";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { RowLink } from "../ui/RowLink";
import { hrefOf } from "../demo/route";
import { dayMonth, whoIs } from "./derive";
import g from "./v2Group.module.css";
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
      ) : (
        <div className={g.grid}>
          <Card variant="flat" as="section" labelledBy="gm-req"
            className={g.half}>
            <SectionHeader level={2} id="gm-req"
              title={t("payfx.gmRequests")} />
            {waiting.length === 0 ? (
              <div data-testid="gm-requests-none">
                <Empty compact title={t("payfx.gmRequestsNone")} /></div>
            ) : (
              <ul className={g.list} data-testid="gm-requests">
                {waiting.map((a) => (
                  <li key={a.id}>
                    <RowLink href={payApprovalHref(a.subjectId)}>
                      <span className={g.rowBody}>
                        <Avatar id={a.makerId} size={32}
                          name={data.employee(a.makerId).name.en} />
                        <span className={g.rowText}>
                          <span>{lang === "ar" ? a.title.ar : a.title.en}
                          </span>
                          <span className={g.note}>{whoIs(data, a.makerId)},
                            {" "}{dayMonth(a.requestedOn, lang)}</span>
                        </span>
                        {a.amountFils !== null && (
                          <Money value={a.amountFils} size="sm" />)}
                      </span>
                    </RowLink>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card variant="flat" as="section" labelledBy="gm-notes"
            className={g.half}>
            <SectionHeader level={2} id="gm-notes"
              title={t("payfx.gmNotices")} />
            {notes.length === 0 ? (
              <div data-testid="gm-notes-none">
                <Empty compact title={t("payfx.gmNoticesNone")} /></div>
            ) : (
              <ul className={g.list} data-testid="gm-notes">
                {notes.map((n) => (
                  <li key={n.id}>
                    <RowLink href={n.href} onActivate={() => dispatch({
                      type: "pay-notice-read", id: n.id })}>
                      <span className={g.rowBody}>
                        <Avatar id={n.by} size={32}
                          name={data.employee(n.by).name.en} />
                        <span className={g.rowText}>
                          <span>{t(KIND_WORD[n.kind])}: {n.subject}</span>
                          <span className={g.note}>{t("payfx.noticeFrom", {
                            name: whoIs(data, n.by),
                            date: dayMonth(n.on, lang) })}: {n.note}</span>
                        </span>
                      </span>
                    </RowLink>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
      <PageFoot />
    </div>
  );
}
