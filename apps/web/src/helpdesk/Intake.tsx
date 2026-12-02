import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { deskHref, Field, Page } from "./bits";
import { MailIn } from "./intake-email";
import { TicketPreview } from "./intake-preview";
import { PRIORITIES, type Channel, type Kind, type Priority }
  from "./model";
import { customerPort, findCustomers } from "./ports";
import { Suggested } from "./ticket-extra";
import type { Desk } from "./useDesk";
import { emailOk } from "./util";
import s from "./helpdesk.module.css";
import x from "./tickets.module.css";

type Mode = "manual" | "web" | "email";

/** A ticket typed in by hand, or in the layout of a public form. */
function TicketForm(p: { desk: Desk; web: boolean }) {
  const { desk, web } = p;
  const { say } = desk;
  const [kind, setKind] = useState<Kind>(web || desk.canOpen("customer")
    ? "customer" : "staff");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [find, setFind] = useState("");
  const [ref, setRef] = useState("");
  const [queue, setQueue] = useState("");
  const [prio, setPrio] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState<number | null>(null);
  const tickets = desk.state.helpdesk.tickets;
  const found = kind === "customer" ? findCustomers(find, customerPort())
    : [];
  const go = (): void => {
    if (subject.trim() === "" || body.trim() === "") {
      setErr(say("intake.need")); return;
    }
    if (!emailOk(email.trim())) { setErr(say("intake.badmail")); return; }
    setErr("");
    const channel: Channel = web ? "web" : "manual";
    desk.act({ type: "hd-ticket-create", draft: { subject, body, channel,
      kind, queueId: queue === "" ? null : queue,
      priority: prio === "" ? null : prio as Priority, requesterName: name,
      requesterEmail: email, customerRef: ref, employeeId: null,
      category: "" }, by: desk.me, at: desk.now });
    setSent(tickets.length); setSubject(""); setBody("");
  };
  const last = tickets.at(-1);
  return (
    <Card container pad="md" className={s.form}>
      {web ? <Card variant="flat" pad="sm" informational>
        <p className={s.muted}>{say("intake.web.honest")}</p></Card> : null}
      {web ? <SectionHeader level={2} title={say("intake.web.head")} />
        : null}
      {web || !desk.canOpen("customer") ? null : (
        <Field label={say("intake.kind")}>
          <select value={kind} onChange={(e) => {
            setKind(e.target.value as Kind); setQueue("");
          }}>
            <option value="customer">{say("core.kind.customer")}</option>
            <option value="staff">{say("core.kind.staff")}</option>
          </select></Field>)}
      <div className={s.grid2}>
        <Field label={say("intake.name")}>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={say("intake.email")}>
          <input type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} /></Field>
      </div>
      {web || kind !== "customer" ? null : (
        <Field label={say("intake.find")} hint={say("intake.find.hint")}>
          <input value={find} onChange={(e) => setFind(e.target.value)} />
        </Field>)}
      {found.length === 0 ? null : <ul className={x.picks}>
        {found.map((c) => (
          <li key={c.ref}><button type="button"
            className={`${b.btn} ${b.quiet}`} onClick={() => {
              setName(c.name); setRef(c.ref);
            }}>{say("intake.pick", { name: c.name,
              company: c.company })}</button></li>))}
      </ul>}
      <Field label={say("intake.subject")}>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} />
      </Field>
      <Field label={say("intake.body")}>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>
      {web ? null : (
        <div className={s.grid2}>
          <Field label={say("intake.queue")}>
            <select value={queue} onChange={(e) => setQueue(e.target.value)}>
              <option value="">{say("intake.rules")}</option>
              {desk.w.queues.filter((q) => q.kind === kind).map((q) => (
                <option key={q.id} value={q.id}>{q.name[desk.lang]}</option>
              ))}
            </select></Field>
          <Field label={say("intake.priority")}>
            <select value={prio} onChange={(e) => setPrio(e.target.value)}>
              <option value="">{say("intake.rules")}</option>
              {PRIORITIES.map((v) => <option key={v} value={v}>
                {say(`core.pr.${v}`)}</option>)}
            </select></Field>
        </div>)}
      <TicketPreview desk={desk} kind={kind} subject={subject} body={body}
        qSel={web ? "" : queue} pSel={web ? "" : prio} />
      <Suggested desk={desk} subject={subject} body={body} kind={kind}
        id="intake" />
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={go}>{say(web ? "intake.web.go" : "intake.go")}</button>
      </div>
      {sent === null ? null : last !== undefined && tickets.length > sent
        ? <p className={x.ok} role="status">{say("intake.done.new")}{" "}
          <a className={x.tap} href={deskHref("tickets", last.id)}>
            {last.ref}</a></p>
        : <p className={s.error} role="alert">{say("intake.done.fail")}</p>}
    </Card>
  );
}

/** `#/helpdesk/intake`: three ways a ticket comes in. */
export function Intake(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const [mode, setMode] = useState<Mode>("manual");
  const modes: Mode[] = desk.canOpen("customer")
    ? ["manual", "web", "email"] : ["manual"];
  return (
    <Page title={say("intake.title")}>
      <Card variant="flat" pad="sm" informational>
        <p className={s.muted}>{say("core.honest")}</p>
      </Card>
      <ul className={s.chips} aria-label={say("intake.channel")}>
        {modes.map((m) => (
          <li key={m}><button type="button" aria-pressed={mode === m}
            onClick={() => setMode(m)}>{say(`intake.mode.${m}`)}</button>
          </li>))}
      </ul>
      {mode === "email" ? <MailIn desk={desk} />
        : <TicketForm key={mode} desk={desk} web={mode === "web"} />}
    </Page>
  );
}
