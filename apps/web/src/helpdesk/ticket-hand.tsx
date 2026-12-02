import { useState } from "react";
import b from "../ui/button.module.css";
import { deskHref, Field } from "./bits";
import type { Ticket } from "./model";
import { peopleOf } from "./ticket-util";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { visitOf } from "./world";
import s from "./helpdesk.module.css";
import { Card } from "../ui/kit";
import x from "./tickets.module.css";

/** Make a task from the ticket, once. */
function TaskHand(p: { desk: Desk; t: Ticket; can: boolean }) {
  const { desk, t } = p;
  const { say } = desk;
  const people = peopleOf(desk);
  const [title, setTitle] = useState("");
  const [who, setWho] = useState(people[0]?.id ?? "");
  const [due, setDue] = useState(desk.today);
  const [err, setErr] = useState("");
  if (t.taskId !== null) return <p className={x.ok} role="status">
    {say("tk.task.made")}</p>;
  if (!p.can) return null;
  const go = (): void => {
    if (title.trim() === "" || who === "" || due === "") {
      setErr(say("tk.task.need")); return;
    }
    setErr("");
    desk.act({ type: "hd-handoff-task", id: t.id, title, assignee: who,
      due, by: desk.me, at: desk.now });
  };
  return (
    <div className={s.form}>
      <h3 className={x.sub}>{say("tk.task.title")}</h3>
      <Field label={say("tk.task.name")}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <div className={s.grid2}>
        <Field label={say("tk.task.who")}>
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            {people.map((q) => <option key={q.id} value={q.id}>
              {q.name[desk.lang]}</option>)}
          </select></Field>
        <Field label={say("tk.task.due")}>
          <input type="date" value={due}
            onChange={(e) => setDue(e.target.value)} /></Field>
      </div>
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={go}>{say("tk.task.go")}</button>
      </div>
    </div>
  );
}

/** Ask for a site visit (customer tickets), once. */
function VisitHand(p: { desk: Desk; t: Ticket; can: boolean }) {
  const { desk, t } = p;
  const { say } = desk;
  const [site, setSite] = useState("");
  const [from, setFrom] = useState(desk.today);
  const [to, setTo] = useState(desk.today);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const v = t.visitId === null ? undefined : visitOf(desk.w, t.visitId);
  if (t.kind !== "customer") return null;
  if (v !== undefined) return (
    <div className={s.stack}>
      <p className={x.ok} role="status">{say("tk.visit.made", {
        state: say(`tk.visit.st.${v.state}` as WordKey) })}</p>
      <a className={x.tap} href={deskHref("visits")}>
        {say("tk.visit.link")}</a>
    </div>);
  if (!p.can) return null;
  const go = (): void => {
    if (site.trim() === "") { setErr(say("tk.visit.needSite")); return; }
    if (from === "" || to === "" || from > to) {
      setErr(say("tk.visit.needDates")); return;
    }
    setErr("");
    desk.act({ type: "hd-visit-request", id: t.id, site, from, to, note,
      by: desk.me, at: desk.now });
  };
  return (
    <div className={s.form}>
      <h3 className={x.sub}>{say("tk.visit.title")}</h3>
      <Field label={say("tk.visit.site")}>
        <input value={site} onChange={(e) => setSite(e.target.value)} />
      </Field>
      <div className={s.grid2}>
        <Field label={say("tk.visit.from")}>
          <input type="date" value={from}
            onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={say("tk.visit.to")}>
          <input type="date" value={to}
            onChange={(e) => setTo(e.target.value)} /></Field>
      </div>
      <Field label={say("tk.visit.note")}>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={go}>{say("tk.visit.go")}</button>
      </div>
    </div>
  );
}

/** Hand-offs: a task for a colleague, a visit to a site. */
export function HandOffs(p: { desk: Desk; t: Ticket; can: boolean }) {
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={p.desk.say("tk.hand.title")}>
      <h2 className={x.sub}>{p.desk.say("tk.hand.title")}</h2>
      <TaskHand {...p} />
      <VisitHand {...p} />
    </section></Card>
  );
}
