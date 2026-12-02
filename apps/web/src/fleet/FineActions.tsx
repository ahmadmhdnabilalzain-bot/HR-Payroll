import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { Sheet, StatusPill } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useFleetActions, useWorld } from "./actions";
import { FINE_TEXT, fineById, type FineView } from "./model";
import { dayWord, momentWord, TONE } from "./words";
import s from "../asks/asks.module.css";

const who = (id: string | null, name: (i: string) => string,
  tr: T): string => id === null ? tr("swFleetIt.fnNobody") : name(id);

/** How the driver was found, in a sentence the driver can check. */
export function foundWords(f: FineView, plate: string,
  name: (id: string) => string, tr: T): string {
  if (f.how === "picked") return tr("swFleetIt.fnPicked");
  if (f.how === "none" || f.assignment === null) {
    return tr("swFleetIt.fnNoDriver", { when: momentWord(f.fine.at) });
  }
  const a = f.assignment;
  const v = { name: name(a.employeeId), plate, from: momentWord(a.from),
    at: momentWord(f.fine.at), to: a.to === null ? "" : momentWord(a.to) };
  return tr(a.to === null ? "swFleetIt.fnFoundNow" : "swFleetIt.fnFoundTo",
    v);
}

/**
 * One fine: its facts, who the driver is and how that was found, and the
 * next step for the viewer. Pay by company and recovery are PROPOSALS:
 * the General manager signs off, nothing is paid here and nothing is
 * deducted. The rules are in model.ts; a button shown by mistake does
 * nothing.
 */
