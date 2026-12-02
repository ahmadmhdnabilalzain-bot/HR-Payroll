import { useState } from "react";
import { isoValid } from "@payroll/engine/crm";
import type { CrmActivity, CrmRecordKind } from "../api/contract";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Empty, Face, Page } from "./bits";
import { Card, StatusChip } from "../ui/kit";
import { crmHref } from "./pipe-util";
import type { Crm } from "./useCrm";
import s from "./crm-pipeline.module.css";

const KINDS: CrmRecordKind[] = ["lead", "contact", "company",
  "opportunity", "quote", "renewal"];
const SECTION: Record<CrmRecordKind, string> = { lead: "leads",
  contact: "contacts", company: "companies", opportunity: "opportunities",
  quote: "quotes", renewal: "renewals" };

/** Every record of one kind, as a pick list. */
function recordsOf(crm: Crm, kind: CrmRecordKind):
  { id: string; name: string }[] {
  const w = crm.w;
  switch (kind) {
    case "lead": return w.leads;
    case "contact": return w.contacts;
    case "company": return w.companies;
    case "opportunity": return w.opps;
    case "quote": return w.quotes.map((q) => ({ id: q.id, name: q.ref }));
    default: return w.renewals.map((r) => ({ id: r.id, name:
      w.opps.find((o) => o.id === r.oppId)?.name ?? r.id }));
  }
}

const recordName = (crm: Crm, kind: CrmRecordKind, id: string): string =>
  recordsOf(crm, kind).find((r) => r.id === id)?.name ?? id;

const recordHref = (kind: CrmRecordKind, id: string): string =>
  kind === "renewal" ? crmHref("renewals")
    : crmHref(SECTION[kind], id);

/**
 * A new activity on any record. With `recordKind` and `recordId` given
 * the record is fixed; otherwise the person picks its kind, then it.
 */
export function ActivityForm(p: { crm: Crm; recordKind?: CrmRecordKind;
  recordId?: string; onDone?: () => void }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const toast = useToast();
  const [type, setType] = useState(tpl.activityTypes[0]?.id ?? "");
  const [subject, setSubject] = useState("");
  const [due, setDue] = useState("");
  const [kind, setKind] = useState<CrmRecordKind>(p.recordKind
    ?? "opportunity");
  const [record, setRecord] = useState(p.recordId ?? "");
  const [note, setNote] = useState("");
  const [errs, setErrs] = useState<string[]>([]);
  if (!crm.canWork) return null;
  const fixed = p.recordKind !== undefined && p.recordId !== undefined;
  const submit = (): void => {
    const bad: string[] = [];
    if (subject.trim() === "") bad.push(say("act.errSubject"));
    if (record === "") bad.push(say("act.errRecord"));
    if (due !== "" && !isoValid(due)) bad.push(say("act.errDate"));
    setErrs(bad);
    if (bad.length > 0) return;
    const t = tpl.activityTypes.find((x) => x.id === type);
    crm.act({ type: "crm-activity-add", by: crm.me, on: crm.today,
      activity: { type, kind: t?.kind ?? "task", subject: subject.trim(),
        note: note.trim(), recordKind: kind, recordId: record,
        owner: crm.me, due: due === "" ? null : due } });
    toast.show(say("act.saved"));
    setSubject("");
    setNote("");
    setDue("");
    p.onDone?.();
  };
  return (
    <form className={s.form} noValidate aria-label={say("act.formTitle")}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}>
      <h2 className={s.h2}>{say("act.formTitle")}</h2>
      {errs.length > 0 && (
        <div role="alert">{errs.map((m) => (
          <p key={m} className={s.error}>{m}</p>))}</div>)}
      <div className={s.two}>
        <label className={s.field}>{say("act.type")}
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {tpl.activityTypes.map((t) => (
              <option key={t.id} value={t.id}>{crm.label(t.label)}
              </option>))}
          </select></label>
        <label className={s.field}>{say("act.dueOn")}
          <input type="date" value={due}
            onChange={(e) => setDue(e.target.value)} /></label>
      </div>
      <label className={s.field}>{say("act.subject")}
        <input value={subject}
          onChange={(e) => setSubject(e.target.value)} /></label>
      {!fixed && (
        <div className={s.two}>
          <label className={s.field}>{say("act.recordKind")}
            <select value={kind} onChange={(e) => {
              setKind(e.target.value as CrmRecordKind);
              setRecord("");
            }}>
              {KINDS.map((k) => (
                <option key={k} value={k}>{say(`act.rk.${k}`)}</option>))}
            </select></label>
          <label className={s.field}>{say("act.record")}
            <select value={record}
              onChange={(e) => setRecord(e.target.value)}>
              <option value="">{say("act.pick")}</option>
              {recordsOf(crm, kind).map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>))}
            </select></label>
        </div>)}
      <label className={s.field}>{say("act.note")}
        <textarea value={note}
          onChange={(e) => setNote(e.target.value)} /></label>
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("act.save")}</button>
        {p.onDone !== undefined && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onDone}>{say("act.cancel")}</button>)}
      </div>
    </form>
  );
}

