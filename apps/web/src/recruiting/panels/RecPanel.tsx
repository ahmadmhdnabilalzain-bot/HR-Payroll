import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref, type ItemKind } from "../../item/href";
import b from "../../ui/button.module.css";
import { intViews, nameOf, reminders } from "../log";
import { useRec } from "../useRec";
import { CandidatePanel } from "./CandidatePanel";
import { InterviewPanel } from "./InterviewPanel";
import { OfferPanel } from "./OfferPanel";
import { ReqPanel } from "./ReqPanel";
import s from "../recruiting.module.css";

/**
 * What the item page shows under "How to fix it" for a recruiting
 * record: the working panel for that kind of record. The item page
 * itself gives the what, why, owner, next steps and history.
 */
export function RecPanel(p: { item: ItemKind; id: string }) {
  switch (p.item) {
    case "rec-requisition": return <ReqPanel id={p.id} />;
    case "rec-candidate": return <CandidatePanel id={p.id} />;
    case "rec-interview": return <InterviewPanel id={p.id} />;
    case "rec-offer": return <OfferPanel id={p.id} />;
    case "rec-reminder": return <ReminderPanel id={p.id} />;
    default: return null;
  }
}

/** A scorecard that is due: send the reminder, or go and fill it. */
function ReminderPanel(p: { id: string }) {
  const rec = useRec();
  const { data, state, role, me } = rec;
  const { lang } = useLocale();
  const r = reminders(data, state).find((x) => x.id === p.id);
  if (r === undefined) return <p className={s.quiet}>The scorecard is in.
    Nothing is due.</p>;
  const iv = intViews(data, state).find((i) => i.id === r.interviewId);
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>From</dt><dd>{nameOf(data, r.interviewerId)}</dd>
        <dt>Due</dt><dd className={r.overdue ? s.late : undefined}>
          {formatDate(r.dueIso, lang)}{r.overdue ? ", late" : ""}</dd>
        <dt>Reminders sent</dt><dd>{r.sent}{r.lastSentIso === null ? ""
          : `, the last on ${formatDate(r.lastSentIso, lang)}`}</dd>
      </dl>
      <p className={s.quiet}>The rule: a reminder goes automatically on
        the due date, then HR can send another. In the app only; nothing
        is emailed.</p>
      <div className={s.row}>
        {iv !== undefined && (
          <a className={`${b.btn} ${r.interviewerId === me ? b.primary
            : b.secondary}`} href={itemHref("rec-interview", iv.id)}>
            {r.interviewerId === me ? "Fill in your scorecard"
              : "Open the interview"}</a>
        )}
        {role === "hr" && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => rec.run({ kind: "remind",
              interviewId: r.interviewId, toId: r.interviewerId,
              auto: false }, `Reminder sent to ${nameOf(data,
              r.interviewerId)} in the app.`)}>Send a reminder</button>
        )}
      </div>
    </div>
  );
}