export function FineActions(p: { id: string }) {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const act = useFleetActions();
  const w = useWorld();
  const f = fineById(w, p.id);
  const [sheet, setSheet] = useState(false);
  const [text, setText] = useState("");
  const [pick, setPick] = useState("");
  if (f === null) return null;
  const name = (id: string): string => data.people.person(id)?.name.en ?? id;
  const plate = data.fleet.plateText(f.vehicle.plate);
  const me = act.me;
  const role = state.role;
  const open = f.closedOn === null;
  const mine = f.driverId === me;
  const payActive = f.payable !== null && f.payable.state !== "declined";
  const recActive = f.recovery !== null && f.recovery.state !== "declined";
  const free = open && !payActive && !recActive && f.dispute === null;
  const logOf = (kind: string): number | null => [...state.fleetLog]
    .reverse().find((e) => e.kind === kind && "fineId" in e &&
      e.fineId === f.id && e.by === me)?.seq ?? null;
  const back = (kind: string): void => {
    const seq = logOf(kind);
    if (seq !== null) act.unlog(seq);
  };
  return (
    <div className={s.form}>
      <dl className={s.facts}>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnAmount")}</dt>
          <dd><Money value={f.fine.amount} size="sm" /></dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnBlackPoints")}</dt>
          <dd>{tr("swFleetIt.fnPointsPrinted", { points: f.fine.points })}
          </dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnDue")}</dt>
          <dd>{dayWord(f.fine.dueOn)}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnEarlyWindow")}</dt>
          <dd>{f.fine.discountEndsOn === null ?
            tr("swFleetIt.fnNoneNotice") : tr("swFleetIt.fnEndsPrinted", {
              date: dayWord(f.fine.discountEndsOn) })}</dd>
        </div>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnDriver")}</dt>
          <dd>{who(f.driverId, name, tr)}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnHowFound")}</dt>
          <dd>{foundWords(f, plate, name, tr)}</dd></div>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnDriverTold")}</dt>
          <dd>{f.notifiedOn === null ? tr("swFleetIt.fnNotYet")
            : f.acknowledgedOn === null ? tr("swFleetIt.fnToldApp", {
              date: dayWord(f.notifiedOn) }) : tr("swFleetIt.fnToldSeen", {
              date: dayWord(f.notifiedOn),
              seen: dayWord(f.acknowledgedOn) })}</dd>
        </div>
        <div className={s.factRow}><dt>{tr("swFleetIt.fnStatus")}</dt>
          <dd><StatusPill tone={TONE[f.status]}>{FINE_TEXT[f.status]}
          </StatusPill></dd></div>
      </dl>
      {f.payable !== null && f.payable.state !== "declined" && (
        <p>{f.payable.state === "waiting"
          ? tr("swFleetIt.fnPayWaiting", { name: name(f.payable.maker) })
          : tr("swFleetIt.fnPaySigned", { name: name(f.payable.signer ??
            ""), date: dayWord(f.payable.signedOn ?? "") })}</p>)}
      {f.payable?.state === "declined" && (
        <p className={s.muted}>{tr("swFleetIt.fnPayDeclined", { name: name(
          f.payable.signer ?? "") })}</p>)}
      {f.payable?.state === "declined" && <DeclineReason
        reason={f.payable.declineReason === "" ? null
          : f.payable.declineReason} className={s.muted ?? ""} />}
      {f.recovery !== null && f.recovery.state !== "declined" && (
        <>
          <p>{f.recovery.state === "waiting"
            ? tr("swFleetIt.fnRecWaiting", { name: name(f.recovery.maker) })
            : f.recovery.state === "signed"
              ? tr("swFleetIt.fnRecSigned", { name: name(f.recovery.signer ??
                "") })
              : tr("swFleetIt.fnRecRecovered")}</p>
          <p className={s.warn}>{tr("swFleetIt.fnCounsel")}</p>
        </>)}
      {f.recovery?.state === "declined" && (
        <p className={s.muted}>{tr("swFleetIt.fnRecDeclined")}</p>)}
      {f.recovery?.state === "declined" && <DeclineReason
        reason={f.recovery.declineReason === "" ? null
          : f.recovery.declineReason} className={s.muted ?? ""} />}
      {f.dispute !== null && (
        <p>{tr("swFleetIt.fnDisputed", { name: name(f.dispute.by),
          date: dayWord(f.dispute.on), note: f.dispute.note })}{" "}
          <a href={hrefOf("me", "tasks")}>{tr("swFleetIt.fnOpenTasks")}</a>
        </p>)}
      <div className={s.actions}>
        {mine && open && f.acknowledgedOn === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ kind: "ack", fineId: f.id },
              tr("swFleetIt.fnSeenToast"))}>
            {tr("swFleetIt.fnSeen")}</button>)}
        {role === "hr" && open && f.how === "none" && (
          <>
            <label className={t.field}>{tr("swFleetIt.fnDriver")}
              <select value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">{tr("swFleetIt.fnPickPerson")}</option>
                {data.people.people().map((x) => (
                  <option key={x.id} value={x.id}>{x.name.en}</option>))}
              </select></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={pick === ""} onClick={() => act.log({
                kind: "driver", fineId: f.id, employeeId: pick },
              tr("swFleetIt.fnDriverSet"))}>
              {tr("swFleetIt.fnUseDriver")}</button>
          </>)}
        {role === "hr" && free && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ kind: "pay", fineId: f.id },
                tr("swFleetIt.fnPayAsked"))}>
              {tr("swFleetIt.fnPayByCompany")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={f.driverId === null} onClick={() => act.log({
                kind: "recover", fineId: f.id },
              tr("swFleetIt.fnRecProposed"))}>
              {tr("swFleetIt.fnProposeRec")}</button>
          </>)}
        {role === "hr" && f.payable?.state === "waiting" &&
          f.payable.maker === me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => back("pay")}>
            {tr("swFleetIt.fnTakePayBack")}</button>)}
        {role === "hr" && f.recovery?.state === "waiting" &&
          f.recovery.maker === me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => back("recover")}>
            {tr("swFleetIt.fnTakePropBack")}</button>)}
        {role === "hr" && f.recovery?.state === "signed" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "recovered", fineId: f.id },
              tr("swFleetIt.fnRecordedToast"))}>
            {tr("swFleetIt.fnRecordRecovered")}</button>)}
        {role === "gm" && f.waiting !== null && f.driverId !== me && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ kind: "sign", fineId: f.id,
                of: f.waiting === "payable" ? "payable" : "recovery",
                verdict: "sign" }, tr("swFleetIt.fnSignedToast"))}>
              {tr("swFleetIt.fnSignOff")}</button>
            <DeclineControl label={tr("swFleetIt.fnDecline")}
              className={`${b.btn} ${b.secondary}`}
              title={tr("swFleetIt.fnDeclineTitle")}
              submitLabel={tr("swFleetIt.fnDeclineSubmit")}
              onDecline={(reason) => act.log({ kind: "sign", fineId: f.id,
                of: f.waiting === "payable" ? "payable" : "recovery",
                verdict: "decline", reason },
              tr("swFleetIt.fnDeclinedToast"))} />
          </>)}
        {role === "gm" && f.waiting !== null && f.driverId === me && (
          <span className={s.muted}>{tr("swFleetIt.fnYours")}</span>)}
        {(mine || role === "hr") && open && f.dispute === null &&
          f.payable?.state !== "signed" && f.recovery?.state !== "signed" &&
          f.recovery?.state !== "recovered" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setSheet(true)}>
            {tr("swFleetIt.fnDispute")}</button>)}
        {role === "hr" && open && (f.payable?.state === "signed" ||
          f.recovery?.state === "recovered" || f.dispute !== null) && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "close", fineId: f.id },
              tr("swFleetIt.fnClosedToast"))}>
            {tr("swFleetIt.fnCloseFine")}</button>)}
      </div>
      <Sheet open={sheet} onClose={() => setSheet(false)}
        title={tr("swFleetIt.fnDispute")}>
        <div className={s.form}>
          <label className={t.field}>{tr("swFleetIt.fnWhyWrong")}
            <textarea rows={3} value={text} onChange={(e) =>
              setText(e.target.value)} /></label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={text.trim() === ""} onClick={() => {
                act.dispute(f, text.trim());
                setSheet(false);
                setText("");
              }}>{tr("swFleetIt.fnSendDispute")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setSheet(false)}>
              {tr("swFleetIt.fnCancel")}</button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
