import { Explainable } from "../components/explain";
import type { Kind, Priority } from "./model";
import { pickAssignee, readMail, routePriority, routeQueue, type Mail }
  from "./rules";
import { mailExplain } from "./ticket-explain";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { queueOf, ticketByRef } from "./world";
import s from "./helpdesk.module.css";
import { Card } from "../ui/kit";

function whyText(desk: Desk, why: string): string {
  return why.startsWith("word:")
    ? desk.say("intake.pv.word", { w: why.slice(5) })
    : desk.say(why === "chosen" ? "intake.pv.chosen" : "intake.pv.default");
}

/** What the rules will do with a new ticket, one line each. */
export function routeLines(desk: Desk, kind: Kind, text: string,
  qSel: string, pSel: string): string[] {
  const { say } = desk;
  const r = qSel === "" ? routeQueue(text, kind, desk.w.queues)
    : { queueId: qSel, why: "chosen" };
  const q = r === null ? undefined : queueOf(desk.w, r.queueId);
  if (q === undefined) return [say("intake.pv.noqueue")];
  const pr: { priority: Priority; why: string } = pSel === ""
    ? routePriority(text) : { priority: pSel as Priority, why: "chosen" };
  const to = pickAssignee(q, desk.w.tickets);
  const mode = say(`intake.auto.${q.auto}` as WordKey);
  return [
    say("intake.pv.queue", { queue: q.name[desk.lang],
      why: whyText(desk, r?.why ?? "default") }),
    say("intake.pv.priority", { priority: say(`core.pr.${pr.priority}` as
      WordKey), why: whyText(desk, pr.why) }),
    to === null ? say("intake.pv.nobody", { mode })
      : say("intake.pv.who", { who: desk.who(to), mode }),
  ];
}

/** The live preview for a ticket typed in. */
export function TicketPreview(p: { desk: Desk; kind: Kind; subject: string;
  body: string; qSel: string; pSel: string }) {
  const { desk } = p;
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={desk.say("intake.pv.title")}>
      <h2 className={s.h2}>{desk.say("intake.pv.title")}</h2>
      <ul className={s.steps}>
        {routeLines(desk, p.kind, `${p.subject} ${p.body}`, p.qSel, p.pSel)
          .map((l) => <li key={l}>{l}</li>)}
      </ul>
    </section></Card>
  );
}

/** What a pasted e-mail will do, in words: used by the preview and by
 * the submit step, so they always agree. */
export function mailPlan(desk: Desk, m: Mail): { kind: "join" | "new" |
  "ignored"; ref: string; lines: string[]; head: string } {
  const { say } = desk;
  const v = readMail(m);
  if (v.kind === "ignored") return { kind: "ignored", ref: "", lines: [],
    head: say(`intake.pv.ig.${v.why}` as WordKey) };
  const text = `${m.subject} ${m.body}`;
  if (v.kind === "reply") {
    const t = ticketByRef(desk.w, v.ref);
    if (t !== undefined && t.status !== "closed") {
      return { kind: "join", ref: v.ref, lines: [],
        head: say("intake.pv.join", { ref: v.ref }) };
    }
    return { kind: "new", ref: "", lines: routeLines(desk, "customer",
      text, "", ""), head: say(t === undefined ? "intake.pv.unknown"
      : "intake.pv.closed", { ref: v.ref }) };
  }
  return { kind: "new", ref: "", lines: routeLines(desk, "customer", text,
    "", ""), head: say("intake.pv.new") };
}

/** The e-mail preview, inside the "How the desk reads this e-mail"
 * drawer. */
export function MailPreview(p: { desk: Desk; mail: Mail }) {
  const { desk, mail } = p;
  const plan = mailPlan(desk, mail);
  const v = readMail(mail);
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={desk.say("intake.pv.title")}>
      <h2 className={s.h2}>{desk.say("intake.pv.title")}</h2>
      <p role="status"><strong>{plan.head}</strong></p>
      {plan.lines.length === 0 ? null : <ul className={s.steps}>
        {plan.lines.map((l) => <li key={l}>{l}</li>)}</ul>}
      <p>
        <Explainable explanation={mailExplain(desk, mail, v, plan.head,
          plan.lines)}>
          <span>{desk.say("intake.ex.open")}</span></Explainable>
      </p>
    </section></Card>
  );
}
