import { fils } from "@payroll/engine";
import { CostNote } from "../docread/CostNote";
import { DropBar } from "../docread/DropDocument";
import { useState } from "react";
import { mayView } from "../asks/model";
import { ChainSteps, longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { MessageButton } from "../messages/MessageButton";
import { NotFound } from "../people/papers/Outside";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { RecordTabs, Sheet } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useItActions } from "./actions";
import { Fulfil } from "./Fulfil";
import {
  historyOf,
  itRowById,
  ownerOf,
  reminderOn,
  STATUS_STEPS,
  STATUS_TEXT,
  TONE,
  type ItRow,
} from "./model";
import s from "../asks/asks.module.css";

type Sh = "note" | "returned" | null;

/** Where the request is, as steps the requester can follow. */
function Progress(p: { r: ItRow }) {
  const { t: tr } = useLocale();
  const at = STATUS_STEPS.indexOf(p.r.view as never);
  return (
    <ol className={s.steps} aria-label={tr("swFleetIt.irStepsAria")}>
      {STATUS_STEPS.map((x, i) => (
        <li key={x} className={s.step} data-state={p.r.view === "declined"
          ? "todo" : i < at ? "done" : i === at ? (x === "delivered"
            ? "done" : "now") : "todo"}>
          <span className={s.mark} aria-hidden="true">{i + 1}</span>
          <span className={s.stepBody}>
            <span className={s.stepName}>{STATUS_TEXT[x]}</span>
            {x === "ordered" && p.r.expected !== null && (
              <span className={s.muted}>{tr("swFleetIt.irExpected", {
                date: longDate(p.r.expected) })}</span>)}
          </span>
        </li>
      ))}
      {p.r.view === "declined" && (
        <li className={s.step} data-state="stop">
          <span className={s.mark} aria-hidden="true">!</span>
          <span className={s.stepBody}>
            <span className={s.stepName}>{tr("swFleetIt.irDeclined")}</span>
            <span className={s.muted}>{p.r.reason ?? ""}</span>
          </span>
        </li>)}
    </ol>
  );
}

/**
 * One IT request's page (`#/it/requests/<id>` for IT, HR and the GM;
 * `#/me/ask/<id>` for the requester and the signer): what it is, who
 * owns it, since when, the next steps (remind, escalate, message the
 * person, add a note) and the history on the side. The signer signs
 * off, returns or declines; IT fulfils (the Fulfilment tab).
 */
