import { Fragment, useId, useState } from "react";
import { formatAed } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { itemHref } from "../../item/href";
import type { MessageKey, T } from "../../i18n/t";
import { DownloadDoc } from "../../ui/DownloadDoc";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatTile, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { candViews, nameOf } from "../log";
import { offerCouple, offerOf, mayMark, OFFER_KEY, letterLines,
  type OfferView } from "../offers";
import { offerPdf } from "../offerPdf";
import { useRec } from "../useRec";
import k from "./OfferPanel.module.css";

/** The stored reason, and its catalogue key for the list. */
const NO_REASON: readonly (readonly [string, MessageKey])[] = [
  ["Accepted another offer", "swRecruiting.opReasonOther"],
  ["The pay was not enough", "swRecruiting.opReasonPay"],
  ["Changed their mind", "swRecruiting.opReasonMind"],
  ["No reason given", "swRecruiting.opReasonNone"]];

/**
 * One signing step's state: its tone and its word (the word always
 * shows; the tone only helps).
 */
function stepState(o: OfferView, i: number, t: T): {
  tone: KitTone; word: string } {
  if (i < o.signed) {
    return { tone: "positive", word: t("swRecruiting.opStepSigned") };
  }
  if (o.state === "stopped") {
    return { tone: "critical", word: t("swRecruiting.opStepStopped") };
  }
  if (i === o.signed && o.state === "signing") {
    return { tone: "attention", word: t("swRecruiting.opStepWaiting") };
  }
  return { tone: "neutral", word: t("swRecruiting.opStepNext") };
}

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
  const who = useId();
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
    <div className={k.panel}>
      <div className={k.tiles}>
        <StatTile flat label={t("swRecruiting.opTotal")}
          value={<Money value={o.gross} size="lg" />}
          sub={t("swRecruiting.coAMonth")} />
      </div>
      <Card informational pad="md">
        <dl className={k.facts}>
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
          <dt>{t("swRecruiting.opProbation")}</dt><dd>{t(
            "swRecruiting.opProbUpTo", { n: o.probationMonths })}
            {o.probation.endIso === null ? "" : t(
              "swRecruiting.opProbEnding", { date: formatDate(
                o.probation.endIso, lang) })}
            {o.probation.noticeDeadlineIso === null ? "" : t(
              "swRecruiting.opProbNotice", { date: formatDate(
                o.probation.noticeDeadlineIso, lang) })}.
            <span className={k.quiet}> {t("swRecruiting.opProbEngine")}</span>
          </dd>
          <dt>{t("swRecruiting.opNotice")}</dt><dd>{t(
            "swRecruiting.opNoticeDays", { n: o.noticeDays })}{
            data.recruiting.noticeCheck(o.noticeDays, o.startIso) === null
              ? "" : t("swRecruiting.opEngineSays", { text:
                data.recruiting.noticeCheck(o.noticeDays, o.startIso) ?? "" })}
          </dd>
          <dt>{t("swRecruiting.opBandCheck")}</dt><dd className={o.band.ok
            ? undefined : k.late}>
            {mask(o.band.text)}</dd>
        </dl>
      </Card>
      <Card as="section" container pad="md" labelledBy={who}>
        <SectionHeader level={3} id={who}
          title={t("swRecruiting.opWhoSigns")} />
        <div className={k.stack}>
          <p className={k.quiet}>{t("swRecruiting.opGmOnly", {
            chain: data.signing.chainText(o.chain), amount: mask(formatAed(
              data.recruiting.defaults.gmAboveGross)) })}</p>
          <ol className={k.list}>
            {o.chain.steps.map((c, i) => {
              const st = stepState(o, i, t);
              return (
                <li key={c.order}><strong>{c.name}</strong>
                  <span>{c.roleText}</span>
                  <StatusChip tone={st.tone}>{st.word}</StatusChip></li>
              );
            })}
          </ol>
          {o.marks.filter((m) => m.verdict !== "signed").map((m) => (
            <p key={`${m.order}-${m.on}-${m.verdict}`} className={k.warn}>
              {t("swRecruiting.opMark", { name: m.name, verdict:
                m.verdict === "returned"
                  ? t("swRecruiting.opVerdictReturned")
                  : t("swRecruiting.opVerdictDeclined"), order: m.order })}{
                m.comment === "" ? "" : `: ${m.comment}`}</p>))}
          {o.state === "signing" && o.next !== null && (mine ? (
            <div className={k.stack}>
              <label className={k.field}>{t("swRecruiting.opNote")}
                <input value={note} onChange={(e) =>
                  setNote(e.target.value)} /></label>
              <div className={k.row}>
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
              {!o.band.ok && <p className={k.warn}>{t(
                "swRecruiting.opOutsideBand")}</p>}
            </div>
          ) : <p className={k.quiet}>{t("swRecruiting.opWaitingFor",
            { name: o.next.name })}</p>)}
          {o.state === "ready" && hr && (
            <div className={k.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={give}>{t("swRecruiting.opRecordGiven")}</button>
              <span className={k.quiet}>{t(
                "swRecruiting.opSendsNothing")}</span>
            </div>
          )}
          {o.state === "sent" && hr && (
            <div className={k.stack}>
              <label className={k.field}>{t("swRecruiting.opIfDeclined")}
                <select value={why} onChange={(e) => setWhy(e.target.value)}>
                  <option value="">{t("swRecruiting.opChoose")}</option>
                  {NO_REASON.map(([r, key]) => <option key={r} value={r}>{t(
                    key)}</option>)}
                </select></label>
              <div className={k.row}>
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
      </Card>
      <Handoff o={o} hand={hand} hr={hr} />
      <Card as="section" container pad="md" labelledBy={`${who}-letter`}>
        <SectionHeader level={3} id={`${who}-letter`}
          title={t("swRecruiting.opLetter")} />
        <div className={k.stack}>
          <div className={k.draft}>{mask(letterLines(data, o).join("\n"))}
          </div>
          <div className={k.row}>
            <DownloadDoc doc={() => offerPdf(data, o)} filename={
              `offer-${o.number}`} />
            <a className={`${b.btn} ${b.quiet}`} href={itemHref(
              "rec-candidate", o.candidateId)}>{t(
              "swRecruiting.opOpenCandidate")}</a>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Handoff(p: { o: OfferView; hand(): void; hr: boolean }) {
  const rec = useRec();
  const { lang, t } = useLocale();
  const hid = useId();
  const { data } = rec;
  const { o } = p;
  if (o.state !== "accepted") return null;
  if (o.handoff === null) {
    return (
      <Card as="section" container pad="md" labelledBy={hid}>
        <SectionHeader level={3} id={hid}
          title={t("swRecruiting.opOnboarding")} />
        <div className={k.stack}>
          <p>{t("swRecruiting.opAcceptedText", { name: o.candidateName })}</p>
          {o.handoff === null && p.hr ? (
            <div className={k.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={p.hand}>{t(
                "swRecruiting.opStartOnboarding")}</button>
            </div>
          ) : <p className={k.quiet}>{t("swRecruiting.opHrStarts")}</p>}
        </div>
      </Card>
    );
  }
  const h = o.handoff;
  return (
    <Card as="section" container pad="md" labelledBy={hid}>
      <SectionHeader level={3} id={hid}
        title={t("swRecruiting.opOnboarding")} />
      <div className={k.stack}>
        <p className={k.note}>{t("swRecruiting.opDraftNote")}</p>
        <dl className={k.facts}>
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
        <ul className={k.list}>
          {h.items.map((i) => (
            <li key={i.key}>
              <label className={k.check}>
                <input type="checkbox" checked={i.done}
                  disabled={!p.hr} onChange={(e) => rec.run({
                    kind: "handoff-check", offerId: o.id, item: i.key,
                    done: e.target.checked }, e.target.checked
                    ? t("swRecruiting.opTicked")
                    : t("swRecruiting.opUnticked"))}
                /> {i.label}</label>
              <span className={k.quiet}>{t("swRecruiting.opItemDue", {
                owner: i.ownerText, date: formatDate(i.dueIso, lang) })}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
