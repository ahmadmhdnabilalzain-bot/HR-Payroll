import { useState } from "react";
import type { CrmField, CrmLead, CrmValues } from "../api/contract";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import { RowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, AmountInput, AttachmentsPanel, ActivitiesPanel, Page, Tabs,
  TimelinePanel, Face, parseAmount } from "./bits";
import { mayEdit } from "./access";
import { crmHref, emailOk, phoneOk, Problems, Row } from "./leads-bits";
import type { Crm } from "./useCrm";
import type { WordKey } from "./words";
import s from "./crm-leads.module.css";

const STATES = ["new", "working", "qualified", "disqualified",
  "converted"] as const;
const stateKey = (st: string): WordKey => `lead.st.${st}` as WordKey;

/** A lead's state as a kit status tone (the word is still the state). */
const STATE_TONE: Record<string, KitTone> = { new: "info",
  working: "attention", qualified: "positive", disqualified: "neutral",
  converted: "accent" };

const leadFields = (crm: Crm): CrmField[] =>
  crm.tpl.fields.filter((f) => f.appliesTo !== "opportunity");

/** The text a custom value shows as (money through Amt elsewhere). */
const asText = (v: string | number | undefined, f: CrmField): string => {
  if (v === undefined) return "";
  return f.type === "money" && typeof v === "number"
    ? (v / 100).toFixed(2) : String(v);
};

/** `#/crm/leads`: every lead, with filters, search and counts by state. */
export function LeadList(p: { crm: Crm }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const [st, setSt] = useState("");
  const [src, setSrc] = useState("");
  const [own, setOwn] = useState("");
  const [q, setQ] = useState("");
  const all = crm.w.leads;
  const owners = [...new Set(all.map((x) => x.owner))];
  const text = q.trim().toLowerCase();
  const shown = all.filter((x) => (st === "" || x.state === st)
    && (src === "" || x.source === src) && (own === "" || x.owner === own)
    && (text === "" || `${x.name} ${x.contactName} ${x.email}`
      .toLowerCase().includes(text)));
  const count = (k: string): number =>
    all.filter((x) => x.state === k).length;
  const srcWord = (id: string): string => {
    const f = tpl.leadSources.find((x) => x.id === id);
    return f === undefined ? id : crm.label(f.label);
  };
  return (
    <Page title={crm.word("leads")}>
      <Tabs at="leads" />
      <p className={s.muted}>{say("lead.intro")}</p>
      {crm.canWork && (
        <div className={s.actions}>
          <a className={`${b.btn} ${b.primary}`} href={crmHref("leads", "new")}>
            {say("lead.new", { thing: crm.word("lead") })}</a>
        </div>)}
      <ul className={s.chips} aria-label={say("lead.counts")}>
        <li><button type="button" className={s.chip}
          aria-pressed={st === ""} onClick={() => setSt("")}>
          {say("lead.all")} {all.length}</button></li>
        {STATES.map((k) => (
          <li key={k}><button type="button" className={s.chip}
            aria-pressed={st === k} onClick={() => setSt(k)}>
            {say(stateKey(k))} {count(k)}</button></li>))}
      </ul>
      <div className={s.bar}>
        <label className={s.field}>{say("lead.search")}
          <input type="search" value={q}
            onChange={(e) => setQ(e.target.value)} /></label>
        <label className={s.field}>{say("lead.source")}
          <select value={src} onChange={(e) => setSrc(e.target.value)}>
            <option value="">{say("lead.all")}</option>
            {tpl.leadSources.map((x) => (
              <option key={x.id} value={x.id}>{crm.label(x.label)}</option>
            ))}</select></label>
        <label className={s.field}>{say("lead.owner")}
          <select value={own} onChange={(e) => setOwn(e.target.value)}>
            <option value="">{say("lead.all")}</option>
            {owners.map((o) => (
              <option key={o} value={o}>{crm.who(o)}</option>))}</select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className={s.note}>{all.length === 0 ? say("lead.empty")
          : say("lead.noMatch")}</p>) : (
        <Card as="section" pad="none" ariaLabel={crm.word("leads")}>
        <ul className={s.rows}>
          {shown.map((x) => (
            <li key={x.id}>
              <RowLink href={crmHref("leads", x.id)} className={s.row}>
                <Face id={x.id} name={x.contactName === ""
                  ? x.name : x.contactName} />
                <span className={s.rowMain}>
                  <strong>{x.name}</strong>
                  <span className={s.muted}>{x.contactName === ""
                    ? say("lead.noContact") : x.contactName}</span>
                  <span className={s.muted}>{srcWord(x.source)}
                    {" · "}{crm.who(x.owner)}{" · "}{crm.day(x.on)}</span>
                </span>
                <StatusChip tone={STATE_TONE[x.state] ?? "neutral"}>
                  {say(stateKey(x.state))}</StatusChip>
              </RowLink>
            </li>))}
        </ul>
        </Card>)}
    </Page>
  );
}