export function ItRecord(p: { id: string; back?: { label: string;
  href: string } }) {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const act = useItActions();
  const [sheet, setSheet] = useState<Sh>(null);
  const [text, setText] = useState("");
  const r = itRowById(data, state, p.id);
  const back = p.back ?? (state.role === "it" || state.role === "hr" ||
    state.role === "gm" ? { label: tr("swFleetIt.irBackIt"),
      href: hrefOf("it") }
    : { label: tr("swFleetIt.irBackAsk"), href: hrefOf("me", "ask") });
  if (r === null || !mayView(data, state, r)) {
    return <NotFound what="request" back={back.label} href={back.href} />;
  }
  const me = act.me;
  const pr = r.progress;
  const myTurn = pr.state === "waiting" && pr.current?.personId === me;
  const signerTurn = myTurn && !r.atIt;
  const owner = ownerOf(data, r);
  const who = data.people.person(r.employeeId);
  const rec = data.signing.record(r.employeeId);
  const office = state.role === "hr" || state.role === "gm";
  const closed = r.view === "delivered" || r.view === "declined" ||
    r.view === "withdrawn";
  const due = reminderOn(r);
  const waitVars = r.view === "waiting-signoff" ? { name:
    pr.current!.name, role: pr.current!.roleText, date: due === null ? ""
    : longDate(due) } : {};
  const next = r.view === "waiting-signoff"
    ? tr(due === null ? "swFleetIt.irWaiting" : "swFleetIt.irWaitingRem",
      waitVars)
    : r.view === "ready-to-order" ? tr(r.atIt ? "swFleetIt.irReadyIt"
      : "swFleetIt.irReadyOther")
      : r.view === "ordered" ? tr("swFleetIt.irOrdered", { when:
        r.expected === null ? tr("swFleetIt.irSoon") : longDate(r.expected) })
        : r.view === "ready-to-collect" ? tr("swFleetIt.irCollect", {
          site: r.choices.site ?? tr("swFleetIt.irTheSite") })
          : r.view === "delivered" ? tr("swFleetIt.irDelivered")
            : r.view === "declined" ? (r.reason === null
              ? tr("swFleetIt.irDeclinedPlain")
              : tr("swFleetIt.irDeclinedNote", { reason: r.reason }))
              : r.view === "returned" ? tr("swFleetIt.irReturned", {
                comment: pr.last?.comment ?? tr("swFleetIt.irSeeComment") })
                : tr("swFleetIt.irWithdrawn");
  const primary = signerTurn ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act.sign(r, "signed", null)}>
        {tr("swFleetIt.irSignOff")}</button>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setSheet("returned")}>
        {tr("swFleetIt.irReturnComment")}</button>
      <DeclineControl label={tr("swFleetIt.irDecline")}
        title={tr("swFleetIt.irDecline")}
        submitLabel={tr("swFleetIt.irDecline")}
        className={`${b.btn} ${b.quiet}`}
        onDecline={(reason) => act.sign(r, "declined", reason)} />
    </>
  ) : pr.state === "returned" && r.employeeId === me ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => act.resend(r)}>
      {tr("swFleetIt.irSendAgain")}</button>
  ) : pr.state === "waiting" && r.employeeId === me && !r.atIt ? (
    <button type="button" className={`${b.btn} ${b.quiet}`}
      onClick={() => act.withdraw(r)}>
      {tr("swFleetIt.irWithdraw")}</button>
  ) : undefined;
  const stop = (): void => {
    if (sheet === "returned") {
      act.sign(r, sheet, text.trim());
    } else if (sheet === "note") act.note(r, text.trim());
    setSheet(null);
    setText("");
  };
  const facts: [string, string][] = [[tr("swFleetIt.irFactRequest"), r.name],
    [tr("swFleetIt.irFactWhat"), r.choices.model ?? r.choices.target ??
      r.choices.topic ?? r.choices.kind ?? ""],
    [tr("swFleetIt.irFactWhy"), r.choices.reason ?? r.choices.fault ??
      r.choices.rights ?? ""],
    [tr("swFleetIt.irFactUrgent"), r.choices.urgency ?? ""],
    [tr("swFleetIt.irFactNeeded"), r.choices.needed === undefined ? ""
      : longDate(r.choices.needed)],
    [tr("swFleetIt.irFactDeliver"), r.choices.site ?? ""],
    [tr("swFleetIt.irFactNote"), r.choices.note ?? ""]];
  return (
    <>
      <DropBar target="it-cost" subject={r.id}
        label={tr("swFleetIt.irAttach")} />
      <CostNote askId={r.id} />
      <RecordTabs title={r.name} back={back}
        lede={`${who?.name.en ?? ""}, ${who?.role.en ?? ""}${
          r.model === undefined ? "" : `. ${r.model.name}`}`}
        status={{ word: r.viewText, tone: TONE[r.view] }}
        stats={[{ label: tr("swFleetIt.irStatSince"),
          value: longDate(r.sentOn) },
          { label: tr("swFleetIt.irStatOwner"), value: owner.name },
          { label: tr("swFleetIt.irStatClass"), value: r.costClass === null
            ? tr("swFleetIt.irNone") : data.it.classText[r.costClass] }]}
        next={next} actions={primary}
        history={historyOf(data, state, r).map((h) => ({
          when: longDate(h.on), what: h.text }))}
        tabs={[
          { id: "request", label: tr("swFleetIt.irTabRequest"),
            render: () => (
            <div className={s.form}>
              <dl className={s.facts}>
                {facts.filter(([, v]) => v !== "").map(([k, v]) => (
                  <div key={k} className={s.factRow}>
                    <dt>{k}</dt><dd>{v}</dd></div>))}
                <div className={s.factRow}><dt>{tr("swFleetIt.irEmployee")}</dt>
                  <dd>{rec.name}, {rec.number}, {rec.jobTitle}</dd></div>
                {office && r.cost > 0n && (
                  <div className={s.factRow}><dt>{tr("swFleetIt.irCost")}</dt>
                    <dd><Money value={fils(r.cost)} size="sm" /></dd>
                  </div>)}
              </dl>
              <h2 className={s.sectionTitle}>{tr("swFleetIt.irStatusH")}</h2>
              <Progress r={r} />
              <h2 className={s.sectionTitle}>{tr("swFleetIt.irNextH")}</h2>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  disabled={closed} onClick={() => act.remind(r)}>
                  {tr("swFleetIt.irRemind", { name: owner.name })}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  disabled={closed} onClick={() => act.escalate(r)}>
                  {tr("swFleetIt.irEscalate")}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setSheet("note")}>
                  {tr("swFleetIt.irAddNote")}</button>
                <MessageButton personId={r.employeeId === me
                  ? owner.id : r.employeeId} />
              </div>
            </div>) },
          ...(state.role === "it" || office ? [{ id: "fulfil",
            label: tr("swFleetIt.irTabFulfil"),
            render: () => <Fulfil r={r} /> }] : []),
          { id: "steps", label: tr("swFleetIt.irTabSigns"), render: () => (
            <ChainSteps chain={r.chain} signed={pr.signed}
              current={pr.current?.order ?? null}
              stopped={pr.state === "returned" || pr.state === "declined"
                ? pr.last : null} />) },
        ]} />
      <Sheet open={sheet !== null} onClose={() => setSheet(null)}
        title={tr(sheet === "note" ? "swFleetIt.irAddNote"
          : "swFleetIt.irReturnTitle")}>
        <div className={s.form}>
          <label className={t.field}>{tr(sheet === "note"
            ? "swFleetIt.irNoteLabel" : "swFleetIt.irCommentLabel")}
            <textarea value={text} rows={3} onChange={(e) =>
              setText(e.target.value)} />
          </label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={text.trim() === ""} onClick={stop}>
              {tr(sheet === "note" ? "swFleetIt.irSaveNote"
                : "swFleetIt.irReturn")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setSheet(null)}>
              {tr("swFleetIt.irCancel")}</button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
