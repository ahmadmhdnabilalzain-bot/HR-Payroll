import { useState, type ReactNode } from "react";
import { addDays, isoValid, renewalDates } from "@payroll/engine/crm";
import type { CrmField, CrmOpportunity, CrmValues } from
  "../api/contract";
import { Explainable } from "../components/explain";
import { navigate } from "../demo/route";
import { DataTable } from "../ui/DataTable";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, Page, parseAmount, StagePill, Tabs,
  TimelinePanel, AttachmentsPanel, ActivitiesPanel } from "./bits";
import { crmHref, dueExplain, forecastExplain, plain }
  from "./pipe-util";
import { Pill, totalOf } from "./Quotes";
import { moveCheck } from "./state";
import type { Crm } from "./useCrm";
import s from "./crm-pipeline.module.css";

const mine = (f: CrmField): boolean =>
  f.appliesTo === "opportunity" || f.appliesTo === "both";

const startText = (f: CrmField, v: CrmValues): string => {
  const x = v[f.key];
  if (x === undefined) return "";
  return f.type === "money" && typeof x === "number" ? plain(x) : String(x);
};

/**
 * `opportunities/new` and `opportunities/:id/edit`: the record, with the
 * template's own custom fields. Saving dispatches `crm-opp-save`.
 */
export function OppForm(p: { crm: Crm; id?: string }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const toast = useToast();
  const base = p.id === undefined || p.id === "" ? undefined
    : crm.w.opps.find((o) => o.id === p.id);
  const editing = base !== undefined;
  const fields = tpl.fields.filter(mine);
  const [name, setName] = useState(base?.name ?? "");
  const [company, setCompany] = useState(base?.companyId ?? "");
  const [contact, setContact] = useState(base?.contactId ?? "");
  const [offer, setOffer] = useState(base?.offerType
    ?? tpl.offerTypes[0]?.id ?? "");
  const [value, setValue] = useState(base === undefined ? ""
    : plain(base.value));
  const [closeBy, setCloseBy] = useState(base?.closeBy
    ?? addDays(crm.today, 30));
  const [term, setTerm] = useState(base?.termMonths == null ? ""
    : String(base.termMonths));
  const [vals, setVals] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.key,
      startText(f, base?.values ?? {})])));
  const [note, setNote] = useState(base?.note ?? "");
  const [errs, setErrs] = useState<string[]>([]);
  if (p.id !== undefined && p.id !== "" && base === undefined) {
    return <Page title={say("opp.missing")}>
      <a href={crmHref("pipeline")}>{say("opp.back")}</a></Page>;
  }
  if (!crm.canWork) {
    return <Page title={say("opp.newTitle",
      { thing: crm.word("opportunity") })}>
      <p className={s.muted}>{say("opp.readOnly")}</p></Page>;
  }
  const offerType = tpl.offerTypes.find((o) => o.id === offer);
  const people = crm.w.contacts.filter((c) => company === ""
    || c.companyId === company);
  const submit = (): void => {
    const bad: string[] = [];
    const amount = parseAmount(value);
    if (name.trim() === "") bad.push(say("opp.errName"));
    if (amount === null) bad.push(say("opp.errValue"));
    if (!isoValid(closeBy)) bad.push(say("opp.errDate"));
    const months = term.trim() === "" ? null : Number(term);
    if (months !== null && (!Number.isInteger(months) || months < 1
      || months > 120)) bad.push(say("opp.errTerm"));
    const values: CrmValues = {};
    for (const f of fields) {
      const raw = (vals[f.key] ?? "").trim();
      const fname = crm.label(f.label);
      if (raw === "") {
        if (f.required) bad.push(say("opp.errField", { field: fname }));
        continue;
      }
      if (f.type === "money") {
        const m = parseAmount(raw);
        if (m === null) bad.push(say("opp.errAmount", { field: fname }));
        else values[f.key] = m;
      } else if (f.type === "number") {
        const n = Number(raw);
        if (!Number.isFinite(n)) bad.push(say("opp.errPlain",
          { field: fname }));
        else values[f.key] = n;
      } else values[f.key] = raw;
    }
    setErrs(bad);
    if (bad.length > 0 || amount === null) return;
    crm.act({ type: "crm-opp-save", by: crm.me, on: crm.today,
      opp: { id: base?.id ?? "", name: name.trim(),
        companyId: company === "" ? null : company,
        contactId: contact === "" ? null : contact, offerType: offer,
        value: amount, closeBy, values, note: note.trim(),
        termMonths: months } });
    toast.show(say("opp.saved"));
    if (base === undefined) navigate("crm", "pipeline", "list");
    else navigate("crm", "opportunities", base.id);
  };
  return (
    <Page title={base === undefined ? say("opp.newTitle",
      { thing: crm.word("opportunity") })
      : say("opp.editTitle", { name: base.name })}>
      <form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}>
        {errs.length > 0 && (
          <div role="alert">{errs.map((m) => (
            <p key={m} className={s.error}>{m}</p>))}</div>)}
        <label className={s.field}>{say("opp.name")}
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className={s.two}>
          <label className={s.field}>{say("opp.company")}
            <select value={company} onChange={(e) => {
              setCompany(e.target.value);
              setContact("");
            }}>
              <option value="">{say("opp.none")}</option>
              {crm.w.companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>))}
            </select>
            <a href={crmHref("companies", "new")}>{say("opp.addCompany")}
            </a></label>
          <label className={s.field}>{say("opp.contact")}
            <select value={contact}
              onChange={(e) => setContact(e.target.value)}>
              <option value="">{say("opp.none")}</option>
              {people.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>))}
            </select>
            <a href={crmHref("contacts", "new")}>{say("opp.addContact")}
            </a></label>
        </div>
        <div className={s.two}>
          <label className={s.field}>{say("opp.offer")}
            <select value={offer}
              onChange={(e) => setOffer(e.target.value)}>
              {tpl.offerTypes.map((o) => (
                <option key={o.id} value={o.id}>{crm.label(o.label)}
                </option>))}
            </select></label>
          <AmountInput label={say("opp.value")} value={value}
            onChange={setValue} />
        </div>
        <div className={s.two}>
          <label className={s.field}>{say("opp.closeBy")}
            <input type="date" value={closeBy}
              onChange={(e) => setCloseBy(e.target.value)} /></label>
          <label className={s.field}>{say("opp.term")}
            <input inputMode="numeric" value={term} dir="ltr"
              onChange={(e) => setTerm(e.target.value)} />
            {offerType?.termMonths != null && (
              <span className={s.muted}>{say("opp.termHint", {
                offer: crm.label(offerType.label),
                n: offerType.termMonths })}</span>)}
          </label>
        </div>
        {fields.length > 0 && <h2 className={s.h2}>{say("opp.fields")}</h2>}
        {fields.map((f) => {
          const set = (v: string): void => setVals({ ...vals, [f.key]: v });
          const label = crm.label(f.label) + (f.required ? " *" : "");
          if (f.type === "money") {
            return <AmountInput key={f.key} label={label}
              value={vals[f.key] ?? ""} onChange={set} />;
          }
          if (f.type === "choice") {
            return (
              <label key={f.key} className={s.field}>{label}
                <select value={vals[f.key] ?? ""}
                  onChange={(e) => set(e.target.value)}>
                  <option value="">{say("opp.none")}</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {crm.label(o.label)}</option>))}
                </select></label>);
          }
          return (
            <label key={f.key} className={s.field}>{label}
              <input type={f.type === "date" ? "date" : "text"}
                inputMode={f.type === "number" ? "decimal" : undefined}
                value={vals[f.key] ?? ""}
                onChange={(e) => set(e.target.value)} /></label>);
        })}
        <label className={s.field}>{say("opp.note")}
          <textarea value={note}
            onChange={(e) => setNote(e.target.value)} /></label>
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("opp.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={base === undefined
            ? crmHref("pipeline") : crmHref("opportunities", base.id)}>
            {say("opp.cancel")}</a>
        </div>
      </form>
    </Page>
  );
}