/** One custom field as an input, by its type. */
function FieldInput(p: { crm: Crm; f: CrmField; value: string;
  onChange: (v: string) => void }) {
  const { crm, f, value } = p;
  const name = crm.label(f.label) + (f.required ? " *" : "");
  if (f.type === "money") {
    return <AmountInput label={name} value={value}
      onChange={p.onChange} />;
  }
  if (f.type === "choice") {
    return (
      <label className={s.field}>{name}
        <select value={value} aria-required={f.required}
          onChange={(e) => p.onChange(e.target.value)}>
          <option value="">{crm.say("lead.choose")}</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>{crm.label(o.label)}
            </option>))}</select></label>);
  }
  return (
    <label className={s.field}>{name}
      <input value={value} aria-required={f.required}
        type={f.type === "date" ? "date" : "text"}
        inputMode={f.type === "number" ? "decimal" : undefined}
        dir={f.type === "number" ? "ltr" : undefined}
        onChange={(e) => p.onChange(e.target.value)} /></label>);
}

interface Draft { name: string; contactName: string; email: string;
  phone: string; source: string; offerType: string; note: string }

/** `#/crm/leads/new` and `#/crm/leads/<id>/edit`: add or change a lead. */
export function LeadForm(p: { crm: Crm; id?: string }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const toast = useToast();
  const old: CrmLead | undefined = p.id === undefined ? undefined
    : crm.w.leads.find((x) => x.id === p.id);
  const fields = leadFields(crm);
  const [f, setF] = useState<Draft>({ name: old?.name ?? "",
    contactName: old?.contactName ?? "", email: old?.email ?? "",
    phone: old?.phone ?? "",
    source: old?.source ?? tpl.leadSources[0]?.id ?? "",
    offerType: old?.offerType ?? tpl.offerTypes[0]?.id ?? "",
    note: old?.note ?? "" });
  const [vals, setVals] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((x) => [x.key,
      asText(old?.values[x.key], x)])));
  const [tried, setTried] = useState(false);
  const back = p.id === undefined ? crmHref("leads")
    : crmHref("leads", p.id);
  const title = old === undefined && p.id !== undefined
    ? crm.word("leads")
    : say(p.id === undefined ? "lead.newTitle" : "lead.editTitle",
      { thing: crm.word("lead") });
  const mine = old === undefined || mayEdit(crm.access, crm.me, old.owner);
  if (!crm.canWork || !mine || (p.id !== undefined && old === undefined) ||
    old?.state === "converted") {
    return (
      <Page title={title}><Tabs at="leads" />
        <p className={s.note}>{say(old?.state === "converted"
          ? "lead.locked" : p.id !== undefined ? "lead.gone"
          : "lead.noWork")}</p>
        <a href={crmHref("leads")}>{say("lead.back",
          { things: crm.word("leads") })}</a>
      </Page>);
  }
  const problems: string[] = [];
  if (f.name.trim() === "") problems.push(say("lead.errName"));
  if (!emailOk(f.email.trim())) problems.push(say("lead.errEmail"));
  if (!phoneOk(f.phone.trim())) problems.push(say("lead.errPhone"));
  if (f.source === "") problems.push(say("lead.errSource"));
  const values: CrmValues = {};
  for (const x of fields) {
    const raw = (vals[x.key] ?? "").trim();
    const name = crm.label(x.label);
    if (raw === "") {
      if (x.required) problems.push(say("lead.errReq", { field: name }));
      continue;
    }
    if (x.type === "money") {
      const n = parseAmount(raw);
      if (n === null) problems.push(say("lead.errMoney", { field: name }));
      else values[x.key] = n;
    } else if (x.type === "number") {
      const n = Number(raw);
      if (!Number.isSafeInteger(n) || n < 0) {
        problems.push(say("lead.errNumber", { field: name }));
      } else values[x.key] = n;
    } else if (x.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      problems.push(say("lead.errDate", { field: name }));
    } else values[x.key] = raw;
  }
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    crm.act({ type: "crm-lead-save", lead: { id: p.id ?? "",
      name: f.name.trim(), contactName: f.contactName.trim(),
      email: f.email.trim(), phone: f.phone.trim(), source: f.source,
      offerType: f.offerType, values, note: f.note.trim() },
    by: crm.me, on: crm.today });
    toast.show(say("lead.saved"));
    if (p.id === undefined) navigate("crm" as never, "leads");
    else navigate("crm" as never, "leads", p.id);
  };
  const set = (k: keyof Draft) => (v: string): void =>
    setF({ ...f, [k]: v });
  return (
    <Page title={title}>
      <Tabs at="leads" />
      <form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <label className={s.field}>{say("lead.name")} *
          <input value={f.name} aria-required
            onChange={(e) => set("name")(e.target.value)} /></label>
        <label className={s.field}>{say("lead.contactName")}
          <input value={f.contactName}
            onChange={(e) => set("contactName")(e.target.value)} /></label>
        <label className={s.field}>{say("lead.email")}
          <input value={f.email} type="email" dir="ltr"
            onChange={(e) => set("email")(e.target.value)} /></label>
        <label className={s.field}>{say("lead.phone")}
          <input value={f.phone} type="tel" dir="ltr"
            onChange={(e) => set("phone")(e.target.value)} /></label>
        <label className={s.field}>{say("lead.source")} *
          <select value={f.source}
            onChange={(e) => set("source")(e.target.value)}>
            {tpl.leadSources.map((x) => (
              <option key={x.id} value={x.id}>{crm.label(x.label)}</option>
            ))}</select></label>
        <label className={s.field}>{say("lead.offer")}
          <select value={f.offerType}
            onChange={(e) => set("offerType")(e.target.value)}>
            {tpl.offerTypes.map((x) => (
              <option key={x.id} value={x.id}>{crm.label(x.label)}</option>
            ))}</select></label>
        {fields.map((x) => (
          <FieldInput key={x.key} crm={crm} f={x}
            value={vals[x.key] ?? ""}
            onChange={(v) => setVals({ ...vals, [x.key]: v })} />))}
        <label className={s.field}>{say("lead.note")}
          <textarea value={f.note}
            onChange={(e) => set("note")(e.target.value)} /></label>
        <Problems tried={tried} list={problems} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("lead.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={back}>
            {say("lead.cancel")}</a>
        </div>
      </form>
    </Page>
  );
}

