import { useId, useState, type FormEvent } from "react";
import { nextItemStepId, type ItemStepKind } from "../demo/item-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import type { ItemCtx, ItemView } from "./model";
import { askPerson, assignTask, recordStep } from "./seams";
import s from "./item.module.css";

interface StepOffer {
  kind: ItemStepKind;
  label: string;
  /** Who it goes to by default (null: a note). */
  to: string | null;
  /** The words the person starts from. */
  text: string;
}

/**
 * Next steps that make work in the app instead of a phone call: give
 * a task, ask someone, remind, escalate, nudge the owner, or add a
 * note. Each has a person and a due date, writes a History line and an
 * audit entry, and can be undone from the toast.
 */
export function ItemSteps(p: { v: ItemView; ctx: ItemCtx }) {
  const { v, ctx } = p;
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const id = useId();
  const me = personFor(ctx.d, state.role);
  const offers = offersFor(v, ctx, me);
  const [open, setOpen] = useState<StepOffer | null>(null);
  const [to, setTo] = useState("");
  const [due, setDue] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const asOf = ctx.d.payCalendar().asOf;
  const start = (o: StepOffer): void => {
    setOpen(o);
    setTo(o.to ?? "");
    setDue(o.kind === "note" ? "" : plusDays(asOf, 2));
    setText(o.text);
    setError(null);
  };
  const people = ctx.d.employees();
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (open === null) return;
    if (open.kind !== "note" && to === "") {
      setError("Choose who it goes to.");
      return;
    }
    if (open.kind === "note" && text.trim() === "") {
      setError("Write the note first.");
      return;
    }
    const draft = { item: { type: v.type, id: v.id }, kind: open.kind,
      toId: open.kind === "note" ? null : to, byId: me,
      due: open.kind === "note" || due === "" ? null : due,
      text: text.trim(), on: asOf, personId: v.personId, label: v.title };
    const stepId = nextItemStepId(state);
    if (open.kind === "assign") assignTask(dispatch, draft);
    else if (open.kind === "ask") askPerson(dispatch, draft);
    else recordStep(dispatch, draft);
    toast.show(doneWords(open, to === "" ? ""
      : ctx.d.employee(to).name.en),
    () => dispatch({ type: "item-step-undo", id: stepId }));
    setOpen(null);
  };
  return (
    <section className={s.block} aria-labelledby="item-next">
      <h2 id="item-next" className={s.h}>Next steps</h2>
      <p className={s.muted}>In the app, not by phone or email: each step
        has a person and a date, and shows in the History.</p>
      <div className={s.acts}>
        {offers.map((o) => (
          <button key={o.kind} type="button"
            className={`${b.btn} ${b.secondary}`}
            aria-expanded={open?.kind === o.kind}
            onClick={() => open?.kind === o.kind ? setOpen(null)
              : start(o)}>{o.label}</button>
        ))}
      </div>
      {open !== null && (
        <form className={s.form} onSubmit={submit} noValidate>
          {open.kind !== "note" && (
            <label className={s.field} htmlFor={`${id}-to`}>
              <span>To</span>
              <select id={`${id}-to`} value={to}
                onChange={(e) => setTo(e.target.value)}>
                <option value="">Choose a person</option>
                {people.map((x) => (
                  <option key={x.id} value={x.id}>
                    {`${x.name.en}, ${x.role.en}`}</option>
                ))}
              </select>
            </label>
          )}
          {open.kind !== "note" && (
            <label className={s.field} htmlFor={`${id}-due`}>
              <span>Due</span>
              <input id={`${id}-due`} type="date" value={due} min={asOf}
                onChange={(e) => setDue(e.target.value)} />
            </label>
          )}
          <label className={s.field} htmlFor={`${id}-text`}>
            <span>{open.kind === "note" ? "Note" : "Message"}</span>
            <textarea id={`${id}-text`} rows={3} value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError(null);
              }} />
          </label>
          {error !== null && <p role="alert" className={s.error}>{error}</p>}
          <div className={s.acts}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {open.label}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setOpen(null)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}

function plusDays(iso: string, n: number): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10))) + n * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

const firstName = (full: string): string => full.split(" ")[0] ?? full;

/** The steps that make sense for this viewer on this item. */
export function offersFor(v: ItemView, ctx: ItemCtx, me: string):
  StepOffer[] {
  const owner = v.owner.find((o) => o.personId !== null)?.personId ?? null;
  const p = ctx.d.people.personas();
  const ownerIsMe = owner === me;
  const person = v.personId;
  const nameOf = (id: string): string => ctx.d.employee(id).name.en;
  const out: StepOffer[] = [];
  if (!v.open) {
    return [{ kind: "note", label: "Add a note", to: null, text: "" }];
  }
  if (owner !== null && !ownerIsMe) {
    const hr = owner === p.hrId;
    out.push({ kind: "nudge", label: hr ? "Nudge HR"
      : `Nudge ${firstName(nameOf(owner))}`, to: owner,
    text: `Where does this stand? ${v.title}.` });
  }
  const assignTo = ownerIsMe ? person ?? owner : owner ?? person;
  out.push({ kind: "assign", label: assignTo === null ? "Assign"
    : `Assign to ${firstName(nameOf(assignTo))}`, to: assignTo,
  text: v.fix[0] ?? v.title });
  const askTo = person !== null && person !== me ? person : owner;
  if (askTo !== null && askTo !== me) {
    out.push({ kind: "ask", label: `Ask ${firstName(nameOf(askTo))}`,
      to: askTo, text: "" });
  }
  const remindTo = ownerIsMe ? person : owner;
  if (remindTo !== null && remindTo !== me) {
    out.push({ kind: "remind", label: "Remind", to: remindTo,
      text: `Reminder: ${v.title}.` });
  }
  const up = owner === p.gmId ? p.hrId : p.gmId;
  if (up !== me) {
    out.push({ kind: "escalate", label: up === p.gmId ? "Escalate to GM"
      : "Escalate to HR", to: up, text: `Escalated: ${v.title}.` });
  }
  out.push({ kind: "note", label: "Add a note", to: null, text: "" });
  return out;
}

function doneWords(o: StepOffer, name: string): string {
  switch (o.kind) {
    case "assign": return `Task given to ${name}`;
    case "ask": return `Question sent to ${name}`;
    case "remind": return `Reminder sent to ${name}`;
    case "escalate": return `Escalated to ${name}`;
    case "nudge": return `Nudge sent to ${name}`;
    case "note": return "Note added";
  }
}
