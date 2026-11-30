import { useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { itemHref } from "../../item/href";
import { candViews, intViews, nameOf, reminders, type IntView }
  from "../log";
import { reqByKey } from "../reqs";
import { scoreOf } from "../score";
import type { Slot } from "../slots";
import { draftMessage, MESSAGE_WORD, notSent } from "../words";
import { useRec } from "../useRec";
import { Scroll } from "../Scroll";
import { Scheduler } from "./Scheduler";
import { MeetingFact } from "../ats/MeetingFact";
import s from "../recruiting.module.css";

/**
 * An interview: when, who, the scorecards. HR moves, cancels, marks it
 * as held and reminds; each panel member files their own scorecard
 * against the role's competencies. An interviewer sees the others'
 * scorecards only after filing their own, so nobody anchors on them.
 */
export function InterviewPanel(p: { id: string }) {
  const rec = useRec();
  const { data, state, role, me } = rec;
  const { lang } = useLocale();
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
    `Interview moved to ${formatDate(slot.iso, lang)}, ${slot.time}.`);
    setMoving(false);
    setSlot(null);
  };
  const invite = cand === undefined ? "" : draftMessage("invite", {
    candidate: cand.name, title: req?.title ?? "", bank: data.companyName.en,
    slot: `${formatDate(iv.iso, lang)} at ${iv.time}` });
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>When</dt><dd>{formatDate(iv.iso, lang)}, {iv.time}, {
          data.recruiting.defaults.interviewMinutes} minutes</dd>
        <dt>Panel</dt><dd>{iv.panelIds.map((x) => nameOf(data, x))
          .join(", ")}</dd>
        <dt>Status</dt><dd>{{ booked: "Booked", held: "Held, waiting " +
          "for scorecards", done: "Done, all scorecards in", cancelled:
          "Cancelled" }[iv.status]}{iv.rescheduled > 0
          ? `, moved ${iv.rescheduled} time${iv.rescheduled === 1 ? ""
            : "s"}` : ""}</dd>
        <dt>Candidate</dt><dd><a href={itemHref("rec-candidate",
          iv.candidateId)}>{cand?.name ?? iv.candidateId}</a></dd>
        <MeetingFact link={iv.meetingLink} />
      </dl>
      {hr && open && (
        <div className={s.row}>
          {iv.status === "booked" && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => rec.run({ kind: "interview-held",
                interviewId: iv.id }, "Marked as held. Feedback is due.")}>
              Mark as held</button>
          )}
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setMoving(!moving)} aria-expanded={moving}>
            Move to another time</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => rec.run({ kind: "interview-cancel",
              interviewId: iv.id }, "Interview cancelled.")}>Cancel the
            interview</button>
        </div>
      )}
      {moving && (
        <div className={s.group}>
          <h3 className={s.h3}>Pick a new time</h3>
          <Scheduler panelIds={iv.panelIds} excludeId={iv.id}
            picked={slot} onPick={setSlot} />
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={slot === null} onClick={move}>Move the interview
            </button>
          </div>
        </div>
      )}
      {hr && cand !== undefined && iv.status === "booked" && (
        <div className={s.group}>
          <h3 className={s.h3}>Message for the candidate</h3>
          <div className={s.draft}>{invite}</div>
          <p className={s.quiet}>{notSent()}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => rec.run({ kind: "message", candId: cand.id,
                message: "invite", text: invite }, `${MESSAGE_WORD.invite}` +
                " saved on the candidate, not sent.")}>Save the message
            </button>
          </div>
        </div>
      )}
      {iv.status === "held" && rems.length > 0 && (
        <div className={s.group}>
          <h3 className={s.h3}>Feedback still due</h3>
          <ul className={s.chain}>
            {rems.map((r) => (
              <li key={r.id}>
                <a href={itemHref("rec-reminder", r.id)}>{nameOf(data,
                  r.interviewerId)}</a>
                <span className={r.overdue ? s.late : s.quiet}>due {
                  formatDate(r.dueIso, lang)}, {r.sent} reminder{r.sent ===
                  1 ? "" : "s"} sent</span>
                {hr && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => rec.run({ kind: "remind",
                      interviewId: iv.id, toId: r.interviewerId,
                      auto: false }, `Reminder sent to ${nameOf(data,
                      r.interviewerId)} in the app.`)}>Send a reminder
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className={s.quiet}>Rule: a reminder goes automatically on the
            due date, then by hand. In the app only; nothing is emailed.</p>
        </div>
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
  if (!p.canSee) {
    return <p className={s.note}>The other scorecards show after you file
      yours, so nobody is steered by them.</p>;
  }
  if (p.iv.cards.length === 0) {
    return <p className={s.quiet}>No scorecard is in yet.</p>;
  }
  return (
    <div className={s.group}>
      <h3 className={s.h3}>Scorecards</h3>
      <Scroll label="Scorecards table">
        <table className={s.table}>
          <caption className="visually-hidden">Ratings by interviewer
          </caption>
          <thead><tr><th scope="col">Competency</th>
            <th scope="col" className={s.num}>Weight</th>
            {p.iv.cards.map((c) => (
              <th key={c.id} scope="col" className={s.num}>{nameOf(data,
                c.interviewerId).split(" ")[0]}</th>))}</tr></thead>
          <tbody>
            {p.comps.map((k) => (
              <tr key={k.id}><th scope="row">{k.label}</th>
                <td className={s.num}>{k.weight}%</td>
                {p.iv.cards.map((c) => (<td key={c.id} className={s.num}>
                  {c.ratings[k.id] ?? "none"}</td>))}</tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <p>Weighted score: <strong>{p.basis.score === null ? "none yet"
        : `${p.basis.score.toFixed(1)} of 5`}</strong></p>
      <p className={s.quiet}>{p.basis.text}</p>
      <ul className={s.chain}>
        {p.iv.cards.map((c) => (
          <li key={c.id}><strong>{nameOf(data, c.interviewerId)}</strong>
            <span>Recommends: {{ yes: "go ahead", maybe: "undecided",
              no: "not this time" }[c.recommendation]}</span>
            <span className={s.quiet}>{c.comment}</span></li>
        ))}
      </ul>
    </div>
  );
}

/** One interviewer's scorecard: every competency rated, a person's call. */
function Scorecard(p: { iv: IntView; comps: { id: string; label: string;
  weight: number }[] }) {
  const rec = useRec();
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
      comment: text.trim() }, "Scorecard filed.");
  };
  return (
    <form className={s.group} onSubmit={(e) => { e.preventDefault();
      submit(); }} aria-labelledby="sc-h">
      <h3 id="sc-h" className={s.h3}>{mine === undefined
        ? "Your scorecard" : "Your scorecard (filed; you can change it)"}
      </h3>
      <p className={s.quiet}>Rate what you saw against the role. 1 is no
        evidence, 3 meets the level the role needs, 5 is clearly
        outstanding with examples. You do not see nationality, pay or
        contact details, on purpose.</p>
      {p.comps.map((k) => (
        <fieldset key={k.id} className={s.field}>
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
      <label className={s.field}>Your recommendation
        <select value={pick} onChange={(e) => setPick(e.target.value as
          Pick)}>
          <option value="">Choose</option>
          <option value="yes">Go ahead</option>
          <option value="maybe">Undecided</option>
          <option value="no">Not this time</option>
        </select></label>
      <label className={s.field}>What you saw, in your words
        <textarea value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={!full}>{mine === undefined ? "File the scorecard"
            : "Save the change"}</button>
        {!full && <span className={s.quiet}>Rate every line and choose a
          recommendation.</span>}
      </div>
    </form>
  );
}