/** One custom value as read-only text or an amount. */
function ValueRow(p: { crm: Crm; f: CrmField; v: string | number }) {
  const { crm, f, v } = p;
  const name = crm.label(f.label);
  if (f.type === "money" && typeof v === "number") {
    return <Row label={name}><Amt n={v} /></Row>;
  }
  if (f.type === "choice") {
    const o = f.options.find((x) => x.value === v);
    return <Row label={name}>{o === undefined ? String(v)
      : crm.label(o.label)}</Row>;
  }
  return <Row label={name}>{f.type === "date" ? crm.day(String(v))
    : String(v)}</Row>;
}

/** `#/crm/leads/<id>`: one lead, its state, conversion and history. */
export function LeadPage(p: { crm: Crm; id: string }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [conv, setConv] = useState(false);
  const [cName, setCName] = useState("");
  const [cValue, setCValue] = useState("");
  const [cClose, setCClose] = useState("");
  const [tried, setTried] = useState(false);
  const x = crm.w.leads.find((l) => l.id === p.id);
  if (x === undefined) {
    return <Page title={crm.word("leads")}><Tabs at="leads" />
      <p className={s.note}>{say("lead.gone")}</p>
      <a href={crmHref("leads")}>{say("lead.back",
        { things: crm.word("leads") })}</a></Page>;
  }
  const open = x.state !== "converted";
  const work = crm.canWork && open &&
    mayEdit(crm.access, crm.me, x.owner);
  const find = <T extends { id: string; label: { en: string; ar: string } }>(
    xs: T[], id: string): string => {
    const m = xs.find((y) => y.id === id);
    return m === undefined ? id : crm.label(m.label);
  };
  const setState = (state: "working" | "qualified" | "disqualified"):
  void => {
    if (state === "disqualified" && reason === "") {
      setTried(true);
      return;
    }
    crm.act({ type: "crm-lead-state", id: x.id, state,
      reason: state === "disqualified" ? reason : "", by: crm.me,
      on: crm.today });
    setTried(false);
    toast.show(say("lead.stateDone", { state: say(stateKey(state)) }));
  };
  const cVal = parseAmount(cValue);
  const convProblems = [cName.trim() === "" ? say("lead.errConvName") : "",
    cVal === null ? say("lead.errConvValue") : "",
    cClose === "" ? say("lead.errConvDate") : ""]
    .filter((m) => m !== "");
  const convert = (): void => {
    setTried(true);
    if (convProblems.length > 0 || cVal === null) return;
    crm.act({ type: "crm-lead-convert", id: x.id, oppName: cName.trim(),
      value: cVal, closeBy: cClose, by: crm.me, on: crm.today });
    toast.show(say("lead.converted"));
    setConv(false);
    setTried(false);
  };
  const company = x.companyId === null ? undefined
    : crm.w.companies.find((c) => c.id === x.companyId);
  const contact = x.contactId === null ? undefined
    : crm.w.contacts.find((c) => c.id === x.contactId);
  const shownFields = leadFields(crm).filter((f) =>
    x.values[f.key] !== undefined);
  return (
    <Page title={x.name}>
      <Tabs at="leads" />
      <p className={s.muted}>
        <a href={crmHref("leads")}>{say("lead.back",
          { things: crm.word("leads") })}</a></p>
      <div className={s.actions}>
        <span className={s.status} data-state={x.state}>
          {say(stateKey(x.state))}</span>
        {work && (
          <a className={`${b.btn} ${b.secondary}`}
            href={crmHref("leads", x.id, "edit")}>{say("lead.edit")}</a>)}
      </div>
      <dl className={s.dl}>
        <Row label={say("lead.contactName")}>{x.contactName}</Row>
        <Row label={say("lead.email")}>{x.email}</Row>
        <Row label={say("lead.phone")}>{x.phone}</Row>
        <Row label={say("lead.source")}>
          {find(tpl.leadSources, x.source)}</Row>
        <Row label={say("lead.offer")}>
          {find(tpl.offerTypes, x.offerType)}</Row>
        <Row label={say("lead.owner")}>{crm.who(x.owner)}</Row>
        <Row label={say("lead.created")}>{crm.day(x.on)}</Row>
        {x.reason !== "" && (
          <Row label={say("lead.reason")}>
            {find(tpl.lostReasons, x.reason)}</Row>)}
        {shownFields.map((f) => (
          <ValueRow key={f.key} crm={crm} f={f} v={x.values[f.key]!} />))}
        <Row label={say("lead.note")}>{x.note}</Row>
      </dl>
      {!open && (
        <section aria-label={say("lead.linked")}>
          <h2 className={s.h2}>{say("lead.linked")}</h2>
          <ul className={s.links}>
            {company !== undefined && <li><a href={crmHref("companies",
              company.id)}>{say("lead.company")}: {company.name}</a></li>}
            {contact !== undefined && <li><a href={crmHref("contacts",
              contact.id)}>{say("lead.contact")}: {contact.name}</a></li>}
            {x.oppId !== null && <li><a href={crmHref("opportunities",
              x.oppId)}>{say("lead.openOpp",
              { thing: crm.word("opportunity") })}</a></li>}
          </ul>
        </section>)}
      {work && (
        <section aria-label={say("lead.moveTitle")}>
          <h2 className={s.h2}>{say("lead.moveTitle")}</h2>
          <div className={s.actions}>
            {x.state !== "working" && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setState("working")}>
                {say("lead.markWorking")}</button>)}
            {x.state !== "qualified" && x.state !== "disqualified" && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setState("qualified")}>
                {say("lead.markQualified")}</button>)}
          </div>
          {x.state !== "disqualified" && (
            <div className={s.box}>
              <label className={s.field}>{say("lead.reasonPick")}
                <select value={reason}
                  onChange={(e) => setReason(e.target.value)}>
                  <option value="">{say("lead.choose")}</option>
                  {tpl.lostReasons.map((r) => (
                    <option key={r.id} value={r.id}>{crm.label(r.label)}
                    </option>))}</select></label>
              {tried && reason === "" && !conv && (
                <p className={s.note} role="alert">
                  {say("lead.errReason")}</p>)}
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setState("disqualified")}>
                  {say("lead.disqualify")}</button>
              </div>
            </div>)}
          {x.state !== "disqualified" && !conv && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => { setCName(x.name); setConv(true); }}>
                {say("lead.convert", { thing: crm.word("opportunity") })}
              </button>
            </div>)}
          {conv && (
            <form className={s.box} noValidate onSubmit={(e) => {
              e.preventDefault(); convert(); }}>
              <h3 className={s.h2}>{say("lead.convert",
                { thing: crm.word("opportunity") })}</h3>
              <label className={s.field}>{say("lead.convName")}
                <input value={cName}
                  onChange={(e) => setCName(e.target.value)} /></label>
              <AmountInput label={say("lead.convValue")} value={cValue}
                onChange={setCValue} />
              <label className={s.field}>{say("lead.convClose")}
                <input type="date" value={cClose}
                  onChange={(e) => setCClose(e.target.value)} /></label>
              <Problems tried={tried} list={convProblems} />
              <div className={s.actions}>
                <button type="submit" className={`${b.btn} ${b.primary}`}>
                  {say("lead.convGo")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => { setConv(false); setTried(false); }}>
                  {say("lead.cancel")}</button>
              </div>
            </form>)}
        </section>)}
      <TimelinePanel kind="lead" id={x.id} />
      <AttachmentsPanel kind="lead" id={x.id} />
      <ActivitiesPanel kind="lead" id={x.id} />
    </Page>
  );
}
