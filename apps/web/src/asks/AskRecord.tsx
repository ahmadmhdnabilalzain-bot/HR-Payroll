import { adHocSubject } from "../docs/href";
import { useGoesIntoText } from "../hrflags/GoesInto";
import { OpenDocument } from "../docs/OpenDocument";
import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { AskVerdict } from "../demo/asks-state";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { NotFound } from "../people/papers/Outside";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { RecordTabs, Sheet } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { DownloadPdf, PrintPdf, type PdfDoc } from "../pdf";
import { askRecordPdf } from "../pdf/ask";
import { letterDocPdf } from "../pdf/letter";
import { codeRows } from "../people/verify/model";
import { Money } from "../ui/Money";
import { ClaimAccount } from "../ledger/ClaimAccount";
import { askById, HAS_CODE, isLetter, mayView, STATE_TONE }
  from "./model";
import {
  askLetterState,
  LETTER_WORD,
} from "../people/papers/letter-status";
import { ChainSteps, LetterView, longDate } from "./parts";
import { RouteSteps } from "../workflow/RouteSteps";
import s from "./asks.module.css";

const VERB: Record<AskVerdict, string> = { signed: "Signed off",
  returned: "Returned with a comment", declined: "Declined",
  resent: "Sent again", withdrawn: "Withdrawn", issued: "Issued" };

/**
 * One request: where it stands (step N of M, waiting for whom), the
 * chain as a stepper, the letter as generated, and the history. The
 * signer whose step is waiting signs off, returns it with a comment or
 * declines; the requester withdraws, sends again after a return, and
 * downloads or prints once it is ready. `back` is the list it opened
 * from (Letters for HR and the GM, Request something for staff).
 */
