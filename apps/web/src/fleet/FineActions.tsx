import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { Sheet, StatusPill } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useFleetActions, useWorld } from "./actions";
import { FINE_TEXT, fineById, type FineView } from "./model";
import { COUNSEL_FLAG, dayWord, momentWord, TONE } from "./words";
import s from "../asks/asks.module.css";

const who = (id: string | null, name: (i: string) => string): string =>
  id === null ? "nobody" : name(id);

/** How the driver was found, in a sentence the driver can check. */
export function foundWords(f: FineView, plate: string,
  name: (id: string) => string): string {
  if (f.how === "picked") return "Picked by HR: no one held the car at " +
    "that time.";
  if (f.how === "none" || f.assignment === null) {
    return "No driver on record: the car was not given to anyone at " +
      `${momentWord(f.fine.at)} (between holders, in the workshop or not ` +
      "assigned yet).";
  }
  const a = f.assignment;
  return `Found by the system: ${name(a.employeeId)} held ${plate} from ${
    momentWord(a.from)} ${a.to === null ? "until now"
      : `to ${momentWord(a.to)}`}, which covers ${momentWord(f.fine.at)}.`;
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
        <div className={s.factRow}><dt>Amount</dt>
          <dd><Money value={f.fine.amount} size="sm" /></dd></div>
        <div className={s.factRow}><dt>Black points</dt>
          <dd>{f.fine.points} (as printed on the notice)</dd></div>
        <div className={s.factRow}><dt>Due</dt>
          <dd>{dayWord(f.fine.dueOn)}</dd></div>
        <div className={s.factRow}><dt>Early-payment window</dt>
          <dd>{f.fine.discountEndsOn === null ? "None on the notice"
            : `Ends ${dayWord(f.fine.discountEndsOn)} (as printed)`}</dd>
        </div>
        <div className={s.factRow}><dt>Driver</dt>
          <dd>{who(f.driverId, name)}</dd></div>
        <div className={s.factRow}><dt>How it was found</dt>
          <dd>{foundWords(f, plate, name)}</dd></div>
        <div className={s.factRow}><dt>Driver told</dt>
          <dd>{f.notifiedOn === null ? "Not yet: no driver"
            : `In the app on ${dayWord(f.notifiedOn)}${f.acknowledgedOn ===
              null ? "" : `; seen on ${dayWord(f.acknowledgedOn)}`}`}</dd>
        </div>
        <div className={s.factRow}><dt>Status</dt>
          <dd><StatusPill tone={TONE[f.status]}>{FINE_TEXT[f.status]}
          </StatusPill></dd></div>
      </dl>
      {f.payable !== null && f.payable.state !== "declined" && (
        <p>{f.payable.state === "waiting"
          ? `Payment by the company: waiting for the General manager's ` +
            `sign-off. Asked by ${name(f.payable.maker)}.`
          : `Payment by the company signed off by ${name(
            f.payable.signer ?? "")} on ${dayWord(f.payable.signedOn ??
            "")}. Finance pays it; nothing is paid by this page.`}</p>)}
      {f.payable?.state === "declined" && (
        <p className={s.muted}>The payment was declined by {name(
          f.payable.signer ?? "")}.</p>)}
      {f.recovery !== null && f.recovery.state !== "declined" && (
        <>
          <p>{f.recovery.state === "waiting"
            ? "Recovery from the employee: a proposal, waiting for the " +
              `General manager's sign-off. Proposed by ${name(
                f.recovery.maker)}.`
            : f.recovery.state === "signed"
              ? `Recovery proposal signed off by ${name(f.recovery.signer ??
                "")}. HR books it in the deductions flow if counsel ` +
                "allows it; this page deducts nothing."
              : "Recorded as recovered. No pay data was changed here."}</p>
          <p className={s.warn}>{COUNSEL_FLAG}</p>
        </>)}
      {f.recovery?.state === "declined" && (
        <p className={s.muted}>The recovery proposal was declined.</p>)}
      {f.dispute !== null && (
        <p>Disputed by {name(f.dispute.by)} on {dayWord(f.dispute.on)}:{" "}
          {f.dispute.note}. HR has a task.{" "}
          <a href={hrefOf("me", "tasks")}>Open tasks</a></p>)}
      <div className={s.actions}>
        {mine && open && f.acknowledgedOn === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ kind: "ack", fineId: f.id },
              "Noted. HR can see you have seen it.")}>
            I have seen this fine</button>)}
        {role === "hr" && open && f.how === "none" && (
          <>
            <label className={t.field}>Driver
              <select value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Pick a person</option>
                {data.people.people().map((x) => (
                  <option key={x.id} value={x.id}>{x.name.en}</option>))}
              </select></label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={pick === ""} onClick={() => act.log({
                kind: "driver", fineId: f.id, employeeId: pick },
              "Driver set. They are told in the app.")}>
              Use this driver</button>
          </>)}
        {role === "hr" && free && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ kind: "pay", fineId: f.id },
                "Payment asked for. It waits for a sign-off.")}>
              Pay by company</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={f.driverId === null} onClick={() => act.log({
                kind: "recover", fineId: f.id },
              "Recovery proposed. Nothing is deducted.")}>
              Propose recovery from the employee</button>
          </>)}
        {role === "hr" && f.payable?.state === "waiting" &&
          f.payable.maker === me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => back("pay")}>Take the payment back</button>)}
        {role === "hr" && f.recovery?.state === "waiting" &&
          f.recovery.maker === me && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => back("recover")}>Take the proposal back</button>)}
        {role === "hr" && f.recovery?.state === "signed" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "recovered", fineId: f.id },
              "Recorded as recovered.")}>Record as recovered</button>)}
        {role === "gm" && f.waiting !== null && f.driverId !== me && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ kind: "sign", fineId: f.id,
                of: f.waiting === "payable" ? "payable" : "recovery",
                verdict: "sign" }, "Signed off.")}>Sign off</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ kind: "sign", fineId: f.id,
                of: f.waiting === "payable" ? "payable" : "recovery",
                verdict: "decline" }, "Declined.")}>Decline</button>
          </>)}
        {role === "gm" && f.waiting !== null && f.driverId === me && (
          <span className={s.muted}>This fine is yours: someone else
            signs it off.</span>)}
        {(mine || role === "hr") && open && f.dispute === null &&
          f.payable?.state !== "signed" && f.recovery?.state !== "signed" &&
          f.recovery?.state !== "recovered" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setSheet(true)}>Dispute this fine</button>)}
        {role === "hr" && open && (f.payable?.state === "signed" ||
          f.recovery?.state === "recovered" || f.dispute !== null) && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ kind: "close", fineId: f.id },
              "Fine closed.")}>Close the fine</button>)}
      </div>
      <Sheet open={sheet} onClose={() => setSheet(false)}
        title="Dispute this fine">
        <div className={s.form}>
          <label className={t.field}>Why it is wrong
            <textarea rows={3} value={text} onChange={(e) =>
              setText(e.target.value)} /></label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={text.trim() === ""} onClick={() => {
                act.dispute(f, text.trim());
                setSheet(false);
                setText("");
              }}>Send the dispute</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setSheet(false)}>Cancel</button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
