import { useState } from "react";
import { quoteTotals, signOffCheck } from "@payroll/engine/crm";
import type { CrmQuote, CrmQuoteState } from "../api/contract";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { DownloadPdf } from "../pdf";
import { RowChevron, RowLink } from "../ui/RowLink";
import { Card, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import b from "../ui/button.module.css";
import { AttachmentsPanel, Amt, Page, Tabs, TimelinePanel } from "./bits";
import { ConvertResult, QuoteActions, missingKinds } from "./QuoteActions";
import { QuoteEditor } from "./QuoteEditor";
import { quoteExplain } from "./quoteLogic";
import { pctText, qtyText, quotePdf } from "./quotePdf";
import type { Crm } from "./useCrm";
import s from "./crm-quotes.module.css";

export { QuoteEditor };

const STATES: CrmQuoteState[] = ["draft", "waiting", "signed-off", "sent",
  "accepted", "rejected", "expired", "converted", "declined"];

const totalOf = (q: CrmQuote, pct: number): number =>
  quoteTotals(q.current.lines.map((l) => ({ id: l.id,
    qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })), pct)
    .total;

/** A quotation's state as a kit status: the word is the state. */
const QUOTE_TONE: Record<CrmQuoteState, KitTone> = { draft: "neutral",
  waiting: "attention", "signed-off": "info", sent: "info",
  accepted: "positive", rejected: "critical", expired: "neutral",
  converted: "accent", declined: "critical" };

function Pill(p: { crm: Crm; state: CrmQuoteState }) {
  return <StatusChip tone={QUOTE_TONE[p.state]}>
    {p.crm.say(`quo.st.${p.state}`)}</StatusChip>;
}

/** Can this viewer sign this quotation off right now? */
function mineToSign(crm: Crm, q: CrmQuote): boolean {
  if (q.state !== "waiting" || !crm.canWork) return false;
  if (q.by === crm.me || q.submittedBy === crm.me) return false;
  return signOffCheck({ needs: q.needs, maker: q.by, signer: crm.me,
    signerRole: crm.access, signerIsGm: crm.seat.role === "gm" }).ok;
}

/** `#/crm/quotes`: every quotation, with a filter and a shortcut. */
export function QuoteList(p: { crm: Crm }) {
  const { crm } = p;
  const { say, w, tpl } = crm;
  const [filter, setFilter] = useState<CrmQuoteState | "all" | "mine">("all");
  const rows = w.quotes.filter((q) => filter === "all" ? true
    : filter === "mine" ? mineToSign(crm, q) : q.state === filter);
  const chip = (id: typeof filter, label: string) => (
    <button key={id} type="button" className={s.chip}
      aria-pressed={filter === id} onClick={() => setFilter(id)}>
      {label}</button>);
  return (
    <Page title={crm.word("quotes")}>
      <Tabs at="quotes" />
      <p className={s.muted}>{say("quo.listIntro")}</p>
      <div className={s.bar} role="group" aria-label={say("quo.filter")}>
        {chip("all", say("quo.all"))}
        {chip("mine", say("quo.mine"))}
        {STATES.map((st) => chip(st, say(`quo.st.${st}`)))}
      </div>
      {rows.length === 0 ? (
        <p className={s.muted}>{filter === "mine" ? say("quo.mineNone")
          : say("quo.none")}</p>) : (
        <Card as="section" pad="none" ariaLabel={crm.word("quotes")}>
        <ul className={s.rows}>
          {rows.map((q) => {
            const opp = w.opps.find((o) => o.id === q.oppId);
            const co = w.companies.find((c) => c.id === q.companyId);
            return (
              <li key={q.id}>
                <RowLink className={s.row}
                  href={hrefOf("crm", "quotes", q.id)}>
                  <span className={s.rowMain}>
                    <strong>{q.ref}</strong>
                    <span>{opp?.name ?? "-"}</span>
                    <span className={s.muted}>
                      {co === undefined ? "-" : crm.lang === "ar"
                        && co.nameAr !== "" ? co.nameAr : co.name}
                      {` · ${say("quo.col.valid")} `}
                      {crm.day(q.current.validUntil)}</span>
                  </span>
                  <span className={s.rowSide}>
                    <Pill crm={crm} state={q.state} />
                    <Amt n={totalOf(q, tpl.quote.vatPercent)} />
                    <RowChevron />
                  </span>
                </RowLink>
              </li>);
          })}
        </ul>
        </Card>)}
    </Page>
  );
}

/** `#/crm/quotes/:id`: the version in force, history, what can be done. */
export function QuotePage(p: { crm: Crm; id: string }) {
  const { crm } = p;
  const { say, w, tpl } = crm;
  const [seen, setSeen] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const q = w.quotes.find((x) => x.id === p.id);
  if (q === undefined) {
    return <Page title={crm.word("quotes")}><Tabs at="quotes" />
      <p className={s.muted}>{say("quo.gone")}</p></Page>;
  }
  if (editing && q.state === "draft") {
    return <QuoteEditor crm={crm} id={q.id}
      onDone={() => setEditing(false)} />;
  }
  const v = seen === null ? q.current
    : q.history.find((h) => h.n === seen) ?? q.current;
  const old = v.n !== q.current.n;
  const pct = tpl.quote.vatPercent;
  const t = quoteTotals(v.lines.map((l) => ({ id: l.id,
    qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })), pct);
  const ex = quoteExplain(say, q.ref, t, v.lines.map((l) => l.description),
    pct);
  const opp = w.opps.find((o) => o.id === q.oppId);
  const co = w.companies.find((c) => c.id === q.companyId);
  const ct = w.contacts.find((c) => c.id === q.contactId);
  const offer = (id: string): string => {
    const o = tpl.offerTypes.find((x) => x.id === id);
    return o === undefined ? id : crm.label(o.label);
  };
  const versions = [q.current, ...[...q.history].reverse()];
  const missing = missingKinds(crm, q);
  const kindName = (k: string): string => {
    const x = tpl.attachmentKinds.find((a) => a.id === k);
    return x === undefined ? k : crm.label(x.label);
  };
  return (
    <Page title={say("quo.heading", { quote: crm.word("quote"),
      ref: q.ref })}>
      <Tabs at="quotes" />
      <div className={s.bar}>
        <Pill crm={crm} state={q.state} />
        <DownloadPdf label={say("quo.pdf")} menu={false}
          doc={() => quotePdf(q, w, tpl, crm.lang, crm.who, v.n)} />
      </div>
      {old && (
        <p className={s.banner} role="status">
          {say("quo.viewing", { n: v.n })}{" "}
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setSeen(null)}>{say("quo.back")}</button>
        </p>)}
      <dl className={s.facts}>
        <div><dt>{say("quo.company")}</dt><dd>{co === undefined ? "-"
          : crm.lang === "ar" && co.nameAr !== "" ? co.nameAr : co.name}
        </dd></div>
        <div><dt>{say("quo.contact")}</dt><dd>{ct?.name ?? "-"}</dd></div>
        <div><dt>{say("quo.opp")}</dt><dd>{opp === undefined ? "-" : (
          <a href={hrefOf("crm", "opportunities", opp.id)}>{opp.name}</a>)}
        </dd></div>
        <div><dt>{say("quo.valid")}</dt><dd>{crm.day(v.validUntil)}</dd>
        </div>
        <div><dt>{say("quo.preparedBy")}</dt><dd>
          {say("quo.byOn", { who: crm.who(v.by), day: crm.day(v.on) })}
        </dd></div>
        <div><dt>{say("quo.signedBy")}</dt><dd>
          {q.decidedBy !== null && q.decidedOn !== null
            && q.state !== "declined"
            ? say("quo.signedLine", { who: crm.who(q.decidedBy),
              day: crm.day(q.decidedOn) }) : say("quo.notSigned")}</dd>
        </div>
      </dl>
      {q.state === "declined" && q.decidedBy !== null && (
        <p className={s.banner}>{say("quo.declinedLine", {
          who: crm.who(q.decidedBy), day: crm.day(q.decidedOn),
          reason: q.decideReason })}</p>)}
      <p className={s.muted}>{q.needs === null ? say("quo.needsNone")
        : say("quo.needsLine", { role: say(`quo.role.${q.needs}`) })}</p>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr>
            <th>{say("quo.desc")}</th><th className={s.num}>
              {say("quo.qty")}</th><th className={s.num}>{say("quo.unit")}
            </th><th className={s.num}>{say("quo.disc")}</th>
            <th className={s.num}>{say("quo.lineNet")}</th></tr></thead>
          <tbody>
            {v.lines.map((l, i) => (
              <tr key={l.id}>
                <td>{offer(l.offerType)}: {l.description}</td>
                <td className={s.num}>{qtyText(l.qtyMilli)}</td>
                <td className={s.num}><Amt n={l.unit} /></td>
                <td className={s.num}>{pctText(l.discountBp)}</td>
                <td className={s.num}><Amt n={t.lines[i]?.net ?? 0} /></td>
              </tr>))}
          </tbody>
        </table>
      </div>
      <dl className={s.totals}>
        <div><dt>{say("quo.subtotal")}</dt><dd><Explainable
          explanation={ex.subtotal}><Amt n={t.subtotal} /></Explainable>
        </dd></div>
        <div><dt>{say("quo.discount")}</dt><dd><Explainable
          explanation={ex.discount}><Amt n={t.discount} /></Explainable>
        </dd></div>
        <div><dt>{say("quo.vat", { pct })}</dt><dd><Explainable
          explanation={ex.vat}><Amt n={t.vat} /></Explainable></dd></div>
        <div className={s.grand}><dt>{say("quo.total")}</dt><dd>
          <Explainable explanation={ex.total}><Amt n={t.total} />
          </Explainable></dd></div>
      </dl>
      {v.note !== "" && <p>{v.note}</p>}
      {!old && <QuoteActions crm={crm} q={q}
        onEdit={() => setEditing(true)} />}
      <ConvertResult crm={crm} q={q} />
      <h2 className={s.h2}>{say("quo.versions")}</h2>
      <ul className={s.versions}>
        {versions.map((x) => (
          <li key={x.n}>
            <strong>{x.n === q.current.n ? say("quo.version", { n: x.n })
              : say("quo.versionOld", { n: x.n })}</strong>
            <span className={s.muted}>{say("quo.byOn",
              { who: crm.who(x.by), day: crm.day(x.on) })}</span>
            {x.n !== v.n && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setSeen(x.n === q.current.n ? null : x.n)}>
                {say("quo.view", { n: x.n })}</button>)}
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("quo.nudges")}</h2>
      {q.nudges.length === 0 ? (
        <p className={s.muted}>{say("quo.nudgeNone")}</p>) : (
        <ul className={s.versions}>
          {q.nudges.map((d, i) => (
            <li key={d + i}>{say("quo.nudgeAt",
              { n: i + 1, day: crm.day(d) })}</li>))}
        </ul>)}
      <h2 className={s.h2}>{say("quo.attach")}</h2>
      {tpl.quote.sendRequires.length > 0 && (
        <>
          <p className={s.muted}>{say("quo.required")}</p>
          <ul className={s.checks}>
            {tpl.quote.sendRequires.map((k) => {
              const have = !missing.includes(k);
              return <li key={k} data-have={have}>
                {say(have ? "quo.have" : "quo.miss",
                  { kind: kindName(k) })}</li>;
            })}
          </ul>
        </>)}
      <AttachmentsPanel kind="quote" id={q.id} />
      <h2 className={s.h2}>{say("quo.timeline")}</h2>
      <TimelinePanel kind="quote" id={q.id} />
    </Page>
  );
}
