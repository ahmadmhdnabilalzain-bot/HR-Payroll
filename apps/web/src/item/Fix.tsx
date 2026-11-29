import { useRef, useState } from "react";
import { decideAction, mayDecide, undoAction, verdictOf }
  from "../demo/approvals";
import type { GovStatus } from "../demo/data/expiry-types";
import { useDemo, type Verdict } from "../demo/state";
import { personFor } from "../demo/time-off";
import { IbanForm } from "../home/IbanForm";
import { useIbanFlight } from "../home/useIbanFlight";
import { useSaveIban } from "../home/useSaveIban";
import { FleetFix } from "../fleet/FleetFix";
import { IntelFix } from "../intel/governance/ItemFix";
import { OkrFix } from "../okr/ItemFix";
import { DoneButton } from "../ops/TaskParts";
import { RowAction } from "../people/expiry/Expiring";
import { RecPanel } from "../recruiting/panels/RecPanel";
import { RowDecision } from "../ui/templates/RowDecision";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { ShiftFix } from "../shifts/ShiftFix";
import type { Fix, ItemModel } from "./types";
import { nameOf } from "./util";
import s from "./item.module.css";

/**
 * The fix, in place. Each kind reuses what the rest of the product
 * already does (the bank form, the decision buttons, the renewal, the
 * task's Done), so there is one rule for each and no second copy.
 */
export function FixPanel(p: { m: ItemModel }) {
  const { state } = useDemo();
  const f = p.m.fix;
  if (state.readOnly) return <p className={s.quiet}>Read only: nothing here
    can be changed.</p>;
  switch (f.kind) {
    case "iban": return <IbanFix m={p.m} f={f} />;
    case "tap": return <TapFix f={f} />;
    case "decide": return <DecideFix f={f} />;
    case "renew": return <div className={s.row}><RowAction row={f.row} />
    </div>;
    case "gov": return <GovFix f={f} />;
    case "check": return <CheckFix f={f} />;
    case "task": return <div className={s.row}><DoneButton task={f.task} />
    </div>;
    case "shift": return <ShiftFix item={f.item} id={f.id} />;
    case "fleet": return <FleetFix f={f} />;
    case "rec": return <RecPanel item={f.item} id={f.id} />;
    case "okr": return <OkrFix krId={f.krId} />;
    case "intel": return <IntelFix id={f.ref} />;
    case "steps": return null;
  }
}

function IbanFix(p: { m: ItemModel; f: Extract<Fix, { kind: "iban" }> }) {
  const { data, state } = useDemo();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const save = useSaveIban();
  const flight = useIbanFlight();
  const id = p.f.issue.employeeId ?? "";
  if (p.m.state === "done") return <p>Fixed: the bank account is saved.</p>;
  if (state.role !== "hr") return <p className={s.quiet}>HR enters the bank
    details. Ask HR below.</p>;
  if (!open) {
    return <div className={s.row}><button type="button"
      className={`${b.btn} ${b.primary}`} onClick={() => setOpen(true)}>
      Enter the bank account</button></div>;
  }
  return (
    <div ref={box}>
      <IbanForm employeeId={id} name={nameOf(data, id)}
        onCancel={() => setOpen(false)} onSave={(value) => flight({
          from: box.current?.querySelector("input") ?? null, id, value,
          finish: () => save(id, value) })} />
    </div>
  );
}

function TapFix(p: { f: Extract<Fix, { kind: "tap" }> }) {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const i = p.f.issue;
  const done = state.resolved[i.id] !== undefined;
  if (state.role !== "hr") return <p className={s.quiet}>HR does this
    step.</p>;
  const word = p.f.how === "reviewed" ? "Mark reviewed" : "Start renewal";
  return (
    <div className={s.row}>
      {done ? (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch({ type: "reopen", id: i.id })}>
          Take it back</button>
      ) : (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => {
            dispatch({ type: "resolve", id: i.id, how: p.f.how });
            toast.show(p.f.how === "reviewed" ? "Marked reviewed."
              : "Renewal started.", () => dispatch({ type: "reopen",
              id: i.id }));
          }}>{word}</button>
      )}
    </div>
  );
}

function DecideFix(p: { f: Extract<Fix, { kind: "decide" }> }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const a = p.f.approval;
  const v = verdictOf(state, a);
  const mine = !state.readOnly && mayDecide(data, state.role, a);
  const made = personFor(data, state.role) === a.checkerId;
  const decide = (verdict: Verdict) => (): void => {
    dispatch(decideAction(data, state.role, a, verdict));
    toast.show(verdict === "approve" ? "Signed off." : "Declined.",
      () => dispatch(undoAction(a)));
  };
  return (
    <div className={s.row}>
      <RowDecision open={v === undefined} mine={mine}
        waitingFor={nameOf(data, a.checkerId)}
        yes={{ label: a.kind === "leave" ? "Book" : "Sign off",
          run: decide("approve") }}
        no={{ label: "Decline", run: decide("decline") }}
        undo={made ? () => dispatch(undoAction(a)) : undefined} />
    </div>
  );
}

const NEXT: Partial<Record<GovStatus, [GovStatus, string]>> = {
  new: ["in-progress", "Mark in progress"],
  "in-progress": ["replied", "Mark replied"],
  replied: ["closed", "Close it"],
};

function GovFix(p: { f: Extract<Fix, { kind: "gov" }> }) {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const l = p.f.letter;
  const next = NEXT[l.status];
  if (state.role !== "hr" || next === undefined) {
    return state.role === "hr" ? null : <p className={s.quiet}>HR works
      this letter.</p>;
  }
  return (
    <div className={s.row}>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => {
          dispatch({ type: "gov-status", id: l.id, status: next[0] });
          toast.show(`${next[1]}: done.`, () => dispatch({
            type: "gov-status", id: l.id, status: null }));
        }}>{next[1]}</button>
    </div>
  );
}

function CheckFix(p: { f: Extract<Fix, { kind: "check" }> }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { id, personId } = p.f;
  const mark = state.checkMarks[id];
  if (state.role !== "hr" && state.role !== "gm") return null;
  const set = (m: "reviewed" | "expected") => (): void => {
    dispatch({ type: "check-mark", id, employeeId: personId, note: {
      mark: m, by: personFor(data, state.role), role: state.role,
      on: data.people.asOf } });
    toast.show(`Marked ${m}.`, () => dispatch({ type: "check-unmark", id,
      employeeId: personId }));
  };
  return (
    <div className={s.row}>
      {mark !== undefined ? (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch({ type: "check-unmark", id,
            employeeId: personId })}>Take the mark back</button>
      ) : (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={set("reviewed")}>Mark reviewed</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={set("expected")}>Mark expected</button>
        </>
      )}
    </div>
  );
}