export function AskRecord(p: { id: string; back?: { label: string;
  href: string } }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t: tr } = useLocale();
  const goes = useGoesIntoText();
  const [sheet, setSheet] = useState<"returned" | null>(null);
  const [comment, setComment] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [tab, setTab] = useState<string>("");
  const a = askById(state, p.id);
  const claim = a?.claim;
  const back = p.back ?? (claim !== undefined && a?.employeeId ===
    personFor(data, state.role)
    ? { label: tr("swMisc.asksMyExpenses"), href: hrefOf("me", "expenses") }
    : { label: tr("swMisc.asksRequestSomething"),
      href: hrefOf("me", "ask") });
  if (a === null || !mayView(data, state, a)) {
    return <NotFound what="request" back={back.label} href={back.href} />;
  }
  const me = personFor(data, state.role);
  const person = data.people.person(me);
  const pr = a.progress;
  // The step this viewer signs: the current one, or on a custom route
  // any step of the waiting group (or one escalated to them).
  const mine = pr.waitingOn.find((c) => c.personId === me);
  const myTurn = pr.state === "waiting" && mine !== undefined;
  const isMine = a.employeeId === me;
  const on = data.signing.asOf;
  const mark = (verdict: AskVerdict, order: number, note: string | null)
    : void => dispatch({ type: "ask-mark", mark: { askId: a.id, order,
    verdict, by: me, name: person?.name.en ?? me,
    title: person?.role.en ?? "", role: state.role, on,
    comment: note } });
  const undo = (msg: string): void => toast.show(msg, () =>
    dispatch({ type: "ask-unmark", askId: a.id }));
  const signOff = (): void => {
    const order = mine!.order;
    mark("signed", order, null);
    setFresh(`${a.id}:${order}`);
    const next = a.wf === undefined
      ? a.chain.find((c) => c.order === order + 1)
      : a.chain.find((c) => c.order !== order &&
        !pr.signed.some((m) => m.order === c.order));
    undo(next === undefined ? (claim === undefined
      ? "Signed off. The letter is ready."
      : `Signed off. ${goes}`)
      : `Signed off. Sent to ${next.name}.`);
  };
  const stop = (): void => {
    if (sheet === null) return;
    mark(sheet, mine!.order, comment.trim() === "" ? null
      : comment.trim());
    setSheet(null);
    setComment("");
    undo("Returned with your comment.");
  };
  const printed = (): void =>
    dispatch({ type: "ask-print", askId: a.id, by: me, on });
  // A letter is issued once HR issues it after every signature. Until
  // then a download is a draft, and only HR and the GM see it.
  const issued = pr.issuedOn !== null;
  const issue = (): void => {
    mark("issued", 0, null);
    undo(tr("swMisc.asksIssuedMsg"));
  };
  const remind = (): void => {
    dispatch({ type: "paper-remind", id: a.id, by: me, role: state.role,
      on });
    toast.show(tr("swMisc.asksRemindedMsg"));
  };
  const hrOrGm = state.role === "hr" || state.role === "gm";
  const code = pr.state === "ready"
    ? codeRows(data, state).find((c) => c.id === a.id)?.code ?? null
    : null;
  const letter = isLetter(a.type);
  const letterDoc = (): PdfDoc => letterDocPdf(data, state.role, {
    name: a.name, body: a.body, letterhead: a.letterhead,
    showsPay: a.showsPay, employeeId: a.employeeId, choices: a.choices,
    addressee: a.addressee, reference: a.reference,
    on: pr.readyOn ?? a.sentOn, chain: a.chain, signed: pr.signed,
    draft: !issued }, { code });
  const turn = myTurn ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={signOff}>{tr("swMisc.asksSignOff")}</button>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setSheet("returned")}>
        {tr("swMisc.asksReturnWithComment")}</button>
      <DeclineControl label={tr("swMisc.asksDecline")}
        title={tr("swMisc.asksDecline")}
        submitLabel={tr("swMisc.asksDecline")}
        className={`${b.btn} ${b.quiet}`}
        onDecline={(why) => {
          mark("declined", mine!.order, why);
          undo("Declined.");
        }} />
    </>
  ) : pr.state === "ready" && letter && (issued ? (isMine || hrOrGm)
    : hrOrGm) ? (
    <>
      {state.role === "hr" && !issued && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={issue}>
          {tr("swMisc.asksIssueTo", { name: data.people.person(a.employeeId)
            ?.name.en ?? "" })}</button>
      )}
      {/* Until HR issues it, the file is a draft for every viewer, the
       * GM included, and the label says so. */}
      <DownloadPdf menu={false} doc={letterDoc} onRun={printed}
        label={tr(issued ? "swMisc.asksDownload"
          : "swMisc.asksDownloadDraft")} />
      <PrintPdf doc={letterDoc} onRun={printed}
        className={`${b.btn} ${b.secondary}`} />
    </>
  ) : letter && pr.state === "waiting" && state.role === "hr" ? (
    <>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={remind}>{tr("swMisc.asksRemind")}</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => { mark("withdrawn", 0, null);
          undo(tr("swMisc.asksWithdrawn")); }}>
        {tr("swMisc.asksWithdraw")}</button>
    </>
  ) : pr.state === "returned" && isMine ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => { mark("resent", 0, null);
        undo(tr("swMisc.asksSentAgainTo",
          { name: a.chain[0]!.name })); }}>
      {tr("swMisc.asksSendAgain")}</button>
  ) : pr.state === "waiting" && isMine ? (
    <button type="button" className={`${b.btn} ${b.quiet}`}
      onClick={() => { mark("withdrawn", 0, null);
        undo(tr("swMisc.asksWithdrawn")); }}>
      {tr("swMisc.asksWithdraw")}</button>
  ) : undefined;
  const actions = (
    <>
      {turn}
      <DownloadPdf menu={false} label={tr("swMisc.asksDownloadRecordPdf")}
        doc={() => askRecordPdf(data, state.role, a)} />
    </>
  );
  const next = pr.state === "waiting"
    ? `${a.stepText}: waiting for ${pr.current!.name}, ` +
      `${pr.current!.roleText}.` +
      (pr.current!.delegateName === null ? ""
        : ` If away, it goes to ${pr.current!.delegateName}.`)
    : pr.state === "ready" ? (letter ? (issued
      ? "Issued: download or print it." +
        (HAS_CODE.includes(a.type) && code !== null ? ` Verification code ${
          code}: a bank can check it with the company.` : "")
      : state.role === "hr" ? tr("swMisc.asksSignedHrNote")
        : tr("swMisc.asksSignedNote"))
      : claim !== undefined ? `Done: every step signed off. ${goes}`
      : "Done: every step signed off. IT sets up the access.")
      : pr.state === "returned"
      ? `Returned: ${pr.last?.comment ?? "see the comment"}.`
      : pr.state === "declined" ? "Declined." : "Withdrawn.";
  const stopped = pr.state === "returned" || pr.state === "declined"
    ? pr.last : null;
  const steps = a.wf !== undefined ? (
    <RouteSteps route={a.wf} signed={pr.signed} waiting={pr.waitingOn}
      stopped={stopped} />
  ) : (
    <ChainSteps chain={a.chain} signed={pr.signed}
      current={pr.current?.order ?? null} stopped={stopped} />
  );
  return (
    <>
      <RecordTabs title={a.name} back={back}
        lede={`${data.people.person(a.employeeId)?.name.en ?? ""}, ` +
          (data.people.person(a.employeeId)?.role.en ?? "")}
        status={letter ? { word: LETTER_WORD[askLetterState({ state:
          pr.state, issuedOn: pr.issuedOn })], tone: STATE_TONE[pr.state] }
          : { word: a.stepText === "" ? a.statusText : a.stepText,
          tone: STATE_TONE[pr.state] }}
        stats={[{ label: tr("swMisc.asksStatSent"), value: longDate(a.sentOn) },
          { label: tr("swMisc.asksStatWaitingFor"),
            value: pr.current?.name ?? tr("swMisc.asksNobody") },
          { label: tr("swMisc.asksStatExpected"),
            value: tr("swMisc.asksAboutDays", { count: a.workingDays }) }]}
        next={next} actions={actions} onTab={setTab}
        tab={tab === "" ? (claim !== undefined ? "claim" : !letter ? "steps"
          : "letter") : tab}
        tabs={[
          ...(claim === undefined ? [] : [{ id: "claim", label:
            tr("swMisc.asksTabClaim"),
            render: () => (
              <>
              <dl className={s.facts}>
                <div className={s.factRow}><dt>{tr("swMisc.asksClaimFor")}</dt>
                  <dd>{claim.kind}</dd></div>
                <div className={s.factRow}>
                  <dt>{tr("swMisc.asksClaimDate")}</dt>
                  <dd>{longDate(claim.date)}</dd></div>
                <div className={s.factRow}>
                  <dt>{tr("swMisc.asksClaimAmount")}</dt><dd>
                  {state.role === "it" ? tr("swMisc.asksNotShownToYou")
                    : <Money value={claim.amount} size="sm" />}</dd></div>
                {claim.note !== "" && (
                  <div className={s.factRow}>
                    <dt>{tr("swMisc.asksClaimNote")}</dt>
                    <dd>{claim.note}</dd></div>)}
                <div className={s.factRow}>
                  <dt>{tr("swMisc.asksClaimReceipt")}</dt>
                  <dd>{tr("swMisc.asksKeptBy",
                    { name: data.people.person(a.employeeId)?.name.en ?? "" })}
                    {" "}<OpenDocument kind="receipt" subject={adHocSubject(
                      a.employeeId, claim.kind)}>{tr("swMisc.asksOpenReceipt")}
                    </OpenDocument></dd></div>
              </dl>
              <ClaimAccount claimId={a.id} label={claim.kind}
                vat={claim.vat ?? null} signedOff={pr.state === "ready"} />
              </>) }]),
          ...(letter ? [{ id: "letter", label: tr("swMisc.asksLetter"), render:
            () => (
            <LetterView fresh={fresh} doc={{ name: a.name, body: a.body,
              letterhead: a.letterhead, showsPay: a.showsPay,
              employeeId: a.employeeId, choices: a.choices,
              addressee: a.addressee, reference: code === null
                ? a.reference : `${a.reference} · Code ${code}`,
              on: pr.readyOn ?? a.sentOn, chain: a.chain,
              signed: pr.signed, draft: !issued }} />) }] : []),
          { id: "steps", label: tr("swMisc.asksWhoSigns"), render: () => steps
            },
          { id: "history", label: tr("swMisc.asksHistory"), render: () => (
            <>
              <DeclineReason reason={pr.state === "declined"
                ? pr.last?.comment ?? null : null} />
              <ul className={s.mine}>
                <li className={s.mineRow}><span>{tr("swMisc.asksSentBy", { name:
                  data.people.person(a.by)?.name.en ?? a.by })}</span>
                <span className={s.muted}>{longDate(a.sentOn)}</span></li>
                {pr.marks.map((m) => (
                  <li key={m.seq} className={s.mineRow}>
                    <span>{VERB[m.verdict]} by {m.name}
                      {m.order > 0 ? `, step ${m.order}` : ""}
                      {m.comment === null ? "" : `: ${m.comment}`}</span>
                    <span className={s.muted}>{longDate(m.on)}</span>
                  </li>))}
              </ul>
            </>) },
        ]} />
      <Sheet open={sheet !== null} onClose={() => setSheet(null)}
        title={tr("swMisc.asksReturnWithAComment")}>
        <div className={s.form}>
          <p className={s.muted}>{tr("swMisc.asksReturnNote", { name:
            data.people.person(a.employeeId)?.name.en ?? "" })}</p>
          <label className={t.field}>{tr("swMisc.asksComment")}
            <textarea value={comment} rows={3}
              onChange={(e) => setComment(e.target.value)} />
          </label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={comment.trim() === ""} onClick={stop}>
              {tr("swMisc.asksReturn")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setSheet(null)}>
              {tr("swMisc.asksCancel")}</button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