function Fact(p: { label: string; children: ReactNode }) {
  return <div><dt>{p.label}</dt><dd>{p.children}</dd></div>;
}

/** The stage gate for the next stage, as the client's own checklist. */
function Gate(p: { crm: Crm; opp: CrmOpportunity }) {
  const { crm, opp } = p;
  const { say, tpl } = crm;
  const at = tpl.stages.findIndex((x) => x.id === opp.stage);
  const cur = tpl.stages[at];
  const next = cur?.kind === "open" ? tpl.stages[at + 1] : undefined;
  if (next === undefined) {
    return <p className={s.muted}>{say("opp.gateEnd")}</p>;
  }
  const stageName = crm.label(next.label);
  const chk = moveCheck(crm.state.crm, opp.id, next.id);
  const lackA = chk.ok ? [] : chk.missingAttachments;
  const lackF = chk.ok ? [] : chk.missingFields;
  const attach = next.requiredAttachments;
  const need = next.requiredFields;
  if (attach.length + need.length === 0) {
    return <p className={s.muted}>{say("opp.gateNone",
      { stage: stageName })}</p>;
  }
  const state = (miss: boolean): string =>
    say(miss ? "opp.gateMissing" : "opp.gateHeld");
  return (
    <div>
      <p><strong>{say("opp.gateTitle", { stage: stageName })}</strong></p>
      <ul className={s.checklist}>
        {attach.map((k) => (
          <li key={`a-${k}`}>{say("opp.gateAttach", {
            kind: crm.label(tpl.attachmentKinds.find((x) => x.id === k)
              ?.label ?? { en: k, ar: k }),
            state: state(lackA.includes(k)) })}</li>))}
        {need.map((k) => (
          <li key={`f-${k}`}>{say("opp.gateField", {
            field: crm.label(tpl.fields.find((x) => x.key === k)?.label
              ?? { en: k, ar: k }),
            state: state(lackF.includes(k)) })}</li>))}
      </ul>
      <p className={s.muted}>{say("opp.gateHint")}</p>
    </div>
  );
}

