import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref, type ItemKind } from "../../item/href";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { intViews, nameOf, reminders } from "../log";
import { useRec } from "../useRec";
import { CandidatePanel } from "./CandidatePanel";
import { InterviewPanel } from "./InterviewPanel";
import { OfferPanel } from "./OfferPanel";
import { ReqPanel } from "./ReqPanel";
import s from "./RecPanel.module.css";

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
  const { lang, t } = useLocale();
  const r = reminders(data, state).find((x) => x.id === p.id);
  if (r === undefined) return <p className={s.quiet}>{t(
    "swRecruiting.rpDone")}</p>;
  const iv = intViews(data, state).find((i) => i.id === r.interviewId);
  return (
    <div className={s.panel}>
      <Card pad="md" informational>
        <dl className={s.facts}>
          <dt>{t("swRecruiting.rpFrom")}</dt><dd>{nameOf(data,
            r.interviewerId)}</dd>
          <dt>{t("swRecruiting.rpDue")}</dt><dd className={r.overdue ? s.late
            : undefined}>{formatDate(r.dueIso, lang)}{r.overdue ? t(
            "swRecruiting.rpLate") : ""}</dd>
          <dt>{t("swRecruiting.rpSent")}</dt><dd>{r.sent}{r.lastSentIso ===
            null ? "" : t("swRecruiting.rpLastOn", { date: formatDate(
              r.lastSentIso, lang) })}</dd>
        </dl>
      </Card>
      <p className={s.quiet}>{t("swRecruiting.rpRule")}</p>
      <div className={s.row}>
        {iv !== undefined && (
          <a className={`${b.btn} ${r.interviewerId === me ? b.primary
            : b.secondary}`} href={itemHref("rec-interview", iv.id)}>
            {r.interviewerId === me ? t("swRecruiting.rpFillIn")
              : t("swRecruiting.rpOpenInterview")}</a>
        )}
        {role === "hr" && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => rec.run({ kind: "remind",
              interviewId: r.interviewId, toId: r.interviewerId,
              auto: false }, t("swRecruiting.ipReminderSent",
              { name: nameOf(data, r.interviewerId) }))}>{t(
              "swRecruiting.ipSendReminder")}</button>
        )}
      </div>
    </div>
  );
}
