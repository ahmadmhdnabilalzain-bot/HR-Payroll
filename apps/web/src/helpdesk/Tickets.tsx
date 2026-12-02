import { useState } from "react";
import b from "../ui/button.module.css";
import { Avatar, Card } from "../ui/kit";
import { DemoClock, deskHref, Empty, Field, Page, PriorityPill, SlaBadge,
  StatusPill } from "./bits";
import { PRIORITIES, STATUSES, type Ticket } from "./model";
import { ageText, requesterOf } from "./ticket-util";
import type { Desk } from "./useDesk";
import s from "./helpdesk.module.css";
import x from "./tickets.module.css";

type Who = "" | "mine" | "none";

const rank = (desk: Desk, t: Ticket): number => {
  const k = desk.clocks(t).badge;
  return k === "breached" ? 0 : k === "warning" ? 1 : 2;
};

/** Breached first, then warning, then the oldest. */
export function sortTickets(desk: Desk, list: Ticket[]): Ticket[] {
  return [...list].sort((a, c) => rank(desk, a) - rank(desk, c) ||
    a.createdAt - c.createdAt || (a.id < c.id ? -1 : 1));
}

/** `#/helpdesk/tickets`: every ticket this seat sees, with filters. */
export function TicketList(p: { desk: Desk; queueId?: string }) {
  const { desk } = p;
  const { say } = desk;
  const [queue, setQueue] = useState(p.queueId ?? "");
  const [status, setStatus] = useState("");
  const [prio, setPrio] = useState("");
  const [who, setWho] = useState<Who>("");
  const [late, setLate] = useState(false);
  const queues = desk.w.queues.filter((q) => desk.access !== "it" ||
    q.kind === "staff");
  const rows = sortTickets(desk, desk.w.tickets.filter((t) => desk.sees(t) &&
    (queue === "" || t.queueId === queue) &&
    (status === "" || t.status === status) &&
    (prio === "" || t.priority === prio) &&
    (who !== "mine" || t.assignee === desk.me) &&
    (who !== "none" || t.assignee === null) &&
    (!late || desk.clocks(t).badge === "breached")));
  return (
    <Page title={say("tk.list.title")}
      actions={desk.canWork ? <a className={`${b.btn} ${b.primary}`}
        href={deskHref("intake")}>{say("tk.list.add")}</a> : null}>
      <DemoClock />
      <ul className={s.chips} aria-label={say("tk.f.queue")}>
        <li><button type="button" aria-pressed={queue === ""}
          onClick={() => setQueue("")}>{say("tk.f.all")}</button></li>
        {queues.map((q) => (
          <li key={q.id}><button type="button" aria-pressed={queue === q.id}
            onClick={() => setQueue(q.id)}>{q.name[desk.lang]}</button></li>
        ))}
      </ul>
      <Card container pad="md">
      <div className={s.grid2}>
        <Field label={say("tk.f.status")}>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{say("tk.f.all")}</option>
            {STATUSES.map((v) => <option key={v} value={v}>
              {say(`core.st.${v}`)}</option>)}
          </select></Field>
        <Field label={say("tk.f.priority")}>
          <select value={prio} onChange={(e) => setPrio(e.target.value)}>
            <option value="">{say("tk.f.all")}</option>
            {PRIORITIES.map((v) => <option key={v} value={v}>
              {say(`core.pr.${v}`)}</option>)}
          </select></Field>
        <Field label={say("tk.f.who")}>
          <select value={who} onChange={(e) => setWho(e.target.value as Who)}>
            <option value="">{say("tk.f.all")}</option>
            <option value="mine">{say("tk.f.mine")}</option>
            <option value="none">{say("core.unassigned")}</option>
          </select></Field>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-pressed={late} onClick={() => setLate(!late)}>
          {say("tk.f.late")}</button>
      </div>
      </Card>
      <Card as="section" ariaLabel={say("tk.list.title")} pad="md">
      <p className={s.muted} role="status">
        {say("tk.list.count", { n: rows.length })}</p>
      {rows.length === 0 ? <Empty text={say("tk.list.empty")} /> : (
        <div className={s.scroll} role="region" tabIndex={0}
          aria-label={say("tk.list.title")}>
          <table className={`${s.table} ${x.wide}`}>
            <thead><tr>
              {(["ref", "subject", "requester", "queue", "status",
                "priority", "sla", "who", "age"] as const).map((k) => (
                <th key={k} scope="col">{say(`tk.col.${k}`)}</th>))}
            </tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td><a className={s.rowLink} href={deskHref("tickets",
                    t.id)}>{t.ref}</a></td>
                  <td><a className={s.rowLink} href={deskHref("tickets",
                    t.id)}>{t.subject}</a></td>
                  <td>{requesterOf(desk, t)}</td>
                  <td>{desk.queueName(t.queueId)}</td>
                  <td><StatusPill status={t.status} /></td>
                  <td><PriorityPill priority={t.priority} /></td>
                  <td><SlaBadge desk={desk} t={t} /></td>
                  <td>{t.assignee === null ? say("core.unassigned")
                    : <span className={x.person}>
                      <Avatar id={t.assignee} name={desk.who(t.assignee)}
                        size={24} />{desk.who(t.assignee)}</span>}</td>
                  <td>{ageText(desk, t.createdAt)}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      </Card>
    </Page>
  );
}
