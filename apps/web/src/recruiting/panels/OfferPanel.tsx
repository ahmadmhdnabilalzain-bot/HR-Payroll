import { Fragment, useState } from "react";
import { formatAed } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { itemHref } from "../../item/href";
import { DownloadDoc } from "../../ui/DownloadDoc";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { candViews, nameOf } from "../log";
import { offerCouple, offerOf, mayMark, OFFER_WORD, letterLines,
  type OfferView } from "../offers";
import { offerPdf } from "../offerPdf";
import { useRec } from "../useRec";
import s from "../recruiting.module.css";

const NO_REASON = ["Accepted another offer", "The pay was not enough",
  "Changed their mind", "No reason given"];

/**
 * An offer: the letter, the pay checked against the grade, the signing
 * chain (HR manager; the General manager above the set monthly gross),
 * the candidate's answer, and the handoff to onboarding. Only HR and
 * the General manager open it; amounts go through Money (Hide amounts).
 */
export function OfferPanel(p: { id: string }) {
  const rec = useRec();
  const { data, state, role } = rec;
  const { lang } = useLocale();
  const mask = useMaskText();
  const o = offerOf(data, state, p.id);
  const [why, setWhy] = useState("");
  const [note, setNote] = useState("");
  if (o === null) return null;
  const hr = role === "hr";
  const mine = mayMark(data, role, o.next);
  const last = o.next !== null && o.signed + 1 >= o.chain.steps.length;
  const from = o.state === "signing" && o.signed > 0 ? "waiting" : "draft";
  const sign = (verdict: "signed" | "returned" | "declined"): void => {
    if (o.next === null) return;
    const to = verdict !== "signed" ? "draft" : last ? "sent" : "waiting";
    rec.run({ kind: "offer-sign", offerId: o.id, order: o.next.order,
      verdict, name: nameOf(data, rec.me), comment: note.trim(),
      couple: o.seeded ? offerCouple(state, o.id, to, from, rec.me,
        rec.role, rec.on) : null }, verdict === "signed"
      ? "Signed off." : verdict === "returned" ? "Returned with your note."
        : "Declined.");
    setNote("");
  };
  const give = (): void => {
    rec.run({ kind: "offer-send", offerId: o.id,
      couple: o.seeded ? offerCouple(state, o.id, "sent", "waiting",
        rec.me, rec.role, rec.on) : null }, "Recorded as given. The app " +
      "sent nothing: give the letter to the candidate yourself.");
  };
  const answer = (a: "accepted" | "declined"): void => {
    const cand = candViews(data, state).find((c) =>
      c.id === o.candidateId);
    const items: Parameters<typeof rec.many>[0] = [{ op: {
      kind: "offer-answer", offerId: o.id, answer: a, reason: why,
      couple: o.seeded ? offerCouple(state, o.id, a, "sent", rec.me,
        rec.role, rec.on) : null } }];
    if (a === "declined" && cand !== undefined) {
      const key = `stage:${cand.id}`;
      items.push({ op: { kind: "stage", candId: cand.id,
        from: cand.stageNow, to: "withdrawn", reason: "Declined the offer",
        couple: { key, set: { value: "withdrawn", from: cand.stageNow,
          by: rec.me, role: rec.role, on: rec.on },
        before: state.moveSteps[key] ?? null } } });
    }
    rec.many(items, a === "accepted" ? "Recorded as accepted."
      : "Recorded as declined. The seat stays open.");
  };
  const hand = (): void => {
    const cand = candViews(data, state).find((c) =>
      c.id === o.candidateId);
    const items: Parameters<typeof rec.many>[0] = [{ op: {
      kind: "handoff", offerId: o.id } }];
    if (cand !== undefined && cand.stageNow !== "hired") {
      const key = `stage:${cand.id}`;
      items.push({ op: { kind: "stage", candId: cand.id,
        from: cand.stageNow, to: "hired", reason: "Offer accepted",
        couple: { key, set: { value: "hired", from: cand.stageNow,
          by: rec.me, role: rec.role, on: rec.on },
        before: state.moveSteps[key] ?? null } } });
    }
    rec.many(items, "Joiner checklist and employee record draft made.");
  };
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>Offer</dt><dd>{o.number}, {OFFER_WORD[o.state]}</dd>
        <dt>Role</dt><dd>{o.title}, {o.departmentText}, grade {o.grade}
        </dd>
        <dt>Starts</dt><dd>{formatDate(o.startIso, lang)}</dd>
        {o.parts.map((x) => (<Fragment key={x.label}><dt>{x.label}</dt>
          <dd><Money value={x.monthly} size="sm" /> a month</dd>
        </Fragment>))}
        <dt>Total</dt><dd><Money value={o.gross} size="sm" /> a month</dd>
        <dt>Probation</dt><dd>Up to {o.probationMonths} months
          {o.probation.endIso === null ? "" : `, ending ${formatDate(
            o.probation.endIso, lang)}`}
          {o.probation.noticeDeadlineIso === null ? "" : `. The employer's ` +
            "last day to give notice in probation is " + formatDate(
            o.probation.noticeDeadlineIso, lang)}.
          <span className={s.quiet}> (worked out by the payroll engine
            from Article 9 of Federal Decree-Law 33 of 2021)</span></dd>
        <dt>Notice</dt><dd>{o.noticeDays} days{data.recruiting.noticeCheck(
          o.noticeDays, o.startIso) === null ? "" : ". The engine says: " +
          data.recruiting.noticeCheck(o.noticeDays, o.startIso)}</dd>
        <dt>Band check</dt><dd className={o.band.ok ? undefined : s.late}>
          {mask(o.band.text)}</dd>
      </dl>
      <div className={s.group}>
        <h3 className={s.h3}>Who signs</h3>
        <p className={s.quiet}>{data.signing.chainText(o.chain)}. The
          General manager signs only above {mask(formatAed(
            data.recruiting.defaults.gmAboveGross))} a month.</p>
        <ol className={s.chain}>
          {o.chain.steps.map((c, i) => (
            <li key={c.order}><strong>{c.name}</strong>
              <span>{c.roleText}</span>
              <span className={s.quiet}>{i < o.signed ? "Signed off"
                : o.state === "stopped" ? "Stopped" : i === o.signed &&
                  o.state === "signing" ? "Waiting" : "Next"}</span></li>
          ))}
        </ol>
        {o.marks.filter((m) => m.verdict !== "signed").map((m) => (
          <p key={`${m.order}-${m.on}-${m.verdict}`} className={s.warn}>
            {m.name} {m.verdict} step {m.order}{m.comment === "" ? ""
              : `: ${m.comment}`}</p>))}
        {o.state === "signing" && o.next !== null && (mine ? (
          <div className={s.group}>
            <label className={s.field}>Note (needed to return or decline)
              <input value={note} onChange={(e) =>
                setNote(e.target.value)} /></label>
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!o.band.ok} onClick={() => sign("signed")}>
                Sign off</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={note.trim() === ""}
                onClick={() => sign("returned")}>Return with the note
              </button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={note.trim() === ""}
                onClick={() => sign("declined")}>Decline</button>
            </div>
            {!o.band.ok && <p className={s.warn}>The pay is outside the
              grade band, so it cannot be signed off.</p>}
          </div>
        ) : <p className={s.quiet}>Waiting for {o.next.name}.</p>)}
        {o.state === "ready" && hr && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={give}>Record that the letter was given</button>
            <span className={s.quiet}>The app sends nothing outside
              itself.</span>
          </div>
        )}
        {o.state === "sent" && hr && (
          <div className={s.group}>
            <label className={s.field}>If declined, their reason
              <select value={why} onChange={(e) => setWhy(e.target.value)}>
                <option value="">Choose</option>
                {NO_REASON.map((r) => <option key={r}>{r}</option>)}
              </select></label>
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => answer("accepted")}>Record accepted
              </button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={why === ""} onClick={() => answer("declined")}>
                Record declined</button>
            </div>
          </div>
        )}
      </div>
      <Handoff o={o} hand={hand} hr={hr} />
      <div className={s.group}>
        <h3 className={s.h3}>The letter</h3>
        <div className={s.draft}>{mask(letterLines(data, o).join("\n"))}
        </div>
        <div className={s.row}>
          <DownloadDoc doc={() => offerPdf(data, o)} filename={
            `offer-${o.number}`} />
          <a className={`${b.btn} ${b.quiet}`} href={itemHref(
            "rec-candidate", o.candidateId)}>Open the candidate</a>
        </div>
      </div>
    </div>
  );
}

