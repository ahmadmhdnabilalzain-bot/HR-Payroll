import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { PageHead } from "../ui/templates";
import { rightsFor } from "./access";
import { candViews, intViews, isClosed, nameOf, reminders } from "./log";
import { offerViews, OFFER_KEY } from "./offers";
import { screenHref } from "./nav";
import { reqViews } from "./reqs";
import { AtsLinks } from "./ats/HubLinks";
import { hiringCount } from "./tasks";
import s from "./recruiting.module.css";

/**
 * Recruiting, front page: what waits for this person first (feedback
 * that is late, offers to sign, new applicants), then the open
 * positions, then the other screens. "Hiring" is its own counter: it
 * is not "Waiting for a decision".
 */
export function Hub() {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const me = personFor(data, state.role);
  const hr = state.role === "hr";
  const gm = state.role === "gm";
  const cands = candViews(data, state);
  const mine = cands.filter((c) => rightsFor(data, state, c).open);
  const rems = reminders(data, state).filter((r) => hr || gm ||
    r.interviewerId === me);
  const offers = offerViews(data, state).filter((o) =>
    (o.state === "signing" || o.state === "ready") && (hr ||
      o.next?.personId === me));
  const fresh = mine.filter((c) => c.stageNow === "applied");
  const reqs = reqViews(data, state).filter((r) => r.status === "open" &&
    (hr || gm || r.hiringManagerId === me || r.request.raisedById === me));
  const ivs = intViews(data, state).filter((i) => i.status === "booked" &&
    (hr || gm || i.panelIds.includes(me)));
  const count = hiringCount(data, state);
  return (
    <section className={s.page} aria-labelledby="rec-h">
      <PageHead id="rec-h" title={t("swRecruiting.hubTitle")}
        lede={t("swRecruiting.hubLede")}
        meta={<span>{t("swRecruiting.hubHiringWaiting", { count })}
        </span>} />
      <div className={s.kpis}>
        <div className={s.kpi}><span className={s.kpiNum}>{reqs.length}
          </span><a href={screenHref("requisitions")}>{t(
            "swRecruiting.hubOpenPositions")}</a>
        </div>
        <div className={s.kpi}><span className={s.kpiNum}>{mine.filter(
          (c) => !isClosed(c)).length}</span><a href={screenHref("board")}>
          {t("swRecruiting.hubInPipeline")}</a></div>
        <div className={s.kpi}><span className={s.kpiNum}>{ivs.length}
          </span><a href={screenHref("interviews")}>{t(
            "swRecruiting.hubInterviewsBooked")}</a>
        </div>
        {(hr || gm) && (
          <div className={s.kpi}><span className={s.kpiNum}>{offers.length}
            </span><a href={screenHref("offers")}>{t(
            "swRecruiting.hubOffersToSign")}</a></div>
        )}
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>{t("swRecruiting.hubWaitingTitle")}</h2>
        {rems.length + offers.length + fresh.length === 0 ? (
          <p className={s.quiet}>{t("swRecruiting.hubNothingWaiting")}</p>
        ) : (
          <ul className={s.chain}>
            {rems.map((r) => (
              <li key={r.id}><a href={itemHref("rec-reminder", r.id)}>
                {t("swRecruiting.hubScorecardDue", {
                  name: nameOf(data, r.interviewerId) })}</a>
              <span className={r.overdue ? s.late : s.quiet}>{t(
                "swRecruiting.hubDue", { date: formatDate(r.dueIso, lang) })}
              </span></li>))}
            {offers.map((o) => (
              <li key={o.id}><a href={itemHref("rec-offer", o.id)}>{t(
                "swRecruiting.hubOfferFor", { title: o.title,
                  name: o.candidateName })}</a><span className={
                s.quiet}>{t(OFFER_KEY[o.state])}</span></li>))}
            {fresh.map((c) => (
              <li key={c.id}><a href={itemHref("rec-candidate", c.id)}>
                {t("swRecruiting.hubNewApplicant", { name: c.name })}</a>
              <span className={s.quiet}>{t("swRecruiting.hubApplied", {
                date: formatDate(c.appliedIso, lang) })}</span></li>))}
          </ul>
        )}
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>{t("swRecruiting.hubOpenPositions")}</h2>
        {reqs.length === 0 ? <p className={s.quiet}>{t(
          "swRecruiting.hubNoOpen")}</p>
          : (
          <ul className={s.chain}>
            {reqs.map((r) => (
              <li key={r.key}><a href={itemHref("rec-requisition", r.key)}>
                {r.title}, {r.departmentText}</a><span className={s.quiet}>
                {t("swRecruiting.hubSeatLine", { count: r.headcount,
                  grade: r.grade, n: mine.filter((c) => c.requisitionId
                    === r.key && !isClosed(c)).length })}</span></li>))}
          </ul>
        )}
      </div>
      <ul className={s.chain} aria-label={t("swRecruiting.hubScreens")}>
        <li><a href={screenHref("board")}>{t(
          "swRecruiting.hubScrBoard")}</a></li>
        <li><a href={screenHref("interviews")}>{t(
          "swRecruiting.hubScrInterviews")}</a></li>
        {(hr || gm) && <li><a href={screenHref("offers")}>{t(
          "swRecruiting.hubScrOffers")}</a></li>}
        <li><a href={screenHref("referrals")}>{t(
          "swRecruiting.hubScrReferrals")}</a></li>
        {hr && <li><a href={screenHref("pool")}>{t(
          "swRecruiting.hubScrPool")}</a></li>}
        {(hr || gm) && <li><a href={screenHref("reports")}>{t(
          "swRecruiting.hubScrReports")}</a></li>}
        <AtsLinks office={hr || gm} />
      </ul>
    </section>
  );
}
