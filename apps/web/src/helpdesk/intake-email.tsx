import { useState } from "react";
import b from "../ui/button.module.css";
import { deskHref, Field } from "./bits";
import { MailPreview, mailPlan } from "./intake-preview";
import { Suggested } from "./ticket-extra";
import type { Desk } from "./useDesk";
import { ticketByRef } from "./world";
import s from "./helpdesk.module.css";
import x from "./tickets.module.css";

type Done = { kind: "join" | "new" | "ignored"; n: number; ref: string;
  head: string };

/** E-mail in (Demo channel): paste a message and see what the desk does. */
export function MailIn(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const [from, setFrom] = useState("");
  const [fromName, setFromName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const mail = { from, fromName, subject, body };
  const tickets = desk.state.helpdesk.tickets;
  const send = (): void => {
    const plan = mailPlan(desk, mail);
    setDone({ kind: plan.kind, n: tickets.length, ref: plan.ref,
      head: plan.head });
    if (plan.kind === "ignored") return;
    desk.act({ type: "hd-email-in", from, fromName, subject, body,
      by: desk.me, at: desk.now });
    setSubject(""); setBody("");
  };
  const last = tickets.at(-1);
  const joined = done === null || done.kind !== "join" ? undefined
    : ticketByRef(desk.w, done.ref);
  return (
    <div className={s.form}>
      <p className={s.honest}>{say("intake.mail.honest")}</p>
      <div className={s.grid2}>
        <Field label={say("intake.mail.from")}>
          <input type="email" value={from}
            onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={say("intake.mail.name")}>
          <input value={fromName}
            onChange={(e) => setFromName(e.target.value)} /></Field>
      </div>
      <Field label={say("intake.mail.subject")}>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} />
      </Field>
      <Field label={say("intake.mail.body")}>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>
      <MailPreview desk={desk} mail={mail} />
      <Suggested desk={desk} subject={subject} body={body}
        kind="customer" id="intake-mail" />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={send}>{say("intake.mail.go")}</button>
      </div>
      {done === null ? null : done.kind === "ignored"
        ? <p className={x.ok} role="status">{say("intake.done.ignored", {
          why: done.head })}</p>
        : done.kind === "join" && joined !== undefined
          ? <p className={x.ok} role="status">{say("intake.done.join")}{" "}
            <a className={x.tap} href={deskHref("tickets", joined.id)}>
              {joined.ref}</a></p>
          : last !== undefined && tickets.length > done.n
            ? <p className={x.ok} role="status">{say("intake.done.new")}{" "}
              <a className={x.tap} href={deskHref("tickets", last.id)}>
                {last.ref}</a></p>
            : <p className={s.error} role="alert">
              {say("intake.done.fail")}</p>}
    </div>
  );
}
