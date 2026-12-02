import { useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { itemHref } from "../../item/href";
import { Card, SectionHeader } from "../../ui/kit";
import { candViews, intViews, nameOf, reminders, type IntView }
  from "../log";
import { reqByKey } from "../reqs";
import { scoreOf } from "../score";
import type { Slot } from "../slots";
import { draftMessage, notSentText } from "../words";
import { useRec } from "../useRec";
import { Scroll } from "../Scroll";
import { VideoBlock } from "../../videomeet/VideoBlock";
import { withVideoLink } from "../../videomeet/invite";
import { useVideo } from "../../videomeet/useVideo";
import { Scheduler } from "./Scheduler";
import { MeetingFact } from "../ats/MeetingFact";
import s from "./InterviewPanel.module.css";

/**
 * An interview: when, who, the scorecards. HR moves, cancels, marks it
 * as held and reminds; each panel member files their own scorecard
 * against the role's competencies. An interviewer sees the others'
 * scorecards only after filing their own, so nobody anchors on them.
 */
export function InterviewPanel(p: { id: string }) {
  const rec = useRec();
  const { data, state, role, me } = rec;
  const { lang, t } = useLocale();
  const video = useVideo();
  const iv = intViews(data, state).find((i) => i.id === p.id);
  const [moving, setMoving] = useState(false);
  const [slot, setSlot] = useState<Slot | null>(null);
  if (iv === undefined) return null;
  const cand = candViews(data, state).find((c) => c.id ===
    iv.candidateId);
  const req = cand === undefined ? null : reqByKey(data, state,
    cand.requisitionId);
  const comps = data.recruiting.competencies(req?.jobKey ?? "");
  const hr = role === "hr";
  const mine = iv.panelIds.includes(me);
  const myCard = iv.cards.find((c) => c.interviewerId === me);
  const canSeeAll = hr || role === "gm" || (req !== null &&
    req.hiringManagerId === me) || myCard !== undefined;
  const shown = canSeeAll ? iv.cards : [];
  const basis = scoreOf(comps, shown, iv.panelIds.length,
    iv.missing.map((x) => nameOf(data, x)));
  const rems = reminders(data, state).filter((r) => r.interviewId === iv.id);
  const open = iv.status === "booked" || iv.status === "held";
  const move = (): void => {
    if (slot === null) return;
    rec.run({ kind: "interview-move", interviewId: iv.id, iso: slot.iso,
      time: slot.time, fromIso: iv.iso, fromTime: iv.time },
    t("swRecruiting.ipMoved", { date: formatDate(slot.iso, lang),
      time: slot.time }));
    setMoving(false);
    setSlot(null);
  };
  const plain = cand === undefined ? "" : draftMessage("invite", {
    candidate: cand.name, title: req?.title ?? "", bank: data.companyName.en,
    slot: `${formatDate(iv.iso, lang)} at ${iv.time}` });
  const invite = video.on ? withVideoLink(plain, iv.meetingLink, lang)
    : plain;
  return (
    <div className={s.panel}>
      <Card pad="md" container>
        <dl className={s.facts}>
          <dt>{t("swRecruiting.ipWhen")}</dt><dd>{t("swRecruiting.ipWhenLine",
            { date: formatDate(iv.iso, lang), time: iv.time,
              minutes: data.recruiting.defaults.interviewMinutes })}</dd>
          <dt>{t("swRecruiting.ipPanel")}</dt><dd>{iv.panelIds.map((x) =>
            nameOf(data, x)).join(", ")}</dd>
          <dt>{t("swRecruiting.ipStatus")}</dt><dd>{{
            booked: t("swRecruiting.ivWordBooked"),
            held: t("swRecruiting.ipHeld"), done: t("swRecruiting.ipDone"),
            cancelled: t("swRecruiting.ivWordCancelled") }[iv.status]}{
            iv.rescheduled > 0 ? t("swRecruiting.ipMovedTimes",
              { count: iv.rescheduled }) : ""}</dd>
          <dt>{t("swRecruiting.ipCandidate")}</dt><dd><a href={itemHref(
            "rec-candidate",
            iv.candidateId)}>{cand?.name ?? iv.candidateId}</a></dd>
          <MeetingFact link={iv.meetingLink} />
        </dl>
      </Card>
      <VideoBlock iv={iv} />
      {hr && open && (
        <div className={s.row}>
          {iv.status === "booked" && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => rec.run({ kind: "interview-held",
                interviewId: iv.id }, t("swRecruiting.ipMarkedHeld"))}>
              {t("swRecruiting.ipMarkHeld")}</button>
          )}
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setMoving(!moving)} aria-expanded={moving}>
            {t("swRecruiting.ipMoveAnother")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => rec.run({ kind: "interview-cancel",
              interviewId: iv.id }, t("swRecruiting.ipCancelled"))}>{t(
            "swRecruiting.ipCancel")}</button>
        </div>
      )}
      {moving && (
        <Card as="section" container pad="md"
          ariaLabel={t("swRecruiting.ipPickNew")}>
          <SectionHeader level={3} title={t("swRecruiting.ipPickNew")} />
          <div className={s.form}>
            <Scheduler panelIds={iv.panelIds} excludeId={iv.id}
              picked={slot} onPick={setSlot} />
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={slot === null} onClick={move}>{t(
                "swRecruiting.ipMoveBtn")}</button>
            </div>
          </div>
        </Card>
      )}
      {hr && cand !== undefined && iv.status === "booked" && (
        <Card as="section" container pad="md"
          ariaLabel={t("swRecruiting.ipMessageFor")}>
          <SectionHeader level={3} title={t("swRecruiting.ipMessageFor")} />
          <div className={s.draft}>{invite}</div>
          <p className={s.quiet}>{notSentText(t)}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => rec.run({ kind: "message", candId: cand.id,
                message: "invite", text: invite },
                t("swRecruiting.ipInviteSaved"))}>{t(
                "swRecruiting.ipSaveMessage")}</button>
          </div>
        </Card>
      )}
      {iv.status === "held" && rems.length > 0 && (
        <Card as="section" container pad="md"
          ariaLabel={t("swRecruiting.ipFeedbackDue")}>
          <SectionHeader level={3} title={t("swRecruiting.ipFeedbackDue")} />
          <ul className={s.list}>
            {rems.map((r) => (
              <li key={r.id}>
                <a href={itemHref("rec-reminder", r.id)}>{nameOf(data,
                  r.interviewerId)}</a>
                <span className={r.overdue ? s.late : s.quiet}>{t(
                  "swRecruiting.ipDueSent", { date: formatDate(r.dueIso,
                    lang), count: r.sent })}</span>
                {hr && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => rec.run({ kind: "remind",
                      interviewId: iv.id, toId: r.interviewerId,
                      auto: false }, t("swRecruiting.ipReminderSent",
                      { name: nameOf(data, r.interviewerId) }))}>{t(
                      "swRecruiting.ipSendReminder")}</button>
                )}
              </li>
            ))}
          </ul>
          <p className={s.quiet}>{t("swRecruiting.ipReminderRule")}</p>
        </Card>
      )}
      {mine && (iv.status === "held" || iv.status === "done" ||
        iv.status === "booked") && (
        <Scorecard iv={iv} comps={comps} />
      )}
      <ScoresBlock iv={iv} basis={basis} canSee={canSeeAll} comps={comps} />
    </div>
  );
}

