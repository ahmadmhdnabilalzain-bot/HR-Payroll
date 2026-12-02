import { useState } from "react";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { RowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, AttachmentsPanel, ActivitiesPanel, Page, Tabs,
  TimelinePanel } from "./bits";
import { mayEdit } from "./access";
import { Face } from "./bits";
import { crmHref, emailOk, phoneOk, Problems, Row } from "./leads-bits";
import type { Crm } from "./useCrm";
import s from "./crm-leads.module.css";

const trnOk = (v: string): boolean => v === "" || /^\d{15}$/.test(v);

function Gone(p: { crm: Crm; listKey: "contacts" | "companies" }) {
  const { crm } = p;
  return (
    <Page title={crm.say(p.listKey === "contacts" ? "con.title"
      : "com.title")}>
      <Tabs at="contacts" />
      <p className={s.note}>{crm.say(p.listKey === "contacts" ? "con.gone"
        : "com.gone")}</p>
      <a href={crmHref(p.listKey)}>{crm.say(p.listKey === "contacts"
        ? "con.back" : "com.back")}</a>
    </Page>
  );
}

/** `#/crm/contacts`: the people at companies, with search. */
export function ContactList(p: { crm: Crm }) {
  const { crm } = p;
  const { say, w } = crm;
  const [q, setQ] = useState("");
  const [co, setCo] = useState("");
  const text = q.trim().toLowerCase();
  const nameOf = (id: string | null): string =>
    w.companies.find((c) => c.id === id)?.name ?? "";
  const shown = w.contacts.filter((x) => (co === "" || x.companyId === co)
    && (text === "" || `${x.name} ${x.email} ${x.title} ${nameOf(x.companyId)}`
      .toLowerCase().includes(text)));
  return (
    <Page title={say("con.title")}>
      <Tabs at="contacts" />
      <p className={s.muted}>{say("con.intro")}</p>
      <div className={s.actions}>
        <a className={`${b.btn} ${b.secondary}`}
          href={crmHref("companies")}>{say("con.toCompanies")}</a>
        {crm.canWork && (
          <a className={`${b.btn} ${b.primary}`}
            href={crmHref("contacts", "new")}>{say("con.new")}</a>)}
      </div>
      <div className={s.bar}>
        <label className={s.field}>{say("con.search")}
          <input type="search" value={q}
            onChange={(e) => setQ(e.target.value)} /></label>
        <label className={s.field}>{say("con.company")}
          <select value={co} onChange={(e) => setCo(e.target.value)}>
            <option value="">{say("con.all")}</option>
            {w.companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>))}</select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className={s.note}>{say(w.contacts.length === 0 ? "con.empty"
          : "con.noMatch")}</p>) : (
        <Card as="section" pad="none" ariaLabel={say("con.title")}>
        <ul className={s.rows}>
          {shown.map((x) => (
            <li key={x.id}>
              <RowLink href={crmHref("contacts", x.id)} className={s.row}>
                <Face id={x.id} name={x.name} />
                <span className={s.rowMain}>
                  <strong>{x.name}</strong>
                  <span className={s.muted}>{x.title === "" ? say("con.noTitle")
                    : x.title}{nameOf(x.companyId) === "" ? ""
                    : ` · ${nameOf(x.companyId)}`}</span>
                  <span className={s.muted}>{x.email}
                    {x.email !== "" && x.phone !== "" ? " · " : ""}
                    {x.phone}</span>
                </span>
                <span className={s.muted}>{crm.who(x.owner)}</span>
              </RowLink>
            </li>))}
        </ul>
        </Card>)}
    </Page>
  );
}