function Handoff(p: { o: OfferView; hand(): void; hr: boolean }) {
  const rec = useRec();
  const { lang } = useLocale();
  const { data } = rec;
  const { o } = p;
  if (o.state !== "accepted") return null;
  if (o.handoff === null) {
    return (
      <div className={s.group}>
        <h3 className={s.h3}>Onboarding</h3>
        <p>{o.candidateName} accepted. One tap makes the joiner checklist
          and the employee record draft, with the probation dates from
          the engine.</p>
        {o.handoff === null && p.hr ? (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={p.hand}>Start onboarding</button>
          </div>
        ) : <p className={s.quiet}>HR starts it.</p>}
      </div>
    );
  }
  const h = o.handoff;
  return (
    <div className={s.group}>
      <h3 className={s.h3}>Onboarding</h3>
      <p className={s.note}>Employee record draft. Nobody is on the staff
        list until HR creates the employee record from this draft.</p>
      <dl className={s.facts}>
        <dt>Name</dt><dd>{h.draft.name}</dd>
        <dt>Role</dt><dd>{h.draft.title}, {h.draft.departmentText},
          grade {h.draft.grade}</dd>
        <dt>Line manager</dt><dd>{nameOf(data, h.draft.managerId)}</dd>
        <dt>Starts</dt><dd>{formatDate(h.draft.startIso, lang)}</dd>
        <dt>Pay</dt><dd><Money value={h.draft.gross} size="sm" /> a month
        </dd>
        <dt>Probation ends</dt><dd>{h.draft.probationEndIso === null
          ? "No probation" : formatDate(h.draft.probationEndIso, lang)}
        </dd>
        <dt>Last notice day</dt><dd>{h.draft.noticeDeadlineIso === null
          ? "None" : formatDate(h.draft.noticeDeadlineIso, lang)}</dd>
      </dl>
      {h.existing !== null && (
        <p><a href={hrefOf("people", "moves", "joiners", h.existing)}>
          Open the joiner checklist that already exists</a></p>
      )}
      <ul className={s.chain}>
        {h.items.map((i) => (
          <li key={i.key}>
            <label><input type="checkbox" checked={i.done}
              disabled={!p.hr} onChange={(e) => rec.run({
                kind: "handoff-check", offerId: o.id, item: i.key,
                done: e.target.checked }, e.target.checked ? "Ticked."
                : "Unticked.")} /> {i.label}</label>
            <span className={s.quiet}>{i.ownerText}, due {formatDate(
              i.dueIso, lang)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
