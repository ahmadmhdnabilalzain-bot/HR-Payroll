import { useId, useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { actorOf } from "../setup/rules/actor";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import {
  type ActionId,
  attemptsLeft,
  clockText,
  DEMO_TEST_CODE,
  judge,
  lockedUntil,
  wellFormed,
} from "./rules";
import { useWords } from "./words";
import s from "./second-step.module.css";

/** The person whose code it is: the signed-in seat's persona. */
export function usePersonId(): string {
  const { data, state } = useDemo();
  return state.meId ?? personFor(data, state.role);
}

/**
 * The second step, as a dialog: enter the code again. The demo shows a
 * labelled test code on screen (it is not a real second factor). A
 * wrong code counts; too many lock the step on the demo clock.
 */
export function SecondStepDialog(p: { action: ActionId;
  onPass(): void; onClose(): void }) {
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const person = usePersonId();
  const actor = actorOf(data, state);
  const id = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const cfg = state.secondStepConfig;
  const log = state.secondStepLog;
  const now = state.secondStepClock;
  const until = lockedUntil(log, person, cfg, now);
  const record = (outcome: "passed" | "failed" | "locked"): void =>
    dispatch({ type: "second-step-record", entry: { personId: person,
      who: actor.who, role: actor.role, action: p.action, outcome,
      on: actor.on } });
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    if (!wellFormed(code)) {
      setError(say("dlgBad"));
      return;
    }
    const out = judge(log, cfg, person, now, code);
    for (const o of out) record(o);
    if (out[0] === "passed") {
      p.onPass();
      return;
    }
    const left = Math.max(0, attemptsLeft(log, person, cfg) - 1);
    setCode("");
    setError(out.includes("locked")
      ? say("dlgLocked", { time: clockText(now + cfg.lockMin) })
      : say("dlgWrong", { n: left }));
  };
  return (
    <Sheet open title={say("dlgTitle")} onClose={p.onClose}>
      <form className={s.dlg} onSubmit={submit} noValidate>
        <p>{say("dlgWhy", { action: say(`a.${p.action}`) })}</p>
        <div>
          <p className={s.note}>{say("dlgTestLabel")}</p>
          <span className={s.code} dir="ltr">{DEMO_TEST_CODE}</span>
          <p className={s.note}>{say("dlgTestNote")}</p>
        </div>
        {until !== null ? (
          <p role="alert" className={s.err}>
            {say("dlgLockedNow", { time: clockText(until) })}</p>
        ) : (
          <>
            <div className={s.field}>
              <label htmlFor={id}>{say("dlgCodeLabel")}</label>
              <input id={id} className={s.in} dir="ltr" value={code}
                inputMode="numeric" autoComplete="off" maxLength={7}
                aria-invalid={error !== null}
                aria-describedby={`${id}-e`}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError(null);
                }} />
            </div>
            <p id={`${id}-e`} className={s.err} role="alert">
              {error ?? ""}</p>
          </>
        )}
        <div className={s.row}>
          {until === null && (
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("dlgConfirm")}</button>
          )}
          {until === null && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                setCode(DEMO_TEST_CODE);
                setError(null);
              }}>{say("dlgUse")}</button>
          )}
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onClose}>{say("dlgCancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}