function ScoresBlock(p: { iv: IntView; basis: ReturnType<typeof scoreOf>;
  canSee: boolean; comps: { id: string; label: string;
    weight: number }[] }) {
  const { data } = useRec();
  const { t } = useLocale();
  if (!p.canSee) {
    return (
      <Card variant="flat" pad="sm" informational>
        <p className={s.body}>{t("swRecruiting.ipOthersLater")}</p>
      </Card>
    );
  }
  if (p.iv.cards.length === 0) {
    return <p className={s.quiet}>{t("swRecruiting.ipNoCards")}</p>;
  }
  return (
    <Card as="section" pad="md" informational
      ariaLabel={t("swRecruiting.ipScorecards")}>
      <SectionHeader level={3} title={t("swRecruiting.ipScorecards")} />
      <Scroll label={t("swRecruiting.ipCardsTable")}>
        <table className={s.table}>
          <caption className="visually-hidden">{t(
            "swRecruiting.ipRatingsBy")}</caption>
          <thead><tr><th scope="col">{t("swRecruiting.ipCompetency")}</th>
            <th scope="col" className={s.num}>{t(
              "swRecruiting.ipWeight")}</th>
            {p.iv.cards.map((c) => (
              <th key={c.id} scope="col" className={s.num}>{nameOf(data,
                c.interviewerId).split(" ")[0]}</th>))}</tr></thead>
          <tbody>
            {p.comps.map((k) => (
              <tr key={k.id}><th scope="row">{k.label}</th>
                <td className={s.num}>{k.weight}%</td>
                {p.iv.cards.map((c) => (<td key={c.id} className={s.num}>
                  {c.ratings[k.id] ?? t("swRecruiting.ipNone")}</td>))}</tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <p className={s.body}>{t("swRecruiting.ipWeightedLabel")} <strong
        className={s.score}>{p.basis.score === null
          ? t("swRecruiting.repNoneYet") : t("swRecruiting.cpScoreOf5",
            { score: p.basis.score.toFixed(1) })}</strong></p>
      <p className={s.quiet}>{p.basis.text}</p>
      <ul className={s.list}>
        {p.iv.cards.map((c) => (
          <li key={c.id}><strong>{nameOf(data, c.interviewerId)}</strong>
            <span>{t("swRecruiting.ipRecommends", { rec: {
              yes: t("swRecruiting.ipRecYesLow"),
              maybe: t("swRecruiting.ipRecMaybeLow"),
              no: t("swRecruiting.ipRecNoLow") }[c.recommendation] })}</span>
            <span className={s.quiet}>{c.comment}</span></li>
        ))}
      </ul>
    </Card>
  );
}

/** One interviewer's scorecard: every competency rated, a person's call. */
function Scorecard(p: { iv: IntView; comps: { id: string; label: string;
  weight: number }[] }) {
  const rec = useRec();
  const { t } = useLocale();
  const mine = p.iv.cards.find((c) => c.interviewerId === rec.me);
  const [ratings, setRatings] = useState<Record<string, number>>(
    mine?.ratings ?? {});
  type Pick = "yes" | "maybe" | "no" | "";
  const [pick, setPick] = useState<Pick>(mine?.recommendation ?? "");
  const [text, setText] = useState(mine?.comment ?? "");
  const full = p.comps.every((k) => ratings[k.id] !== undefined) &&
    pick !== "";
  const submit = (): void => {
    if (!full) return;
    rec.run({ kind: "score", interviewId: p.iv.id,
      interviewerId: rec.me, ratings, recommendation: pick,
      comment: text.trim() }, t("swRecruiting.ipFiled"));
  };
  return (
    <Card as="section" container pad="md" labelledBy="sc-h">
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        submit(); }} aria-labelledby="sc-h">
        <SectionHeader id="sc-h" level={3} title={mine === undefined
          ? t("swRecruiting.ipYourCard")
          : t("swRecruiting.ipYourCardFiled")} />
        <p className={s.quiet}>{t("swRecruiting.ipRateHelp")}</p>
        {p.comps.map((k) => (
          <fieldset key={k.id} className={s.fieldset}>
            <legend>{k.label} ({k.weight}%)</legend>
            <div className={s.rate}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n}><input type="radio" name={`r-${k.id}`}
                  checked={ratings[k.id] === n}
                  onChange={() => setRatings({ ...ratings, [k.id]: n })} />
                  {n}</label>
              ))}
            </div>
          </fieldset>
        ))}
        <label className={s.field}>{t("swRecruiting.ipRecommendation")}
          <select value={pick} onChange={(e) => setPick(e.target.value as
            Pick)}>
            <option value="">{t("swRecruiting.ipChoose")}</option>
            <option value="yes">{t("swRecruiting.ipGoAhead")}</option>
            <option value="maybe">{t("swRecruiting.ipUndecided")}</option>
            <option value="no">{t("swRecruiting.ipNotThisTime")}</option>
          </select></label>
        <label className={s.field}>{t("swRecruiting.ipWhatSaw")}
          <textarea value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!full}>{mine === undefined
              ? t("swRecruiting.ipFile") : t("swRecruiting.ipSaveChange")}
          </button>
          {!full && <span className={s.quiet}>{t(
            "swRecruiting.ipRateAll")}</span>}
        </div>
      </form>
    </Card>
  );
}
