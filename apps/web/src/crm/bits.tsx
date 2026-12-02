import { CRM_MAX_FILS, type CrmEvent, type CrmRecordKind }
  from "../api/contract";
import { fils } from "@payroll/engine";
import { useId, useState, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { Avatar, Card, SectionHeader, StatTile, StatusChip }
  from "../ui/kit";
import { Empty as SharedEmpty, PageHead } from "../ui/templates";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import b from "../ui/button.module.css";
import { activitiesOf, attachmentsOf, eventsOf } from "./world";
import { useCrm, type Crm } from "./useCrm";
import type { WordKey } from "./words";
import s from "./crm.module.css";

/** An amount (whole fils): always through <Money/>, so Hide amounts
 * and the IT manager's mask apply. */
export function Amt(p: { n: number }) {
  return <Money value={fils(BigInt(p.n))} size="sm" />;
}

/**
 * "1,250.50" or "AED 1250" to whole fils; null when it is not a plain
 * amount (letters, a third decimal, a minus, above the ceiling).
 */
export function parseAmount(text: string): number | null {
  const t = text.replace(/^\s*AED\s*/i, "").replace(/[,\s]/g, "");
  const m = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(t);
  if (m === null) return null;
  const n = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(n) && n <= CRM_MAX_FILS ? n : null;
}

/** An amount field. While amounts are hidden (the switch, or the IT
 * manager) it shows the mask and cannot be edited. */
export function AmountInput(p: { label: string; value: string;
  onChange: (v: string) => void; placeholder?: string }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <label className={s.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value} readOnly={hidden}
        inputMode="decimal" dir="ltr"
        {...(hidden || p.placeholder === undefined ? {}
          : { placeholder: p.placeholder })}
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

export function Page(p: { title: string; children: ReactNode;
  actions?: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} actions={p.actions} />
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

/** The kit's designed empty state inside a crm section. The shared
 * template draws a soft shadow; `.emptyHost` makes it a hairline. */
export function Empty(p: { text: string }) {
  return (
    <div className={s.emptyHost}>
      <SharedEmpty compact art="inbox" title={p.text} />
    </div>
  );
}

/**
 * A titled block on a kit card: the title row, then the body. Pass
 * `informational` when the body holds no control (an empty state, a
 * read-only figure), so the dead-click check does not expect one.
 */
export function Panel(p: { title: string; children: ReactNode;
  count?: ReactNode; sub?: ReactNode; action?: ReactNode;
  informational?: boolean }) {
  const id = useId();
  return (
    <Card as="section" labelledBy={id} pad="md"
      informational={p.informational === true}>
      <SectionHeader level={3} id={id} title={p.title}
        {...(p.count === undefined ? {} : { count: p.count })}
        {...(p.sub === undefined ? {} : { sub: p.sub })}
        {...(p.action === undefined ? {} : { action: p.action })} />
      {p.children}
    </Card>
  );
}

/** Headline figures, read only: flat kit tiles in a row (2 by 2 on a
 * phone). Pass <Amt/> for money so Hide amounts masks it. */
export function Figures(p: { items: { key: string; label: ReactNode;
  value: ReactNode }[] }) {
  return (
    <div className={s.figures}>
      {p.items.map((t) => (
        <StatTile key={t.key} flat label={t.label} value={t.value} />))}
    </div>
  );
}

/** A stage kind as a kit status: open is info, won positive, lost
 * critical. The word is the stage's own name. */
export function kindTone(kind: string): "info" | "positive"
  | "critical" {
  return kind === "won" ? "positive" : kind === "lost" ? "critical"
    : "info";
}

/** A person as a kit avatar, beside their name (decorative). */
export function Face(p: { id: string; name: string }) {
  return <Avatar id={p.id} name={p.name} size={32} />;
}


type Tab = [WordKey | "vocab:leads" | "vocab:quotes" | "vocab:renewals",
  string[]];
const TABS: Tab[] = [
  ["core.tab.home", []], ["vocab:leads", ["leads"]],
  ["core.tab.contacts", ["contacts"]],
  ["core.tab.companies", ["companies"]],
  ["core.tab.pipeline", ["pipeline"]],
  ["core.tab.activities", ["activities"]],
  ["vocab:quotes", ["quotes"]], ["vocab:renewals", ["renewals"]],
  ["core.tab.nudges", ["nudges"]], ["core.tab.reports", ["reports"]],
];

/** The module's tab bar; `at` is the first path part of the page. */
export function Tabs(p: { at: string }) {
  const crm = useCrm();
  const at = p.at === "opportunities" ? "pipeline" : p.at;
  const name = (k: Tab[0]): string => k.startsWith("vocab:")
    ? crm.word(k.slice(6) as "leads", false) : crm.say(k as WordKey);
  return (
    <nav aria-label={crm.say("core.tab.label")}>
      <ul className={s.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("crm", ...rest)}
              aria-current={(rest[0] ?? "") === at ? "page" : undefined}>
              {name(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** A stage's name, marked by its kind (open, won, lost). */
export function StagePill(p: { id: string }) {
  const crm = useCrm();
  const st = crm.stage(p.id);
  return <StatusChip tone={kindTone(st?.kind ?? "open")}>
    {st === undefined ? p.id : crm.label(st.label)}</StatusChip>;
}

const EVENT_KINDS = ["created", "edited", "state", "converted",
  "moved", "won", "lost", "activity", "done", "reopened", "attached",
  "detached", "note", "submitted", "signed-off", "declined",
  "taken-back", "sent", "accepted", "rejected", "revised", "nudged",
  "renewal-started", "renewed", "renewal-lost"];

/** One timeline line in the page's language. */
export function eventLine(crm: Crm, e: CrmEvent): string {
  const { say, tpl } = crm;
  if (!EVENT_KINDS.includes(e.kind)) {
    return say("core.ev.other", { x: e.text });
  }
  let x = e.text;
  if (e.kind === "moved" || e.kind === "won") {
    const st = crm.stage(e.text);
    x = st === undefined ? e.text : crm.label(st.label);
  } else if (e.kind === "lost") {
    const r = tpl.lostReasons.find((y) => y.id === e.text);
    x = r === undefined ? e.text : crm.label(r.label);
  } else if (e.kind === "state") {
    const st = e.text.split(":")[0] ?? "";
    x = LEAD_STATES.includes(st) ? say(`core.lstate.${st}` as WordKey)
      : e.text;
  }
  const key = e.kind === "converted" && e.recordKind === "quote"
    ? "core.ev.converted-quote" : `core.ev.${e.kind}`;
  return say(key as WordKey, { x });
}

const LEAD_STATES = ["new", "working", "qualified", "disqualified",
  "converted"];

/** The dated timeline of a record, newest first, with an add-note box. */
export function TimelinePanel(p: { kind: CrmRecordKind; id: string }) {
  const crm = useCrm();
  const { say, w } = crm;
  const [text, setText] = useState("");
  const events = eventsOf(w, p.kind, p.id);
  const seen = new Set(events.filter((e) => e.kind === "activity")
    .map((e) => `${e.on}|${e.text}`));
  const rows = [
    ...events.map((e) => ({ id: e.id, on: e.on, by: e.by,
      text: eventLine(crm, e) })),
    ...activitiesOf(w, p.kind, p.id).filter((a) =>
      !seen.has(`${a.on}|${a.subject}`)).map((a) => ({ id: a.id,
      on: a.on, by: a.by, text: say("core.ev.activity", { x: a.subject }),
    })),
  ].sort((x, y) => x.on === y.on ? (x.id < y.id ? 1 : -1)
    : (x.on < y.on ? 1 : -1));
  const add = (): void => {
    if (text.trim() === "") return;
    crm.act({ type: "crm-note", recordKind: p.kind, recordId: p.id,
      text, by: crm.me, on: crm.today });
    setText("");
  };
  return (
    <Card as="section" container className={s.panel}
      ariaLabel={say("core.tl.title")}>
      <SectionHeader level={2} title={say("core.tl.title")} />
      {rows.length === 0 ? <Empty text={say("core.tl.empty")} /> : (
        <ul className={s.list}>
          {rows.map((r) => (
            <li key={r.id} className={s.item}>
              <span className={s.itemMain}>
                <span>{r.text}</span>
                <span className={s.when}>{crm.day(r.on)}
                  {r.by === "" ? "" : ` · ${crm.who(r.by)}`}</span>
              </span>
            </li>))}
        </ul>)}
      {crm.canWork ? (
        <div className={s.form}>
          <Field label={say("core.tl.note")}>
            <textarea value={text} maxLength={400}
              onChange={(e) => setText(e.target.value)} /></Field>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={text.trim() === ""} onClick={add}>
              {say("core.tl.add")}</button>
          </div>
        </div>) : null}
    </Card>
  );
}

/** Files named on a record: the client's own checklist kinds. */
export function AttachmentsPanel(p: { kind: CrmRecordKind; id: string }) {
  const crm = useCrm();
  const { say, w, tpl } = crm;
  const [kind, setKind] = useState(tpl.attachmentKinds[0]?.id ?? "");
  const [name, setName] = useState("");
  const rows = attachmentsOf(w, p.kind, p.id);
  const mine = new Set(crm.state.crm.attachments.map((x) => x.id));
  const kindName = (id: string): string => {
    const k = tpl.attachmentKinds.find((x) => x.id === id);
    return k === undefined ? id : crm.label(k.label);
  };
  const add = (): void => {
    if (name.trim() === "" || kind === "") return;
    crm.act({ type: "crm-attach", recordKind: p.kind, recordId: p.id,
      kind, name, by: crm.me, on: crm.today });
    setName("");
  };
  return (
    <Card as="section" container className={s.panel}
      ariaLabel={say("core.att.title")}>
      <SectionHeader level={2} title={say("core.att.title")} />
      {rows.length === 0 ? <Empty text={say("core.att.empty")} /> : (
        <ul className={s.list}>
          {rows.map((a) => (
            <li key={a.id} className={s.item}>
              <span className={s.itemMain}>
                <span>{a.name}</span>
                <span className={s.when}>{kindName(a.kind)} · {crm.day(a.on)}
                  {` · ${crm.who(a.by)}`}</span>
              </span>
              {crm.canWork && mine.has(a.id) ? (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={say("core.att.removeAria", { name: a.name })}
                  onClick={() => crm.act({ type: "crm-detach", id: a.id,
                    by: crm.me, on: crm.today })}>
                  {say("core.att.remove")}</button>) : null}
            </li>))}
        </ul>)}
      {crm.canWork && tpl.attachmentKinds.length > 0 ? (
        <div className={s.form}>
          <div className={s.grid2}>
            <Field label={say("core.att.kind")}>
              <select value={kind}
                onChange={(e) => setKind(e.target.value)}>
                {tpl.attachmentKinds.map((k) => (
                  <option key={k.id} value={k.id}>{crm.label(k.label)}
                  </option>))}
              </select></Field>
            <Field label={say("core.att.name")}>
              <input value={name} maxLength={160}
                onChange={(e) => setName(e.target.value)} /></Field>
          </div>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={name.trim() === ""} onClick={add}>
              {say("core.att.add")}</button>
          </div>
        </div>) : null}
    </Card>
  );
}

/** A record's activities: add one, mark one done or open it again. */
export function ActivitiesPanel(p: { kind: CrmRecordKind; id: string }) {
  const crm = useCrm();
  const { say, w, tpl, today } = crm;
  const [type, setType] = useState(tpl.activityTypes[0]?.id ?? "");
  const [subject, setSubject] = useState("");
  const [due, setDue] = useState("");
  const rows = activitiesOf(w, p.kind, p.id);
  const add = (): void => {
    const t = tpl.activityTypes.find((x) => x.id === type);
    if (t === undefined || subject.trim() === "") return;
    crm.act({ type: "crm-activity-add", activity: { type: t.id,
      kind: t.kind, subject, note: "", recordKind: p.kind, recordId: p.id,
      owner: crm.me, due: due === "" ? null : due }, by: crm.me,
    on: today });
    setSubject("");
    setDue("");
  };
  return (
    <Card as="section" container className={s.panel}
      ariaLabel={say("core.act.title")}>
      <SectionHeader level={2} title={say("core.act.title")} />
      {rows.length === 0 ? <Empty text={say("core.act.empty")} /> : (
        <ul className={s.list}>
          {rows.map((a) => {
            const late = a.doneOn === null && a.due !== null &&
              a.due < today;
            return (
              <li key={a.id} className={s.item}>
                <span className={s.itemMain}>
                  <span>{a.subject}</span>
                  <span className={s.when}>
                    {a.doneOn !== null
                      ? say("core.act.doneOn", { day: crm.day(a.doneOn) })
                      : a.due === null ? say("core.act.noDue")
                        : say("core.act.dueOn", { day: crm.day(a.due) })}
                    {` · ${crm.who(a.owner)}`}
                    {late ? <span className={s.late}>
                      {` · ${say("core.act.overdue")}`}</span> : null}
                  </span>
                </span>
                {crm.canWork ? (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => crm.act({ type: a.doneOn === null
                      ? "crm-activity-done" : "crm-activity-reopen",
                    id: a.id, by: crm.me, on: today })}>
                    {say(a.doneOn === null ? "core.act.done"
                      : "core.act.reopen")}</button>) : null}
              </li>);
          })}
        </ul>)}
      {crm.canWork && tpl.activityTypes.length > 0 ? (
        <div className={s.form}>
          <div className={s.grid2}>
            <Field label={say("core.act.type")}>
              <select value={type}
                onChange={(e) => setType(e.target.value)}>
                {tpl.activityTypes.map((t) => (
                  <option key={t.id} value={t.id}>{crm.label(t.label)}
                  </option>))}
              </select></Field>
            <Field label={say("core.act.due")}>
              <input type="date" value={due}
                onChange={(e) => setDue(e.target.value)} /></Field>
          </div>
          <Field label={say("core.act.subject")}>
            <input value={subject} maxLength={160}
              onChange={(e) => setSubject(e.target.value)} /></Field>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={subject.trim() === ""} onClick={add}>
              {say("core.act.add")}</button>
          </div>
        </div>) : null}
    </Card>
  );
}
