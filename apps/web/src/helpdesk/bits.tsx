import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, StatusChip, type KitTone } from "../ui/kit";
import { Empty as TplEmpty, PageHead, type HeaderState }
  from "../ui/templates";
import b from "../ui/button.module.css";
import type { Message, Priority, Status, Ticket } from "./model";
import type { ClockState } from "./sla";
import { useDesk, type Desk } from "./useDesk";
import type { WordKey } from "./words";
import s from "./helpdesk.module.css";

/** `#/helpdesk/<rest>`. */
export const deskHref = (...rest: string[]): string =>
  hrefOf("helpdesk", ...rest);

export function Page(p: { title: string; children: ReactNode;
  actions?: ReactNode; state?: HeaderState }) {
  const { t } = useLocale();
  const desk = useDesk();
  const home = desk.say("core.title");
  const crumbs = [{ label: t("home.crumbHome"), href: "#/" },
    ...(p.title === home ? [] : [{ label: home, href: deskHref() }])];
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} crumbs={crumbs}
        {...(p.state === undefined ? {} : { state: p.state })}
        actions={p.actions} />
      {p.children}
    </div>
  );
}

export function Field(p: { label: string; children: ReactNode;
  hint?: string }) {
  return (
    <label className={s.field}>{p.label}{p.children}
      {p.hint === undefined ? null
        : <span className={s.muted}>{p.hint}</span>}</label>
  );
}

export function Empty(p: { text: string }) {
  return <TplEmpty title={p.text} compact />;
}

type Tab = [WordKey, string[]];
const AGENT_TABS: Tab[] = [["core.tab.home", []],
  ["core.tab.tickets", ["tickets"]], ["core.tab.intake", ["intake"]],
  ["core.tab.articles", ["articles"]], ["core.tab.visits", ["visits"]],
  ["core.tab.reports", ["reports"]], ["core.tab.setup", ["setup"]],
  ["core.tab.my", ["my"]]];

/** The module's tab bar; `at` is the first path part of the page. */
export function Tabs(p: { at: string }) {
  const desk = useDesk();
  const tabs = AGENT_TABS.filter(([, rest]) => {
    const r = rest[0] ?? "";
    if (desk.isRequester) return r === "my" || r === "articles";
    if (r === "setup") return desk.canManage;
    if (r === "intake") return desk.canWork;
    return true;
  });
  return (
    <nav aria-label={desk.say("core.tab.label")}>
      <ul className={s.tabs}>
        {tabs.map(([k, rest]) => (
          <li key={k}>
            <a href={deskHref(...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {desk.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** A ticket's status as a kit chip: the word, with its own mark. */
const STATUS_TONE: Record<Status, KitTone> = { new: "info",
  open: "attention", pending: "neutral", resolved: "positive",
  closed: "neutral" };
const PRIORITY_TONE: Record<Priority, KitTone> = { low: "neutral",
  normal: "info", high: "attention", urgent: "critical" };
const CLOCK_TONE: Record<ClockState, KitTone> = { ok: "positive",
  warning: "attention", breached: "critical", paused: "neutral",
  met: "positive", late: "critical" };

export const StatusPill = (p: { status: Status }) => {
  const { say } = useDesk();
  return <StatusChip tone={STATUS_TONE[p.status]}>
    {say(`core.st.${p.status}` as WordKey)}</StatusChip>;
};

export const PriorityPill = (p: { priority: Priority }) => {
  const { say } = useDesk();
  return <StatusChip tone={PRIORITY_TONE[p.priority]}>
    {say(`core.pr.${p.priority}` as WordKey)}</StatusChip>;
};

/** The ticket's service badge: the worse of its two clocks. */
export function SlaBadge(p: { desk: Desk; t: Ticket }) {
  const c = p.desk.clocks(p.t);
  const k: ClockState = c.badge;
  return <StatusChip tone={CLOCK_TONE[k]}>
    {p.desk.say(`core.sla.${k}` as WordKey)}</StatusChip>;
}

/** Minutes as "2 h 30 min". */
export function span(desk: Desk, m: number): string {
  const h = Math.floor(m / 60), r = m % 60;
  if (h === 0) return desk.say("core.mins", { n: r });
  return r === 0 ? desk.say("core.hours", { n: h })
    : desk.say("core.hoursMins", { h, m: r });
}

/** One thread line in the page's language (system lines are keyed). */
export function lineOf(desk: Desk, m: Message): string {
  if (m.kind !== "system") return m.text;
  const k = `core.sys.${m.key}` as WordKey;
  let x = m.arg;
  if (m.key === "assigned" || m.key === "escalated" || m.key === "task" ||
    m.key === "visit-booked") x = desk.who(m.arg);
  else if (m.key === "queue") x = desk.queueName(m.arg);
  else if (m.key === "priority") {
    x = desk.say(`core.pr.${m.arg}` as WordKey);
  }
  return desk.say(k, { x });
}

/** The demo clock: now, and buttons to move it on (agents only). */
export function DemoClock() {
  const desk = useDesk();
  const { say } = desk;
  const move = (minutes: number): void => desk.act({
    type: "hd-clock-advance", minutes, by: desk.me,
    at: desk.now + minutes });
  return (
    <Card as="section" container pad="sm"
      ariaLabel={say("core.clock.title")}>
      <div className={s.bar}>
      <strong>{say("core.clock.now", { at: desk.at(desk.now) })}</strong>
      {desk.canWork ? <>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => move(60)}>{say("core.clock.hour")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => move(240)}>{say("core.clock.four")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => move(1440)}>{say("core.clock.day")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={desk.state.helpdesk.clockOffset === 0 ||
            desk.state.helpdesk.tickets.some((t) => t.autoLevel > 0)}
          onClick={() => desk.act({ type: "hd-clock-reset", by: desk.me,
            at: desk.now - desk.state.helpdesk.clockOffset })}>
          {say("core.clock.reset")}</button>
        <span className={s.muted}>{say("core.clock.note")}</span>
      </> : null}
      </div>
    </Card>
  );
}