/** Add or change a contact (`#/crm/contacts/new`, or inline on a page). */
export function ContactForm(p: { crm: Crm; id?: string;
  onDone?: () => void }) {
  const { crm } = p;
  const { say, w } = crm;
  const toast = useToast();
  const old = p.id === undefined ? undefined
    : w.contacts.find((x) => x.id === p.id);
  const [f, setF] = useState({ name: old?.name ?? "",
    title: old?.title ?? "", companyId: old?.companyId ?? "",
    email: old?.email ?? "", phone: old?.phone ?? "" });
  const [tried, setTried] = useState(false);
  if (!crm.canWork || (old !== undefined &&
    !mayEdit(crm.access, crm.me, old.owner))) {
    return <Page title={say("con.newTitle")}><Tabs at="contacts" />
      <p className={s.note}>{say("con.noWork")}</p></Page>;
  }
  const problems = [f.name.trim() === "" ? say("con.errName") : "",
    emailOk(f.email.trim()) ? "" : say("con.errEmail"),
    phoneOk(f.phone.trim()) ? "" : say("con.errPhone")]
    .filter((m) => m !== "");
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    crm.act({ type: "crm-contact-save", contact: { id: p.id ?? "",
      name: f.name.trim(), title: f.title.trim(),
      companyId: f.companyId === "" ? null : f.companyId,
      email: f.email.trim(), phone: f.phone.trim() },
    by: crm.me, on: crm.today });
    toast.show(say("con.saved"));
    if (p.onDone !== undefined) p.onDone();
    else navigate("crm" as never, "contacts");
  };
  const form = (
    <form className={s.form} noValidate onSubmit={(e) => {
      e.preventDefault(); save(); }}>
      <label className={s.field}>{say("con.name")} *
        <input value={f.name} aria-required
          onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className={s.field}>{say("con.jobTitle")}
        <input value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <label className={s.field}>{say("con.company")}
        <select value={f.companyId}
          onChange={(e) => setF({ ...f, companyId: e.target.value })}>
          <option value="">{say("con.noCompany")}</option>
          {w.companies.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>))}</select>
      </label>
      <label className={s.field}>{say("con.email")}
        <input value={f.email} type="email" dir="ltr"
          onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label className={s.field}>{say("con.phone")}
        <input value={f.phone} type="tel" dir="ltr"
          onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
      <Problems tried={tried} list={problems} />
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("con.save")}</button>
        {p.onDone !== undefined ? (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onDone}>{say("con.cancel")}</button>) : (
          <a className={`${b.btn} ${b.quiet}`}
            href={crmHref("contacts")}>{say("con.cancel")}</a>)}
      </div>
    </form>);
  return p.onDone !== undefined ? form : (
    <Page title={say(old === undefined ? "con.newTitle" : "con.editTitle")}>
      <Tabs at="contacts" />{form}</Page>);
}

/** `#/crm/contacts/<id>`: one person, with where they appear. */
export function ContactPage(p: { crm: Crm; id: string }) {
  const { crm } = p;
  const { say, w } = crm;
  const [edit, setEdit] = useState(false);
  const x = w.contacts.find((c) => c.id === p.id);
  if (x === undefined) return <Gone crm={crm} listKey="contacts" />;
  const canEdit = crm.canWork && mayEdit(crm.access, crm.me, x.owner);
  const co = w.companies.find((c) => c.id === x.companyId);
  const leads = w.leads.filter((l) => l.contactId === x.id);
  const opps = w.opps.filter((o) => o.contactId === x.id);
  return (
    <Page title={x.name}>
      <Tabs at="contacts" />
      <p className={s.muted}><a href={crmHref("contacts")}>
        {say("con.back")}</a></p>
      {canEdit && !edit && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setEdit(true)}>{say("con.edit")}</button>
        </div>)}
      {edit ? <ContactForm crm={crm} id={x.id}
        onDone={() => setEdit(false)} /> : (
        <dl className={s.dl}>
          <Row label={say("con.jobTitle")}>{x.title}</Row>
          <Row label={say("con.company")}>{co === undefined ? "" : (
            <a href={crmHref("companies", co.id)}>{co.name}</a>)}</Row>
          <Row label={say("con.email")}>{x.email}</Row>
          <Row label={say("con.phone")}>{x.phone}</Row>
          <Row label={say("con.owner")}>{crm.who(x.owner)}</Row>
          <Row label={say("con.created")}>{crm.day(x.on)}</Row>
        </dl>)}
      <Related crm={crm} leads={leads} opps={opps} />
      <TimelinePanel kind="contact" id={x.id} />
      <AttachmentsPanel kind="contact" id={x.id} />
      <ActivitiesPanel kind="contact" id={x.id} />
    </Page>
  );
}

type Leads = Crm["w"]["leads"];
type Opps = Crm["w"]["opps"];