const overdue = (a: CrmActivity, today: string): boolean =>
  a.doneOn === null && a.due !== null && a.due < today;

/** `#/crm/activities`: all activities, with filters and due dates. */
export function ActivityList(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const [mine, setMine] = useState(false);
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [late, setLate] = useState(false);
  const [adding, setAdding] = useState(false);
  const rows = crm.w.activities.filter((a) =>
    (!mine || a.owner === crm.me) && (kind === "" || a.kind === kind)
    && (status === "" || (status === "done") === (a.doneOn !== null))
    && (!late || overdue(a, crm.today)))
    .sort((a, c) => (a.doneOn === null ? 0 : 1) - (c.doneOn === null ? 0 : 1)
      || (a.due ?? "9999-99-99").localeCompare(c.due ?? "9999-99-99")
      || a.id.localeCompare(c.id));
  return (
    <Page title={say("act.title")}
      {...(crm.canWork ? { actions: (
        <button type="button" className={`${b.btn} ${b.primary}`}
          aria-expanded={adding} onClick={() => setAdding(!adding)}>
          {say("act.add")}</button>) } : {})}>
      <div className={s.stack}>
        <p className={s.muted}>{say("act.intro")}</p>
        {!crm.canWork && <p className={s.muted}>{say("act.readOnly")}</p>}
        {adding && <ActivityForm crm={crm}
          onDone={() => setAdding(false)} />}
        <div className={s.bar} role="group"
          aria-label={say("act.filters")}>
          <label className={s.check}><input type="checkbox" checked={mine}
            onChange={(e) => setMine(e.target.checked)} />
            {say("act.mine")}</label>
          <label className={s.field}>{say("act.kind")}
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">{say("act.all")}</option>
              {(["call", "meeting", "task", "note"] as const).map((k) => (
                <option key={k} value={k}>{say(`act.k.${k}`)}</option>))}
            </select></label>
          <label className={s.field}>{say("act.status")}
            <select value={status}
              onChange={(e) => setStatus(e.target.value)}>
              <option value="">{say("act.all")}</option>
              <option value="open">{say("act.open")}</option>
              <option value="done">{say("act.done")}</option>
            </select></label>
          <label className={s.check}><input type="checkbox" checked={late}
            onChange={(e) => setLate(e.target.checked)} />
            {say("act.overdue")}</label>
        </div>
        <p className={s.muted} role="status">{say("act.count",
          { n: rows.length })}</p>
        {rows.length === 0 && <Empty text={say("act.none")} />}
        <Card as="section" pad="none" ariaLabel={say("act.title")}>
        <ul className={s.rows}>
          {rows.map((a) => {
            const isLate = overdue(a, crm.today);
            const today = a.doneOn === null && a.due === crm.today;
            return (
              <li key={a.id} className={s.row}>
                <Face id={a.owner} name={crm.who(a.owner)} />
                <div className={s.rowMain}>
                  <strong>{a.subject}</strong>
                  <span className={s.muted}>{say(`act.k.${a.kind}`)}
                    {" "}{say("act.owner", { name: crm.who(a.owner) })}
                  </span>
                  <span>{a.doneOn !== null ? say("act.doneOn",
                    { date: crm.day(a.doneOn) }) : a.due === null
                    ? <bdi>{say("act.noDue")}</bdi> : say("act.due",
                      { date: crm.day(a.due) })}
                  {isLate && <> <StatusChip tone="attention">
                    {say("act.overdueTag")}</StatusChip></>}
                  {today && <> <StatusChip tone="info">
                    {say("act.todayTag")}</StatusChip></>}</span>
                  <a href={recordHref(a.recordKind, a.recordId)}>
                    {say("act.on", { record: recordName(crm, a.recordKind,
                      a.recordId) })}</a>
                </div>
                {crm.canWork && (
                  <div>
                    <button type="button"
                      className={`${b.btn} ${b.secondary}`}
                      onClick={() => crm.act(a.doneOn === null
                        ? { type: "crm-activity-done", id: a.id,
                          by: crm.me, on: crm.today }
                        : { type: "crm-activity-reopen", id: a.id,
                          by: crm.me, on: crm.today })}>
                      {say(a.doneOn === null ? "act.markDone"
                        : "act.reopen")}<span className="visually-hidden">
                        {", "}{say("act.markFor",
                          { subject: a.subject })}</span></button>
                  </div>)}
              </li>);
          })}
        </ul>
        </Card>
      </div>
    </Page>
  );
}
