import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import {
  Avatar, Card, IconChip, SectionHeader, StatTile, StatusChip,
} from "../ui/kit";
import { Briefcase, CalendarDays, Signature, Users } from "../ui/kit/icons";
import { PageHead } from "../ui/templates";
import { rightsFor } from "./access";
import { candViews, intViews, isClosed, nameOf, reminders } from "./log";
import { offerViews, OFFER_KEY } from "./offers";
import { screenHref } from "./nav";
import { reqViews } from "./reqs";
import { AtsLinks } from "./ats/HubLinks";
import { hiringCount } from "./tasks";
import s from "./recruiting.module.css";
import h from "./Hub.module.css";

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
      <div className={h.stats} data-tiles={hr || gm ? 4 : 3}>
        <StatTile label={t("swRecruiting.hubOpenPositions")}
          value={reqs.length} icon={Briefcase}
          href={screenHref("requisitions")} />
        <StatTile label={t("swRecruiting.hubInPipeline")}
          value={mine.filter((c) => !isClosed(c)).length} icon={Users}
          href={screenHref("board")} />
        <StatTile label={t("swRecruiting.hubInterviewsBooked")}
          value={ivs.length} icon={CalendarDays}
          href={screenHref("interviews")} />
        {(hr || gm) && (
          <StatTile label={t("swRecruiting.hubOffersToSign")}
            value={offers.length} icon={Signature}
            href={screenHref("offers")} />
        )}
      </div>
      <Card as="section" labelledBy="rec-wait" pad="md" container
        informational={rems.length + offers.length + fresh.length === 0}>
        <SectionHeader level={2} id="rec-wait"
          title={t("swRecruiting.hubWaitingTitle")} />
        {rems.length + offers.length + fresh.length === 0 ? (
          <p className={s.quiet}>{t("swRecruiting.hubNothingWaiting")}</p>
        ) : (
          <ul className={h.rows}>
            {rems.map((r) => (
              <li key={r.id} className={h.row}>
                <Avatar id={r.interviewerId} size={32}
                  name={nameOf(data, r.interviewerId)} />
                <a href={itemHref("rec-reminder", r.id)}>
                  {t("swRecruiting.hubScorecardDue", {
                    name: nameOf(data, r.interviewerId) })}</a>
                <span className={h.meta}>
                  <StatusChip tone={r.overdue ? "critical" : "neutral"}
                    quiet>{t("swRecruiting.hubDue", {
                      date: formatDate(r.dueIso, lang) })}</StatusChip>
                </span>
              </li>))}
            {offers.map((o) => (
              <li key={o.id} className={h.row}>
                <Avatar id={o.candidateId} size={32} name={o.candidateName} />
                <a href={itemHref("rec-offer", o.id)}>{t(
                  "swRecruiting.hubOfferFor", { title: o.title,
                    name: o.candidateName })}</a>
                <span className={h.meta}>
                  <StatusChip tone="attention" quiet>{t(
                    OFFER_KEY[o.state])}</StatusChip>
                </span>
              </li>))}
            {fresh.map((c) => (
              <li key={c.id} className={h.row}>
                <Avatar id={c.id} size={32} name={c.name} />
                <a href={itemHref("rec-candidate", c.id)}>
                  {t("swRecruiting.hubNewApplicant", { name: c.name })}</a>
                <span className={h.meta}>
                  <StatusChip tone="info" quiet>{t("swRecruiting.hubApplied",
                    { date: formatDate(c.appliedIso, lang) })}</StatusChip>
                </span>
              </li>))}
          </ul>
        )}
      </Card>
      <Card as="section" labelledBy="rec-open" pad="md" container
        informational={reqs.length === 0}>
        <SectionHeader level={2} id="rec-open"
          title={t("swRecruiting.hubOpenPositions")} />
        {reqs.length === 0 ? <p className={s.quiet}>{t(
          "swRecruiting.hubNoOpen")}</p>
          : (
          <ul className={h.rows}>
            {reqs.map((r) => (
              <li key={r.key} className={h.row}>
                <IconChip icon={Briefcase} size={28} />
                <a href={itemHref("rec-requisition", r.key)}>
                {r.title}, {r.departmentText}</a><span className={h.meta}>
                <span className={s.quiet}>{t("swRecruiting.hubSeatLine", {
                  count: r.headcount, grade: r.grade, n: mine.filter((c) =>
                    c.requisitionId === r.key && !isClosed(c)).length })}
                </span></span></li>))}
          </ul>
        )}
      </Card>
      <Card as="section" pad="md" container>
        <ul className={h.links} aria-label={t("swRecruiting.hubScreens")}>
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
      </Card>
    </section>
  );
}
