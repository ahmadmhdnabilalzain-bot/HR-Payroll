import { Fragment, useState } from "react";
import { formatAed } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { itemHref } from "../../item/href";
import type { MessageKey } from "../../i18n/t";
import { DownloadDoc } from "../../ui/DownloadDoc";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { Paper, PaperLine } from "../../ui/templates";
import { candViews, nameOf } from "../log";
import { offerCouple, offerOf, mayMark, OFFER_KEY, letterLines,
  type OfferView } from "../offers";
import { offerPdf } from "../offerPdf";
import { useRec } from "../useRec";
import s from "../recruiting.module.css";

/** The stored reason, and its catalogue key for the list. */
const NO_REASON: readonly (readonly [string, MessageKey])[] = [
  ["Accepted another offer", "swRecruiting.opReasonOther"],
  ["The pay was not enough", "swRecruiting.opReasonPay"],
  ["Changed their mind", "swRecruiting.opReasonMind"],
  ["No reason given", "swRecruiting.opReasonNone"]];

/**
 * An offer: the letter, the pay checked against the grade, the signing
 * chain (HR manager; the General manager above the set monthly gross),
 * the candidate's answer, and the handoff to onboarding. Only HR and
 * the General manager open it; amounts go through Money (Hide amounts).
 */
