import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { PageHead } from "../ui/templates";
import { rightsFor } from "./access";
import { candViews, intViews, isClosed, nameOf, reminders } from "./log";
import { offerViews, OFFER_WORD } from "./offers";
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
  const { lang } = useLocale();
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
      <PageHead id="rec-h" title="Recruiting"
        lede="From an open position to the joiner checklist: job post,
          pipeline, interviews, scorecards, offers and onboarding."
        meta={<span>Hiring: {count} waiting for you</span>} />
      <div className={s.kpis}>
        <div className={s.kpi}><span className={s.kpiNum}>{reqs.length}
          </span><a href={screenHref("requisitions")}>Open positions</a>
        </div>
        <div className={s.kpi}><span className={s.kpiNum}>{mine.filter(
          (c) => !isClosed(c)).length}</span><a href={screenHref("board")}>
          Candidates in the pipeline</a></div>
        <div className={s.kpi}><span className={s.kpiNum}>{ivs.length}
          </span><a href={screenHref("interviews")}>Interviews booked</a>
        </div>
        {(hr || gm) && (
          <div className={s.kpi}><span className={s.kpiNum}>{offers.length}
            </span><a href={screenHref("offers")}>Offers to sign</a></div>
        )}
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>Waiting for you</h2>
        {rems.length + offers.length + fresh.length === 0 ? (
          <p className={s.quiet}>Nothing is waiting. Late scorecards, offers
            to sign and new applicants show here.</p>
        ) : (
          <ul className={s.chain}>
            {rems.map((r) => (
              <li key={r.id}><a href={itemHref("rec-reminder", r.id)}>
                Scorecard due from {nameOf(data, r.interviewerId)}</a>
              <span className={r.overdue ? s.late : s.quiet}>due {
                formatDate(r.dueIso, lang)}</span></li>))}
            {offers.map((o) => (
              <li key={o.id}><a href={itemHref("rec-offer", o.id)}>Offer
                for {o.title}: {o.candidateName}</a><span className={
                s.quiet}>{OFFER_WORD[o.state]}</span></li>))}
            {fresh.map((c) => (
              <li key={c.id}><a href={itemHref("rec-candidate", c.id)}>
                New applicant: {c.name}</a><span className={s.quiet}>
                applied {formatDate(c.appliedIso, lang)}</span></li>))}
          </ul>
        )}
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>Open positions</h2>
        {reqs.length === 0 ? <p className={s.quiet}>No open position.</p>
          : (
          <ul className={s.chain}>
            {reqs.map((r) => (
              <li key={r.key}><a href={itemHref("rec-requisition", r.key)}>
                {r.title}, {r.departmentText}</a><span className={s.quiet}>
                {r.headcount} seat{r.headcount === 1 ? "" : "s"}, grade {
                  r.grade}, {mine.filter((c) => c.requisitionId === r.key
                  && !isClosed(c)).length} in the pipeline</span></li>))}
          </ul>
        )}
      </div>
      <ul className={s.chain} aria-label="Recruiting screens">
        <li><a href={screenHref("board")}>Pipeline board</a></li>
        <li><a href={screenHref("interviews")}>Interviews</a></li>
        {(hr || gm) && <li><a href={screenHref("offers")}>Offers</a></li>}
        <li><a href={screenHref("referrals")}>Referrals</a></li>
        {hr && <li><a href={screenHref("pool")}>Talent pool</a></li>}
        {(hr || gm) && <li><a href={screenHref("reports")}>Reports and
          analytics</a></li>}
        <AtsLinks office={hr || gm} />
      </ul>
    </section>
  );
}
