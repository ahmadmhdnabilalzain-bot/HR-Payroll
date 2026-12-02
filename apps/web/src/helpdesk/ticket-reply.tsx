import { useState } from "react";
import b from "../ui/button.module.css";
import { Field } from "./bits";
import type { Ticket } from "./model";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import s from "./helpdesk.module.css";
import { Card } from "../ui/kit";
import x from "./tickets.module.css";

type Then = "open" | "pending" | "resolved";
const SENDS: [Then, "tk.reply.open" | "tk.reply.wait" | "tk.reply.done"][] =
  [["open", "tk.reply.open"], ["pending", "tk.reply.wait"],
    ["resolved", "tk.reply.done"]];

/** The reply box: a canned reply fills the text, then a send choice. */
export function ReplyBox(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  const { say } = desk;
  const [text, setText] = useState("");
  const [canned, setCanned] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const list = desk.w.canned.filter((c) => c.queueId === null ||
    c.queueId === t.queueId);
  const pick = (id: string): void => {
    setCanned(id);
    const c = list.find((y) => y.id === id);
    if (c !== undefined) setText(c.text[desk.lang]);
  };
  const send = (then: Then): void => {
    if (text.trim() === "") { setErr(say("tk.reply.empty")); return; }
    setErr("");
    desk.act({ type: "hd-ticket-reply", id: t.id, text,
      cannedId: canned === "" ? null : canned, then, by: desk.me,
      at: desk.now });
    setText(""); setCanned(""); setDone(true);
  };
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={say("tk.reply.title")}>
      <h2 className={x.sub}>{say("tk.reply.title")}</h2>
      <p className={s.honest}>{say("tk.reply.honest")}</p>
      <Field label={say("tk.reply.canned")}>
        <select value={canned} onChange={(e) => pick(e.target.value)}>
          <option value="">{say("tk.reply.choose")}</option>
          {list.map((c) => <option key={c.id} value={c.id}>
            {desk.label(c.title)}</option>)}
        </select></Field>
      <Field label={say("tk.reply.text")}>
        <textarea value={text} onChange={(e) => {
          setText(e.target.value); setDone(false);
        }} /></Field>
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      {done ? <p className={x.ok} role="status">
        {say("tk.reply.done.note")}</p> : null}
      <div className={s.actions}>
        {SENDS.map(([then, k]) => (
          <button key={then} type="button"
            className={`${b.btn} ${then === "open" ? b.primary
              : b.secondary}`} onClick={() => send(then)}>{say(k)}</button>
        ))}
      </div>
    </section></Card>
  );
}

/** An internal note: the requester never sees it. */
export function NoteBox(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const save = (): void => {
    if (text.trim() === "") { setErr(desk.say("tk.note.empty")); return; }
    setErr("");
    desk.act({ type: "hd-ticket-note", id: t.id, text, by: desk.me,
      at: desk.now });
    setText(""); setDone(true);
  };
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={desk.say("tk.note.title")}>
      <h2 className={x.sub}>{desk.say("tk.note.title")}</h2>
      <Field label={desk.say("core.msg.note")}>
        <textarea value={text} onChange={(e) => {
          setText(e.target.value); setDone(false);
        }} /></Field>
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      {done ? <p className={x.ok} role="status">
        {desk.say("tk.note.done")}</p> : null}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={save}>{desk.say("tk.note.save")}</button>
      </div>
    </section></Card>
  );
}

/** The requester writes: on the staff's own page (their own request),
 * or recorded by an agent in the demo. */
export function CustomerBox(p: { desk: Desk; t: Ticket; own: boolean }) {
  const { desk, t, own } = p;
  const w = (n: string): string =>
    desk.say(`${own ? "tk.mine" : "tk.cust"}.${n}` as WordKey);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const send = (): void => {
    if (text.trim() === "") { setErr(w("empty")); return; }
    setErr("");
    desk.act({ type: "hd-customer-message", id: t.id, text, by: desk.me,
      at: desk.now });
    setText(""); setDone(true);
  };
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={w("title")}>
      <h2 className={x.sub}>{w("title")}</h2>
      <Field label={w("text")}>
        <textarea value={text} onChange={(e) => {
          setText(e.target.value); setDone(false);
        }} /></Field>
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      {done ? <p className={x.ok} role="status">{w("done")}</p> : null}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={send}>{w("send")}</button>
      </div>
    </section></Card>
  );
}
