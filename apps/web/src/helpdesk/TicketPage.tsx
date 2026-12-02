import { maskEmail, showDetails } from "./mask";
import { Explainable } from "../components/explain";
import { DemoClock, deskHref, lineOf, Page, PriorityPill, SlaBadge, span,
  StatusPill } from "./bits";
import { slaExplain } from "./explain";
import type { Message, Ticket } from "./model";
import { lookupCustomer, customerPort } from "./ports";
import { CustomerBox, NoteBox, ReplyBox } from "./ticket-reply";
import { AssignPanel, EscalatePanel, StatusPanel } from "./ticket-side";
import { HandOffs } from "./ticket-hand";
import { RoutedWhy, Suggested, SurveyBox } from "./ticket-extra";
import { Gone, requesterOf } from "./ticket-util";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { threadOf, ticketOf } from "./world";
import s from "./helpdesk.module.css";
import { Card } from "../ui/kit";
import x from "./tickets.module.css";

function Clocks(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  const { say } = desk;
  const cl = desk.clocks(t);
  return (
    <div className={x.clocks}>
      {(["first", "resolve"] as const).map((k) => {
        const c = cl[k];
        return (
          <Explainable key={k} explanation={slaExplain(desk, t, k)}>
            <span className={x.clock}>
              <strong>{say(`core.sla.${k}` as WordKey)}</strong>
              <span className={s.pill} data-state={c.state}>
                {say(`core.sla.${c.state}` as WordKey)}</span>
              <span>{c.dueAt === null ? say("core.ex.paused")
                : say("core.sla.due", { at: desk.at(c.dueAt) })}</span>
              <span className={s.muted}>{say("core.sla.used", {
                used: span(desk, c.used), target: span(desk, c.target) })}
              </span>
            </span>
          </Explainable>);
      })}
    </div>
  );
}

function Line(p: { desk: Desk; t: Ticket; m: Message }) {
  const { desk, t, m } = p;
  if (m.kind === "system") return (
    <li className={s.msg} data-kind="system">
      {lineOf(desk, m)} <span className={s.when}>{desk.at(m.at)}</span></li>);
  const by = m.kind === "customer" ? requesterOf(desk, t) : desk.who(m.by);
  return (
    <li className={s.msg} data-kind={m.kind}>
      <Card pad="none" informational className={s.bubble}>
        <strong>{desk.say(`core.msg.${m.kind}` as WordKey)}</strong>
        <span className={s.when}>{by} · {desk.at(m.at)}</span>
        <span>{m.text}</span>
      </Card>
    </li>
  );
}

function Requester(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  const known = t.customerRef === "" ? null
    : lookupCustomer(t.requesterEmail, customerPort());
  return (
    <p className={x.facts}>
      <span className={x.who}>{requesterOf(desk, t)}</span>
      {t.requesterEmail === "" ? null : <span dir="ltr">
        {showDetails(desk.access) ? t.requesterEmail
          : maskEmail(t.requesterEmail)}</span>}
      {known === null ? null : <span>{desk.say("tk.cust.known", {
        name: known.name, company: known.company })}</span>}
      <span>{desk.say(`core.kind.${t.kind}` as WordKey)}</span>
      <span>{desk.say(`core.ch.${t.channel}` as WordKey)}</span>
    </p>
  );
}

/** `#/helpdesk/tickets/<id>`: the thread, the clocks and the actions. */
export function TicketPage(p: { desk: Desk; id: string }) {
  const { desk } = p;
  const { say } = desk;
  const t = ticketOf(desk.w, p.id);
  if (t === undefined || !desk.sees(t)) return <Gone desk={desk}
    back={["tickets"]} />;
  const live = desk.canWork && t.status !== "closed";
  return (
    <Page title={`${t.ref} · ${t.subject}`}
      actions={<a className={x.tap} href={deskHref("tickets")}>
        {say("tk.back")}</a>}>
      <DemoClock />
      <div className={x.facts}>
        <StatusPill status={t.status} />
        <PriorityPill priority={t.priority} />
        <SlaBadge desk={desk} t={t} />
        <span>{desk.queueName(t.queueId)}</span>
        <span>{t.assignee === null ? say("core.unassigned")
          : desk.who(t.assignee)}</span>
      </div>
      <Requester desk={desk} t={t} />
      <RoutedWhy desk={desk} t={t} />
      <Clocks desk={desk} t={t} />
      <div className={s.split}>
        <div className={x.stack}>
          <ol className={s.thread} aria-label={say("tk.thread")}>
            {threadOf(desk.w, t.id).map((m) => (
              <Line key={m.id} desk={desk} t={t} m={m} />))}
          </ol>
          {live ? <ReplyBox desk={desk} t={t} /> : null}
          {desk.canWork ? <NoteBox desk={desk} t={t} /> : null}
          {live ? <CustomerBox desk={desk} t={t} own={false} /> : null}
        </div>
        <div className={x.stack}>
          {live ? <StatusPanel desk={desk} t={t} /> : null}
          {live ? <AssignPanel desk={desk} t={t} /> : null}
          {live ? <EscalatePanel desk={desk} t={t} /> : null}
          <Suggested desk={desk} subject={t.subject} body={t.body}
            kind={t.kind} id={t.id} />
          <HandOffs desk={desk} t={t} can={live} />
          <SurveyBox desk={desk} t={t} own={false} />
        </div>
      </div>
    </Page>
  );
}