/** Links to the leads and opportunities a record is part of. */
function Related(p: { crm: Crm; leads: Leads; opps: Opps }) {
  const { crm, leads, opps } = p;
  const { say } = crm;
  const lt = say("con.leads", { things: crm.word("leads") });
  const ot = say("con.opps", { things: crm.word("opportunities") });
  return (
    <>
      <section aria-label={lt}>
        <h2 className={s.h2}>{lt}</h2>
        {leads.length === 0 ? <p className={s.muted}>{say("con.none")}</p> : (
          <ul className={s.links}>
            {leads.map((l) => (
              <li key={l.id}><a href={crmHref("leads", l.id)}>{l.name}</a>
              </li>))}
          </ul>)}
      </section>
      <section aria-label={ot}>
        <h2 className={s.h2}>{ot}</h2>
        {opps.length === 0 ? <p className={s.muted}>{say("con.none")}</p> : (
          <ul className={s.links}>
            {opps.map((o) => (
              <li key={o.id}><a href={crmHref("opportunities", o.id)}>
                {o.name}</a> <Amt n={o.value} /></li>))}
          </ul>)}
      </section>
    </>
  );
}

/** `#/crm/companies`: companies, with search. */
export function CompanyList(p: { crm: Crm }) {
  const { crm } = p;
  const { say, w } = crm;
  const [q, setQ] = useState("");
  const text = q.trim().toLowerCase();
  const shown = w.companies.filter((x) => text === ""
    || `${x.name} ${x.nameAr} ${x.city} ${x.trn}`.toLowerCase()
      .includes(text));
  return (
    <Page title={say("com.title")}>
      <Tabs at="contacts" />
      <p className={s.muted}>{say("com.intro")}</p>
      <div className={s.actions}>
        <a className={`${b.btn} ${b.secondary}`}
          href={crmHref("contacts")}>{say("com.toContacts")}</a>
        {crm.canWork && (
          <a className={`${b.btn} ${b.primary}`}
            href={crmHref("companies", "new")}>{say("com.new")}</a>)}
      </div>
      <label className={s.field}>{say("com.search")}
        <input type="search" value={q}
          onChange={(e) => setQ(e.target.value)} /></label>
      {shown.length === 0 ? (
        <p className={s.note}>{say(w.companies.length === 0 ? "com.empty"
          : "com.noMatch")}</p>) : (
        <ul className={s.rows}>
          {shown.map((x) => (
            <li key={x.id}>
              <RowLink href={crmHref("companies", x.id)} className={s.row}>
                <span className={s.rowMain}>
                  <strong>{crm.lang === "ar" && x.nameAr !== "" ? x.nameAr
                    : x.name}</strong>
                  <span className={s.muted}>{x.city === "" ? say("com.noCity")
                    : x.city}</span>
                  <span className={s.muted}>{x.trn === "" ? say("com.noTrn")
                    : `${say("com.trn")} ${x.trn}`}</span>
                </span>
                <span className={s.muted}>{x.customerId === null ? ""
                  : say("com.isCustomer")}</span>
              </RowLink>
            </li>))}
        </ul>)}
    </Page>
  );
}

