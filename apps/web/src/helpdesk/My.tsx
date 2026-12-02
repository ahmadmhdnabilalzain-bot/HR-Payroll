import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { deskHref, Empty, Field, lineOf, Page, StatusPill } from "./bits";
import type { Message } from "./model";
import { Suggested, SurveyBox } from "./ticket-extra";
import { CustomerBox } from "./ticket-reply";
import { ageText, Gone } from "./ticket-util";
import type { Desk } from "./useDesk";
import { threadOf, ticketOf } from "./world";
import s from "./helpdesk.module.css";
import x from "./tickets.module.css";

const mine = (desk: Desk) => desk.w.tickets.filter((t) =>
  t.kind === "staff" && t.employeeId === desk.me)
  .sort((a, c) => c.createdAt - a.createdAt);

/** `#/helpdesk/my`: the requests this person asked for. */
export function MyRequests(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const rows = mine(desk);
  return (
    <Page title={say("my.title")}
      actions={desk.access === "read" ? null : <a
        className={`${b.btn} ${b.primary}`} href={deskHref("my", "new")}>
        {say("my.ask")}</a>}>
      <p className={s.muted}>{say("my.intro")}</p>
      {rows.length === 0 ? <Empty text={say("my.empty")} /> : (
        <Card as="section" labelledBy="my-requests" pad="md">
          <SectionHeader level={2} id="my-requests" title={say("my.title")}
            count={rows.length} />
          <ul className={s.list}>
            {rows.map((t) => (
              <li key={t.id} className={s.item}>
                <span className={s.itemMain}>
                  <a className={x.tap} href={deskHref("my", t.id)}>
                    {t.ref} · {t.subject}</a>
                  <span className={s.when}>{desk.queueName(t.queueId)} ·{" "}
                    {ageText(desk, t.createdAt)}</span>
                </span>
                <StatusPill status={t.status} />
              </li>))}
          </ul>
        </Card>)}
      {rows.length > 0 ? null : (
        <Card as="section" labelledBy="my-where" pad="md">
          <SectionHeader level={2} id="my-where" title={say("my.where")} />
          <ul className={s.list}>
            {desk.w.queues.filter((q) => q.kind === "staff").map((q) => (
              <li key={q.id} className={s.item}>
                {desk.access === "read" ? q.name[desk.lang]
                  : <a className={x.tap} href={deskHref("my", "new")}>
                    {q.name[desk.lang]}</a>}
              </li>))}
          </ul>
        </Card>)}
    </Page>
  );
}

/** `#/helpdesk/my/new`: ask IT or HR for help. */
export function MyForm(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const queues = desk.w.queues.filter((q) => q.kind === "staff");
  const [queue, setQueue] = useState(queues[0]?.id ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState<number | null>(null);
  const tickets = desk.state.helpdesk.tickets;
  const last = tickets.at(-1);
  if (desk.access === "read") return (
    <Page title={say("my.new.title")}>
      <p className={s.muted}>{say("my.new.read")}</p>
      <a className={x.tap} href={deskHref("my")}>{say("my.back")}</a>
    </Page>);
  const go = (): void => {
    if (subject.trim() === "" || body.trim() === "") {
      setErr(say("my.new.need")); return;
    }
    setErr("");
    desk.act({ type: "hd-ticket-create", draft: { subject, body,
      channel: "staff", kind: "staff", queueId: queue === "" ? null : queue,
      priority: null, requesterName: desk.who(desk.me), requesterEmail: "",
      customerRef: "", employeeId: desk.me, category: "" }, by: desk.me,
    at: desk.now });
    setSent(tickets.length); setSubject(""); setBody("");
  };
  return (
    <Page title={say("my.new.title")}>
      <p className={s.honest}>{say("my.new.honest")}</p>
      <Card container pad="md" className={s.form}>
        <Field label={say("my.new.to")}>
          <select value={queue} onChange={(e) => setQueue(e.target.value)}>
            {queues.map((q) => <option key={q.id} value={q.id}>
              {q.name[desk.lang]}</option>)}
            <option value="">{say("my.new.rules")}</option>
          </select></Field>
        <Field label={say("my.new.subject")}>
          <input value={subject}
            onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label={say("my.new.body")}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <Suggested desk={desk} subject={subject} body={body} kind="staff"
          id="my" />
        {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={go}>{say("my.new.go")}</button>
          <a className={x.tap} href={deskHref("my")}>{say("my.back")}</a>
        </div>
        {sent === null ? null : last !== undefined && tickets.length > sent
          ? <p className={x.ok} role="status">{say("my.new.done")}{" "}
            <a className={x.tap} href={deskHref("my", last.id)}>
              {last.ref}</a></p>
          : <p className={s.error} role="alert">{say("my.new.fail")}</p>}
      </Card>
    </Page>
  );
}

/** What the requester may read of a thread: their words and the
 * agents' replies, and the few system lines about the status. Never an
 * internal note, an assignment or a service limit. */
const PUBLIC_SYS = new Set(["status-open", "status-resolved",
  "status-closed", "reopened-by-reply", "survey"]);
const isPublic = (m: Message): boolean => m.kind === "customer" ||
  m.kind === "reply" || (m.kind === "system" && PUBLIC_SYS.has(m.key));

/** `#/helpdesk/my/<id>`: the requester's own view of their request. */
export function MyPage(p: { desk: Desk; id: string }) {
  const { desk } = p;
  const { say } = desk;
  const t = ticketOf(desk.w, p.id);
  if (t === undefined || t.kind !== "staff" || t.employeeId !== desk.me) {
    return <Gone desk={desk} back={["my"]} />;
  }
  return (
    <Page title={`${t.ref} · ${t.subject}`}
      actions={<a className={x.tap} href={deskHref("my")}>
        {say("my.back")}</a>}>
      <p className={x.facts}>
        <StatusPill status={t.status} />
        <span>{desk.queueName(t.queueId)}</span>
      </p>
      <ol className={s.thread} aria-label={say("tk.thread")}>
        {threadOf(desk.w, t.id).filter(isPublic).map((m) => (
          <li key={m.id} className={s.msg}
            data-kind={m.kind === "system" ? "system" : m.kind}>
            {m.kind === "system" ? <>{lineOf(desk, m)}{" "}
              <span className={s.when}>{desk.at(m.at)}</span></> : <>
              <Card pad="none" informational className={s.bubble}>
              <strong>{say(m.kind === "reply" ? "my.msg.reply"
                : "my.msg.mine")}</strong>
              <span className={s.when}>{m.kind === "reply"
                ? desk.who(m.by) : desk.who(t.employeeId)} · {desk.at(m.at)}
              </span>
              <span>{m.text}</span>
              </Card></>}
          </li>))}
      </ol>
      {t.status === "closed" || desk.access === "read" ? null
        : <CustomerBox desk={desk} t={t} own />}
      <SurveyBox desk={desk} t={t} own />
    </Page>
  );
}
