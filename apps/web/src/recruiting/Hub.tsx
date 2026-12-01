import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { PageHead } from "../ui/templates";
import {
  Avatar, Card, IconChip, SectionHeader, StatTile, StatusChip,
} from "../ui/kit";
import { Briefcase, CalendarCheck, FileCheck2, Users } from "../ui/kit/icons";
import { rightsFor } from "./access";
import { candViews, intViews, isClosed, nameOf, reminders } from "./log";
import { offerViews, OFFER_KEY } from "./offers";
import { screenHref } from "./nav";
import { reqViews } from "./reqs";
import { AtsLinks } from "./ats/HubLinks";
import { hiringCount } from "./tasks";
import h from "./hiring-pages.module.css";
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
      <div className={h.grid} data-tiles={hr || gm ? 4 : 3}>
        <StatTile className={h.kpi} icon={Briefcase}
          label={t("swRecruiting.hubOpenPositions")} value={reqs.length}
          href={screenHref("requisitions")} />
        <StatTile className={h.kpi} icon={Users}
          label={t("swRecruiting.hubInPipeline")}
          value={mine.filter((c) => !isClosed(c)).length}
          href={screenHref("board")} />
        <StatTile className={h.kpi} icon={CalendarCheck}
          label={t("swRecruiting.hubInterviewsBooked")} value={ivs.length}
          href={screenHref("interviews")} />
        {(hr || gm) && (
          <StatTile className={h.kpi} icon={FileCheck2}
            label={t("swRecruiting.hubOffersToSign")} value={offers.length}
            href={screenHref("offers")} />
        )}
        <Card as="section" labelledBy="rec-wait" pad="md"
          informational={rems.length + offers.length + fresh.length === 0}
          className={h.wide}>
          <SectionHeader id="rec-wait"
            title={t("swRecruiting.hubWaitingTitle")} />
          {rems.length + offers.length + fresh.length === 0 ? (
            <p className={s.quiet}>{t("swRecruiting.hubNothingWaiting")}</p>
          ) : (
            <ul className={h.list}>
              {rems.map((r) => (
                <li key={r.id} className={h.listRow}>
                  <Avatar id={r.interviewerId}
                    name={nameOf(data, r.interviewerId)} size={32} />
                  <a className={h.rowLink} href={itemHref("rec-reminder",
                    r.id)}>{t("swRecruiting.hubScorecardDue", {
                    name: nameOf(data, r.interviewerId) })}</a>
                  <StatusChip tone={r.overdue ? "critical" : "neutral"}
                    quiet>{t("swRecruiting.hubDue", {
                    date: formatDate(r.dueIso, lang) })}</StatusChip>
                </li>))}
              {offers.map((o) => (
                <li key={o.id} className={h.listRow}>
                  <Avatar id={o.candidateId} name={o.candidateName}
                    size={32} />
                  <a className={h.rowLink} href={itemHref("rec-offer",
                    o.id)}>{t("swRecruiting.hubOfferFor", { title: o.title,
                    name: o.candidateName })}</a>
                  <StatusChip tone="attention" quiet>{t(
                    OFFER_KEY[o.state])}</StatusChip>
                </li>))}
              {fresh.map((c) => (
                <li key={c.id} className={h.listRow}>
                  <Avatar id={c.id} name={c.name} size={32} />
                  <a className={h.rowLink} href={itemHref("rec-candidate",
                    c.id)}>{t("swRecruiting.hubNewApplicant", {
                    name: c.name })}</a>
                  <span className={s.quiet}>{t("swRecruiting.hubApplied", {
                    date: formatDate(c.appliedIso, lang) })}</span>
                </li>))}
            </ul>
          )}
        </Card>
        <Card as="section" labelledBy="rec-open" pad="md"
          informational={reqs.length === 0} className={h.narrow}>
          <SectionHeader id="rec-open"
            title={t("swRecruiting.hubOpenPositions")} />
          {reqs.length === 0 ? <p className={s.quiet}>{t(
            "swRecruiting.hubNoOpen")}</p>
            : (
            <ul className={h.list}>
              {reqs.map((r) => (
                <li key={r.key} className={h.listRow}>
                  <IconChip icon={Briefcase} size={28} />
                  <a className={h.rowLink} href={itemHref("rec-requisition",
                    r.key)}>{r.title}, {r.departmentText}</a>
                  <span className={s.quiet}>{t("swRecruiting.hubSeatLine", {
                    count: r.headcount, grade: r.grade,
                    n: mine.filter((c) => c.requisitionId === r.key &&
                      !isClosed(c)).length })}</span>
                </li>))}
            </ul>
          )}
        </Card>
        <Card as="div" pad="md" className={h.full}>
          <ul className={h.list} aria-label={t("swRecruiting.hubScreens")}>
            <li className={h.listRow}><a className={h.rowLink} href={
              screenHref("board")}>{t("swRecruiting.hubScrBoard")}</a></li>
            <li className={h.listRow}><a className={h.rowLink} href={
              screenHref("interviews")}>{t(
              "swRecruiting.hubScrInterviews")}</a></li>
            {(hr || gm) && <li className={h.listRow}><a className={h.rowLink}
              href={screenHref("offers")}>{t(
              "swRecruiting.hubScrOffers")}</a></li>}
            <li className={h.listRow}><a className={h.rowLink} href={
              screenHref("referrals")}>{t(
              "swRecruiting.hubScrReferrals")}</a></li>
            {hr && <li className={h.listRow}><a className={h.rowLink} href={
              screenHref("pool")}>{t("swRecruiting.hubScrPool")}</a></li>}
            {(hr || gm) && <li className={h.listRow}><a className={h.rowLink}
              href={screenHref("reports")}>{t(
              "swRecruiting.hubScrReports")}</a></li>}
            <AtsLinks office={hr || gm} />
          </ul>
        </Card>
      </div>
    </section>
  );
}