export function OfferPanel(p: { id: string }) {
  const rec = useRec();
  const { data, state, role } = rec;
  const { lang, t } = useLocale();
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
      ? t("swRecruiting.opSignedOff") : verdict === "returned"
        ? t("swRecruiting.opReturned") : t("swRecruiting.opDeclined"));
    setNote("");
  };
  const give = (): void => {
    rec.run({ kind: "offer-send", offerId: o.id,
      couple: o.seeded ? offerCouple(state, o.id, "sent", "waiting",
        rec.me, rec.role, rec.on) : null }, t("swRecruiting.opGiven"));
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
    rec.many(items, a === "accepted" ? t("swRecruiting.opAccepted")
      : t("swRecruiting.opDeclinedSeat"));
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
    rec.many(items, t("swRecruiting.opHanded"));
  };
  return (
    <div className={s.panel}>
      <dl className={s.facts}>
        <dt>{t("swRecruiting.opOffer")}</dt><dd>{t(
          "swRecruiting.opNumberWord", { number: o.number,
            word: t(OFFER_KEY[o.state]) })}</dd>
        <dt>{t("swRecruiting.opRole")}</dt><dd>{t(
          "swRecruiting.opRoleLine", { title: o.title,
            department: o.departmentText, grade: o.grade })}</dd>
        <dt>{t("swRecruiting.opStarts")}</dt><dd>{formatDate(o.startIso,
          lang)}</dd>
        {o.parts.map((x) => (<Fragment key={x.label}><dt>{x.label}</dt>
          <dd><Money value={x.monthly} size="sm" /> {t(
            "swRecruiting.coAMonth")}</dd>
        </Fragment>))}
        <dt>{t("swRecruiting.opTotal")}</dt><dd><Money value={o.gross}
          size="sm" /> {t("swRecruiting.coAMonth")}</dd>
        <dt>{t("swRecruiting.opProbation")}</dt><dd>{t(
          "swRecruiting.opProbUpTo", { n: o.probationMonths })}
          {o.probation.endIso === null ? "" : t(
            "swRecruiting.opProbEnding", { date: formatDate(
              o.probation.endIso, lang) })}
          {o.probation.noticeDeadlineIso === null ? "" : t(
            "swRecruiting.opProbNotice", { date: formatDate(
              o.probation.noticeDeadlineIso, lang) })}.
          <span className={s.quiet}> {t("swRecruiting.opProbEngine")}</span>
        </dd>
        <dt>{t("swRecruiting.opNotice")}</dt><dd>{t(
          "swRecruiting.opNoticeDays", { n: o.noticeDays })}{
          data.recruiting.noticeCheck(o.noticeDays, o.startIso) === null
            ? "" : t("swRecruiting.opEngineSays", { text:
              data.recruiting.noticeCheck(o.noticeDays, o.startIso) ?? "" })}
        </dd>
        <dt>{t("swRecruiting.opBandCheck")}</dt><dd className={o.band.ok
          ? undefined : s.late}>
          {mask(o.band.text)}</dd>
      </dl>
      <div className={s.group}>
        <h3 className={s.h3}>{t("swRecruiting.opWhoSigns")}</h3>
        <p className={s.quiet}>{t("swRecruiting.opGmOnly", {
          chain: data.signing.chainText(o.chain), amount: mask(formatAed(
            data.recruiting.defaults.gmAboveGross)) })}</p>
        <ol className={s.chain}>
          {o.chain.steps.map((c, i) => (
            <li key={c.order}><strong>{c.name}</strong>
              <span>{c.roleText}</span>
              <span className={s.quiet}>{i < o.signed
                ? t("swRecruiting.opStepSigned") : o.state === "stopped"
                  ? t("swRecruiting.opStepStopped") : i === o.signed &&
                    o.state === "signing" ? t("swRecruiting.opStepWaiting")
                    : t("swRecruiting.opStepNext")}</span></li>
          ))}
        </ol>
        {o.marks.filter((m) => m.verdict !== "signed").map((m) => (
          <p key={`${m.order}-${m.on}-${m.verdict}`} className={s.warn}>
            {t("swRecruiting.opMark", { name: m.name, verdict:
              m.verdict === "returned" ? t("swRecruiting.opVerdictReturned")
                : t("swRecruiting.opVerdictDeclined"), order: m.order })}{
              m.comment === "" ? "" : `: ${m.comment}`}</p>))}
        {o.state === "signing" && o.next !== null && (mine ? (
          <div className={s.group}>
            <label className={s.field}>{t("swRecruiting.opNote")}
              <input value={note} onChange={(e) =>
                setNote(e.target.value)} /></label>
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!o.band.ok} onClick={() => sign("signed")}>
                {t("swRecruiting.opSignOff")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={note.trim() === ""}
                onClick={() => sign("returned")}>{t(
                  "swRecruiting.opReturn")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={note.trim() === ""}
                onClick={() => sign("declined")}>{t(
                  "swRecruiting.opDecline")}</button>
            </div>
            {!o.band.ok && <p className={s.warn}>{t(
              "swRecruiting.opOutsideBand")}</p>}
          </div>
        ) : <p className={s.quiet}>{t("swRecruiting.opWaitingFor",
          { name: o.next.name })}</p>)}
        {o.state === "ready" && hr && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={give}>{t("swRecruiting.opRecordGiven")}</button>
            <span className={s.quiet}>{t(
              "swRecruiting.opSendsNothing")}</span>
          </div>
        )}
        {o.state === "sent" && hr && (
          <div className={s.group}>
            <label className={s.field}>{t("swRecruiting.opIfDeclined")}
              <select value={why} onChange={(e) => setWhy(e.target.value)}>
                <option value="">{t("swRecruiting.opChoose")}</option>
                {NO_REASON.map(([r, k]) => <option key={r} value={r}>{t(
                  k)}</option>)}
              </select></label>
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => answer("accepted")}>{t(
                  "swRecruiting.opRecordAccepted")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={why === ""} onClick={() => answer("declined")}>
                {t("swRecruiting.opRecordDeclined")}</button>
            </div>
          </div>
        )}
      </div>
      <Handoff o={o} hand={hand} hr={hr} />
      <div className={s.group}>
        <h3 className={s.h3}>{t("swRecruiting.opLetter")}</h3>
        <OfferLetter o={o} />
        <div className={s.row}>
          <DownloadDoc doc={() => offerPdf(data, o)} filename={
            `offer-${o.number}`} />
          <a className={`${b.btn} ${b.quiet}`} href={itemHref(
            "rec-candidate", o.candidateId)}>{t(
            "swRecruiting.opOpenCandidate")}</a>
        </div>
      </div>
    </div>
  );
}

/**
 * The letter as a paper sheet (ui/templates/Paper): the company's
 * letterhead, the pay as leader lines through <Money> (so Hide
 * amounts hides them), the same words as the downloaded letter.
 */