/** Add or change a company (`#/crm/companies/new`, or inline). */
export function CompanyForm(p: { crm: Crm; id?: string;
  onDone?: () => void }) {
  const { crm } = p;
  const { say, w } = crm;
  const toast = useToast();
  const old = p.id === undefined ? undefined
    : w.companies.find((x) => x.id === p.id);
  const [f, setF] = useState({ name: old?.name ?? "",
    nameAr: old?.nameAr ?? "", trn: old?.trn ?? "", city: old?.city ?? "" });
  const [tried, setTried] = useState(false);
  if (!crm.canWork || (old !== undefined &&
    !mayEdit(crm.access, crm.me, old.owner))) {
    return <Page title={say("com.newTitle")}><Tabs at="contacts" />
      <p className={s.note}>{say("com.noWork")}</p></Page>;
  }
  const trn = f.trn.replace(/\s+/g, "");
  const problems = [f.name.trim() === "" ? say("com.errName") : "",
    trnOk(trn) ? "" : say("com.errTrn")].filter((m) => m !== "");
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    crm.act({ type: "crm-company-save", company: { id: p.id ?? "",
      name: f.name.trim(), nameAr: f.nameAr.trim(), trn,
      city: f.city.trim() }, by: crm.me, on: crm.today });
    toast.show(say("com.saved"));
    if (p.onDone !== undefined) p.onDone();
    else navigate("crm" as never, "companies");
  };
  const form = (
    <form className={s.form} noValidate onSubmit={(e) => {
      e.preventDefault(); save(); }}>
      <label className={s.field}>{say("com.name")} *
        <input value={f.name} aria-required
          onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label className={s.field}>{say("com.nameAr")}
        <input value={f.nameAr} dir="rtl"
          onChange={(e) => setF({ ...f, nameAr: e.target.value })} /></label>
      <label className={s.field}>{say("com.trn")}
        <input value={f.trn} inputMode="numeric" dir="ltr"
          onChange={(e) => setF({ ...f, trn: e.target.value })} /></label>
      <label className={s.field}>{say("com.city")}
        <input value={f.city}
          onChange={(e) => setF({ ...f, city: e.target.value })} /></label>
      <Problems tried={tried} list={problems} />
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("com.save")}</button>
        {p.onDone !== undefined ? (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onDone}>{say("com.cancel")}</button>) : (
          <a className={`${b.btn} ${b.quiet}`}
            href={crmHref("companies")}>{say("com.cancel")}</a>)}
      </div>
    </form>);
  return p.onDone !== undefined ? form : (
    <Page title={say(old === undefined ? "com.newTitle" : "com.editTitle")}>
      <Tabs at="contacts" />{form}</Page>);
}

/** `#/crm/companies/<id>`: one company, its people, leads and deals. */
export function CompanyPage(p: { crm: Crm; id: string }) {
  const { crm } = p;
  const { say, w } = crm;
  const [edit, setEdit] = useState(false);
  const x = w.companies.find((c) => c.id === p.id);
  if (x === undefined) return <Gone crm={crm} listKey="companies" />;
  const canEdit = crm.canWork && mayEdit(crm.access, crm.me, x.owner);
  const people = w.contacts.filter((c) => c.companyId === x.id);
  const leads = w.leads.filter((l) => l.companyId === x.id);
  const opps = w.opps.filter((o) => o.companyId === x.id);
  const cust = crm.state.crm.customers.find((c) => c.id === x.customerId);
  return (
    <Page title={crm.lang === "ar" && x.nameAr !== "" ? x.nameAr : x.name}>
      <Tabs at="contacts" />
      <p className={s.muted}><a href={crmHref("companies")}>
        {say("com.back")}</a></p>
      {canEdit && !edit && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setEdit(true)}>{say("com.edit")}</button>
        </div>)}
      {edit ? <CompanyForm crm={crm} id={x.id}
        onDone={() => setEdit(false)} /> : (
        <dl className={s.dl}>
          <Row label={say("com.name")}>{x.name}</Row>
          <Row label={say("com.nameAr")}>{x.nameAr}</Row>
          <Row label={say("com.trn")}>{x.trn}</Row>
          <Row label={say("com.city")}>{x.city}</Row>
          <Row label={say("com.owner")}>{crm.who(x.owner)}</Row>
          <Row label={say("com.created")}>{crm.day(x.on)}</Row>
          <Row label={say("com.customer")}>{x.customerId === null ? ""
            : `${x.customerId}${cust === undefined ? "" : ` (${cust.name})`}`}
          </Row>
        </dl>)}
      <section aria-label={say("com.people")}>
        <h2 className={s.h2}>{say("com.people")}</h2>
        {people.length === 0 ? <p className={s.muted}>{say("con.none")}</p> : (
          <ul className={s.links}>
            {people.map((c) => (
              <li key={c.id}><a href={crmHref("contacts", c.id)}>{c.name}</a>
              </li>))}
          </ul>)}
      </section>
      <Related crm={crm} leads={leads} opps={opps} />
      <TimelinePanel kind="company" id={x.id} />
      <AttachmentsPanel kind="company" id={x.id} />
      <ActivitiesPanel kind="company" id={x.id} />
    </Page>
  );
}
