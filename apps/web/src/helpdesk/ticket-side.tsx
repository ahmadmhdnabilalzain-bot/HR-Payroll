import { useState } from "react";
import b from "../ui/button.module.css";
import { Field } from "./bits";
import { PRIORITIES, type Priority, type Status, type Ticket }
  from "./model";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { queueOf } from "./world";
import s from "./helpdesk.module.css";
import { Card } from "../ui/kit";
import x from "./tickets.module.css";

const NEXT: Record<Status, Status[]> = { new: ["open", "pending",
  "resolved"], open: ["pending", "resolved"], pending: ["open", "resolved"],
resolved: ["open", "closed"], closed: [] };

/** The steps this ticket may take now (the reducer's own table). */
export function StatusPanel(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  const go = (status: Status): void => desk.act({ type: "hd-ticket-status",
    id: t.id, status, by: desk.me, at: desk.now });
  const key = (to: Status): WordKey => to === "open" && t.status ===
    "resolved" ? "tk.act.reopen" : `tk.act.${to}` as WordKey;
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={desk.say("tk.status.title")}>
      <h2 className={x.sub}>{desk.say("tk.status.title")}</h2>
      <div className={s.actions}>
        {NEXT[t.status].map((to) => (
          <button key={to} type="button" className={`${b.btn} ${
            to === "closed" ? b.primary : b.secondary}`}
          onClick={() => go(to)}>{desk.say(key(to))}</button>))}
      </div>
    </section></Card>
  );
}

/** Who has it, which queue (same kind only) and how urgent. */
export function AssignPanel(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  const { say } = desk;
  const q = queueOf(desk.w, t.queueId);
  const members = q === undefined ? [] : q.members;
  const mayTake = desk.canManage || members.includes(desk.me);
  const assign = (to: string | null): void => desk.act({
    type: "hd-ticket-assign", id: t.id, to, by: desk.me, at: desk.now });
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={say("tk.assign.title")}>
      <h2 className={x.sub}>{say("tk.assign.title")}</h2>
      <Field label={say("tk.assign.to")}>
        <select value={t.assignee ?? ""} onChange={(e) => {
          if (e.target.value !== "") assign(e.target.value);
        }}>
          <option value="">{say("tk.assign.choose")}</option>
          {members.map((m) => <option key={m} value={m}>
            {desk.who(m)}</option>)}
        </select></Field>
      <div className={s.actions}>
        {mayTake && t.assignee !== desk.me ? <button type="button"
          className={`${b.btn} ${b.secondary}`}
          onClick={() => assign(desk.me)}>{say("tk.assign.take")}</button>
          : null}
        {t.assignee === null ? null : <button type="button"
          className={`${b.btn} ${b.quiet}`}
          onClick={() => assign(null)}>{say("tk.assign.off")}</button>}
      </div>
      <Field label={say("tk.queue.move")} hint={say("tk.queue.hint")}>
        <select value={t.queueId} onChange={(e) => {
          if (e.target.value !== t.queueId) desk.act({
            type: "hd-ticket-queue", id: t.id, queueId: e.target.value,
            by: desk.me, at: desk.now });
        }}>
          {desk.w.queues.filter((y) => y.kind === t.kind).map((y) => (
            <option key={y.id} value={y.id}>{y.name[desk.lang]}</option>))}
        </select></Field>
      <Field label={say("tk.prio.set")}>
        <select value={t.priority} onChange={(e) => desk.act({
          type: "hd-ticket-priority", id: t.id, by: desk.me, at: desk.now,
          priority: e.target.value as Priority })}>
          {PRIORITIES.map((v) => <option key={v} value={v}>
            {say(`core.pr.${v}`)}</option>)}
        </select></Field>
    </section></Card>
  );
}

/** Escalate to a person (the queue lead, the GM or HR) with a reason. */
export function EscalatePanel(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  const { say } = desk;
  const q = queueOf(desk.w, t.queueId);
  const pers = desk.data.people.personas();
  const ids = [...new Set([q?.lead ?? "", pers.gmId, pers.hrId])]
    .filter((i) => i !== "");
  const [to, setTo] = useState(ids[0] ?? "");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const go = (): void => {
    if (reason.trim() === "") { setErr(say("tk.esc.need")); return; }
    setErr("");
    desk.act({ type: "hd-ticket-escalate", id: t.id, to, reason,
      by: desk.me, at: desk.now });
    setReason("");
  };
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={say("tk.esc.title")}>
      <h2 className={x.sub}>{say("tk.esc.title")}</h2>
      {t.escalatedTo === null ? null : <p className={s.muted}>
        {say("tk.esc.done", { who: desk.who(t.escalatedTo),
          why: t.escalationReason })}</p>}
      <Field label={say("tk.esc.to")}>
        <select value={to} onChange={(e) => setTo(e.target.value)}>
          {ids.map((i) => <option key={i} value={i}>{desk.who(i)}</option>)}
        </select></Field>
      <Field label={say("tk.esc.reason")}>
        <textarea value={reason}
          onChange={(e) => setReason(e.target.value)} /></Field>
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={go}>{say("tk.esc.go")}</button>
      </div>
    </section></Card>
  );
}