/** `opportunities/:id`: the record with its working and its history. */
export function OppPage(p: { crm: Crm; id: string }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const opp = crm.w.opps.find((o) => o.id === p.id);
  if (opp === undefined) {
    return <Page title={say("opp.missing")}>
      <a href={crmHref("pipeline")}>{say("opp.back")}</a></Page>;
  }
  const st = crm.stage(opp.stage);
  const at = tpl.stages.findIndex((x) => x.id === opp.stage);
  const offer = tpl.offerTypes.find((o) => o.id === opp.offerType);
  const chance = st?.probability ?? 0;
  const open = st?.kind === "open";
  const company = crm.w.companies.find((c) => c.id === opp.companyId);
  const contact = crm.w.contacts.find((c) => c.id === opp.contactId);
  const quotes = crm.w.quotes.filter((q) => q.oppId === opp.id);
  const renewal = crm.w.renewals.find((r) => r.oppId === opp.id);
  const lostWhy = tpl.lostReasons.find((r) => r.id === opp.lostReason);
  const rule = tpl.renewal;
  const term = opp.termMonths ?? rule.termMonths ?? offer?.termMonths
    ?? null;
  const wonOn = opp.closedOn ?? crm.today;
  const dates = renewal === undefined || term === null ? null
    : renewalDates(wonOn, term, rule.remindDaysBefore);
  return (
    <Page title={opp.name} state={{ word: st === undefined ? opp.stage
      : crm.label(st.label), tone: st?.kind === "won" ? "success"
        : st?.kind === "lost" ? "danger" : "neutral" }}
      {...(crm.canWork ? { actions: (
        <>
          <a className={`${b.btn} ${b.secondary}`}
            href={crmHref("opportunities", opp.id, "edit")}>
            {say("opp.edit")}</a>
          <a className={`${b.btn} ${b.primary}`}
            href={crmHref("quotes", "new", opp.id)}>{say("opp.newQuote")}
          </a>
        </>) } : {})}>
      <Tabs at="opportunities" />
      <div className={s.stack}>
        <a href={crmHref("pipeline")}>{say("opp.back")}</a>
        <h2 className={s.h2}>{say("opp.summary")}</h2>
        <dl className={s.facts}>
          <Fact label={say("opp.stage")}><StagePill id={opp.stage} />
          </Fact>
          <Fact label={say("opp.company")}>{company === undefined ? "-"
            : <a href={crmHref("companies", company.id)}>{company.name}
            </a>}</Fact>
          <Fact label={say("opp.contact")}>{contact === undefined ? "-"
            : <a href={crmHref("contacts", contact.id)}>{contact.name}
            </a>}</Fact>
          <Fact label={say("opp.offerIs")}>{offer === undefined
            ? opp.offerType : crm.label(offer.label)}</Fact>
          <Fact label={say("opp.ownerIs")}>{crm.who(opp.owner)}</Fact>
          <Fact label={say("opp.valueIs")}><Amt n={opp.value} /></Fact>
          <Fact label={say("opp.closeBy")}>{crm.day(opp.closeBy)}</Fact>
          <Fact label={say("opp.termIs")}>{opp.termMonths === null
            ? say("opp.noTerm") : say("opp.termMonths",
              { n: opp.termMonths })}</Fact>
          <Fact label={say("opp.chance")}>{say("opp.chanceIs",
            { n: chance })}</Fact>
          <Fact label={say("opp.weightedIs")}>
            <Explainable explanation={open ? forecastExplain(crm, [opp],
              `crm-forecast:opp:${opp.id}`, opp.name) : undefined}>
              <Amt n={open ? Math.round(opp.value * chance / 100) : 0} />
            </Explainable></Fact>
        </dl>
        {st?.kind === "lost" ? (
          <p>{say("opp.progressLost", { reason: lostWhy === undefined
            ? "-" : crm.label(lostWhy.label) })}</p>
        ) : (
          <div>
            <progress className={s.progress} value={at + 1}
              max={tpl.stages.length}
              aria-label={say("opp.progress", { n: at + 1,
                total: tpl.stages.length })} />
            <p className={s.muted}>{say("opp.progress", { n: at + 1,
              total: tpl.stages.length })}</p>
          </div>)}
        {opp.note !== "" && <p>{opp.note}</p>}
        {open && <Gate crm={crm} opp={opp} />}
        <h2 className={s.h2}>{say("opp.quotes")}</h2>
        {quotes.length === 0 ? <p className={s.muted}>
          {say("opp.quotesNone")}</p> : (
          <DataTable caption={say("opp.quotes")} rows={quotes}
            rowKey={(q) => q.id}
            href={(q) => crmHref("quotes", q.id)} columns={[
              { key: "ref", head: say("quo.col.ref"), cell: (q) => q.ref },
              { key: "state", head: say("quo.col.state"),
                cell: (q) => <Pill crm={crm} state={q.state} /> },
              { key: "valid", head: say("quo.col.valid"),
                cell: (q) => crm.day(q.current.validUntil) },
              { key: "total", head: say("quo.col.total"), end: true,
                cell: (q) => <Amt n={totalOf(q, tpl.quote.vatPercent)} /> },
            ]} />)}
        {st?.kind === "won" && (
          <>
            <h2 className={s.h2}>{say("opp.renewal")}</h2>
            {renewal === undefined ? <p className={s.muted}>
              {say("opp.renewalNone")}</p> : (
              <p>
                {dates === null || term === null ? say("opp.renewalDue",
                  { date: crm.day(renewal.dueOn) }) : (
                  <Explainable explanation={dueExplain(crm,
                    `crm-renewal:${opp.id}`, wonOn, term,
                    rule.remindDaysBefore, renewal.dueOn,
                    renewal.remindOn)}>{say("opp.renewalDue",
                    { date: crm.day(renewal.dueOn) })}</Explainable>)}
                {" "}{say("opp.renewalRemind",
                  { date: crm.day(renewal.remindOn) })}{" "}
                {say("opp.renewalState",
                  { state: say(`opp.rs.${renewal.state}`) })}
              </p>)}
          </>)}
        <TimelinePanel kind="opportunity" id={opp.id} />
        <AttachmentsPanel kind="opportunity" id={opp.id} />
        <ActivitiesPanel kind="opportunity" id={opp.id} />
      </div>
    </Page>
  );
}
