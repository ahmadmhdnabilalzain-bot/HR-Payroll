import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { useToast } from "../ui/Toast";
import { mayDecide, mayRun, reviewDue } from "./model";
import type { Suspension } from "./state";
import { useS } from "./text";
import s from "./suspension.module.css";

/** A labelled text area with a button: the shape of a written step. */
function Written(p: { id: string; label: string; button: string;
  onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form className={s.block} onSubmit={(e) => {
      e.preventDefault();
      if (text.trim() === "") return;
      p.onSend(text);
      setText("");
    }}>
      <div className={s.field}>
        <label className={s.label} htmlFor={p.id}>{p.label}</label>
        <textarea id={p.id} className={s.area} value={text}
          onChange={(e) => setText(e.target.value)} />
      </div>
      <div className={s.row}>
        <button type="submit" disabled={text.trim() === ""}
          className={`${b.btn} ${b.secondary}`}>{p.button}</button>
      </div>
    </form>
  );
}

/** Lift: a date (the first day back) and an outcome. */
function Lift(p: { k: Suspension }) {
  const x = useS();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [day, setDay] = useState(data.people.asOf);
  const [text, setText] = useState("");
  const ok = text.trim() !== "" && day >= p.k.start;
  return (
    <form className={s.block} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      dispatch({ type: "susp-lift", id: p.k.id, outcome: text, on: day,
        by: personFor(data, state.role) });
      toast.show(x("toastLifted"));
    }}>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-lift-date">
          {x("liftDate")}</label>
        <input id="susp-lift-date" className={s.input} type="date"
          value={day} min={p.k.start}
          onChange={(e) => setDay(e.target.value)} />
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-lift-outcome">
          {x("liftOutcome")}</label>
        <textarea id="susp-lift-outcome" className={s.area} value={text}
          onChange={(e) => setText(e.target.value)} />
      </div>
      <div className={s.row}>
        <button type="submit" disabled={!ok}
          className={`${b.btn} ${b.primary}`}>{x("lift")}</button>
      </div>
    </form>
  );
}

/** Move the review date. */
function Extend(p: { k: Suspension }) {
  const x = useS();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [day, setDay] = useState(p.k.review);
  const ok = day >= p.k.start && day !== p.k.review;
  return (
    <form className={s.block} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      dispatch({ type: "susp-review", id: p.k.id, review: day,
        on: data.people.asOf, by: personFor(data, state.role) });
      toast.show(x("toastReview"));
    }}>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-review-date">
          {x("extendDate")}</label>
        <input id="susp-review-date" className={s.input} type="date"
          value={day} min={p.k.start}
          onChange={(e) => setDay(e.target.value)} />
      </div>
      <div className={s.row}>
        <button type="submit" disabled={!ok}
          className={`${b.btn} ${b.secondary}`}>{x("extend")}</button>
      </div>
    </form>
  );
}

/**
 * What a seat may do on a suspension, in place (the case page and the
 * item page's fix). The General manager signs off or declines an open
 * case and takes a signed one back, always with a reason; HR lifts it
 * with a date and an outcome, or moves the review date. A person reads
 * their own status and has no action.
 */
export function CaseActions(p: { k: Suspension }) {
  const x = useS();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const k = p.k;
  const me = personFor(data, state.role);
  const on = data.people.asOf;
  const gm = mayDecide(data, state, k.employeeId);
  const hr = mayRun(data, state, k.employeeId);
  if (k.status === "open" && gm) {
    return (
      <div className={s.block}>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              dispatch({ type: "susp-signoff", id: k.id, on, by: me });
              toast.show(x("toastSigned"));
            }}>{x("signOff")}</button>
        </div>
        <DeclineControl label={x("decline")} title={x("declineTitle")}
          submitLabel={x("decline")} className={`${b.btn} ${b.secondary}`}
          onDecline={(reason) => {
            dispatch({ type: "susp-decline", id: k.id, reason, on,
              by: me });
            toast.show(x("toastDeclined"));
          }} />
      </div>
    );
  }
  if (k.status === "signed" && (gm || hr)) {
    return (
      <div className={s.block}>
        {hr && reviewDue(k, on) && (
          <p className={s.note} role="status">{x("reviewDue")}</p>)}
        {hr && <Lift k={k} />}
        {hr && <Extend k={k} />}
        {gm && (
          <Written id="susp-takeback" label={x("takeBackLabel")}
            button={x("takeBack")} onSend={(reason) => {
              dispatch({ type: "susp-takeback", id: k.id, reason, on,
                by: me });
              toast.show(x("toastTaken"));
            }} />)}
      </div>
    );
  }
  return <p className={s.muted}>{x("noActions")}</p>;
}