function OfferLetter(p: { o: OfferView }) {
  const { data } = useRec();
  const { t } = useLocale();
  const lines = letterLines(data, p.o);
  const n = p.o.parts.length;
  const para = (l: string, i: number) => l === "" ? null
    : <p key={`${i}:${l}`}>{l}</p>;
  return (
    <Paper label={t("swRecruiting.opLetter")} company={lines[0] ?? ""}
      title={lines[1] ?? ""} reference={p.o.number}>
      {lines.slice(3, 6).map(para)}
      {p.o.parts.map((x) => (
        <PaperLine key={x.label} label={x.label} value={<><Money
          value={x.monthly} size="md" tween={false} /> {t(
          "swRecruiting.coAMonth")}</>} />))}
      <PaperLine label={t("swRecruiting.opTotal")} total value={<><Money
        value={p.o.gross} size="md" tween={false} /> {t(
        "swRecruiting.coAMonth")}</>} />
      {lines.slice(7 + n).map(para)}
    </Paper>
  );
}

function Handoff(p: { o: OfferView; hand(): void; hr: boolean }) {
  const rec = useRec();
  const { lang, t } = useLocale();
  const { data } = rec;
  const { o } = p;
  if (o.state !== "accepted") return null;
  if (o.handoff === null) {
    return (
      <div className={s.group}>
        <h3 className={s.h3}>{t("swRecruiting.opOnboarding")}</h3>
        <p>{t("swRecruiting.opAcceptedText", { name: o.candidateName })}</p>
        {o.handoff === null && p.hr ? (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={p.hand}>{t(
              "swRecruiting.opStartOnboarding")}</button>
          </div>
        ) : <p className={s.quiet}>{t("swRecruiting.opHrStarts")}</p>}
      </div>
    );
  }
  const h = o.handoff;
  return (
    <div className={s.group}>
      <h3 className={s.h3}>{t("swRecruiting.opOnboarding")}</h3>
      <p className={s.note}>{t("swRecruiting.opDraftNote")}</p>
      <dl className={s.facts}>
        <dt>{t("swRecruiting.opName")}</dt><dd>{h.draft.name}</dd>
        <dt>{t("swRecruiting.opRole")}</dt><dd>{t(
          "swRecruiting.opRoleLine", { title: h.draft.title,
            department: h.draft.departmentText, grade: h.draft.grade })}</dd>
        <dt>{t("swRecruiting.opLineManager")}</dt><dd>{nameOf(data,
          h.draft.managerId)}</dd>
        <dt>{t("swRecruiting.opStarts")}</dt><dd>{formatDate(
          h.draft.startIso, lang)}</dd>
        <dt>{t("swRecruiting.opPay")}</dt><dd><Money value={h.draft.gross}
          size="sm" /> {t("swRecruiting.coAMonth")}</dd>
        <dt>{t("swRecruiting.coProbEnds")}</dt><dd>{h.draft
          .probationEndIso === null ? t("swRecruiting.coNoProb")
          : formatDate(h.draft.probationEndIso, lang)}</dd>
        <dt>{t("swRecruiting.opLastNotice")}</dt><dd>{h.draft
          .noticeDeadlineIso === null ? t("swRecruiting.cpNone")
          : formatDate(h.draft.noticeDeadlineIso, lang)}</dd>
      </dl>
      {h.existing !== null && (
        <p><a href={hrefOf("people", "moves", "joiners", h.existing)}>{t(
          "swRecruiting.opOpenJoiner")}</a></p>
      )}
      <ul className={s.chain}>
        {h.items.map((i) => (
          <li key={i.key}>
            <label><input type="checkbox" checked={i.done}
              disabled={!p.hr} onChange={(e) => rec.run({
                kind: "handoff-check", offerId: o.id, item: i.key,
                done: e.target.checked }, e.target.checked
                ? t("swRecruiting.opTicked") : t("swRecruiting.opUnticked"))}
              /> {i.label}</label>
            <span className={s.quiet}>{t("swRecruiting.opItemDue", {
              owner: i.ownerText, date: formatDate(i.dueIso, lang) })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
