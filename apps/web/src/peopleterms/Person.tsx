import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Drawer, useDrawerParam } from "../ui/Drawer";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { mayEdit, mayOpenPerson, maySign, seatOf } from "./access";
import {
  assignmentOn,
  baseTerms,
  categoriesOf,
  lastSignedOn,
  openChange,
  sameTerms,
  type ChangeStatus,
  type Terms,
  type TermsChange,
  type TermsError,
  termsOn,
  validateTerms,
} from "./model";
import { Outside, Page } from "./Shell";
import { useW, type WordKey } from "./strings";
import s from "./pterms.module.css";

const ST: Record<ChangeStatus, [WordKey, KitTone]> = {
  proposed: ["stProposed", "attention"], signed: ["stSigned", "positive"],
  declined: ["stDeclined", "critical"], "taken-back": ["stTaken", "neutral"] };
const ERR: Record<TermsError, WordKey> = { hours: "errHours",
  months: "errMonths", notice: "errNotice", probationEnd: "errProbEnd",
  effective: "errEffective", backdated: "errBackdated",
  reason: "errReason", open: "errOpen" };

function Facts(p: { t: Terms }) {
  const { lang, w } = useW();
  return (
    <dl className={s.facts}>
      <dt>{w("fProbMonths")}</dt><dd>{p.t.probationMonths}</dd>
      <dt>{w("fProbEnd")}</dt><dd>{p.t.probationEndDate === null
        ? w("none") : formatDate(p.t.probationEndDate, lang)}</dd>
      <dt>{w("fNotice")}</dt><dd>{p.t.contractNoticeDays}</dd>
      <dt>{w("fHours")}</dt><dd>{p.t.normalHoursPerDay}</dd>
      <dt>{w("fShift")}</dt><dd>{w(p.t.shiftWorker ? "yes" : "no")}</dd>
    </dl>
  );
}

/** The form for a proposed change; HR only. */
function Propose(p: { employeeId: string; from: Terms }) {
  const { w } = useW();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const today = data.people.asOf;
  const [f, setF] = useState({ months: String(p.from.probationMonths),
    notice: String(p.from.contractNoticeDays),
    end: p.from.probationEndDate ?? "",
    hours: String(p.from.normalHoursPerDay), shift: p.from.shiftWorker,
    on: today, why: "" });
  const [errs, setErrs] = useState<(TermsError | "same")[]>([]);
  const send = (): void => {
    const terms: Terms = { probationMonths: Number(f.months),
      contractNoticeDays: Number(f.notice),
      probationEndDate: f.end === "" ? null : f.end,
      normalHoursPerDay: Number(f.hours), shiftWorker: f.shift };
    const e: (TermsError | "same")[] = validateTerms(terms, f.on, f.why,
      lastSignedOn(state.ptChanges, p.employeeId),
      openChange(state.ptChanges, p.employeeId) !== null);
    if (e.length === 0 && sameTerms(terms, p.from)) e.push("same");
    setErrs(e);
    if (e.length > 0) return;
    dispatch({ type: "pt-terms-propose", employeeId: p.employeeId,
      effectiveOn: f.on, terms, reason: f.why,
      by: personFor(data, state.role), on: today });
    toast.show(w("proposed"));
    setF({ ...f, why: "" });
  };
  const input = (id: string, k: WordKey, key: "months" | "notice" |
    "end" | "hours" | "on", type = "number") => (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{w(k)}</label>
      <input id={id} className={s.input} type={type} value={f[key]}
        onChange={(e) => setF({ ...f, [key]: e.target.value })} />
    </div>);
  return (
    <Card container pad="md">
      <form className={s.stack} aria-labelledby="pt-prop-h"
        onSubmit={(e) => { e.preventDefault(); send(); }}>
        <SectionHeader level={2} id="pt-prop-h"
          title={w("proposeTitle")} />
        <p className={s.muted}>{w("proposeLede")}</p>
        {input("pt-months", "fProbMonths", "months")}
        {input("pt-end", "fProbEnd", "end", "date")}
        {input("pt-notice", "fNotice", "notice")}
        {input("pt-hours", "fHours", "hours")}
        <label className={s.check}>
          <input type="checkbox" checked={f.shift}
            onChange={(e) => setF({ ...f, shift: e.target.checked })} />
          {w("fShift")}</label>
        {input("pt-on", "effectiveOn", "on", "date")}
        <div className={s.field}>
          <label className={s.label} htmlFor="pt-why">{w("reason")}</label>
          <textarea id="pt-why" className={s.area} value={f.why}
            onChange={(e) => setF({ ...f, why: e.target.value })} />
        </div>
        {errs.length > 0 && (
          <ul className={`${s.history} ${s.alert}`} role="alert">
            {errs.map((e) => <li key={e}>{w(e === "same" ? "errSame"
              : ERR[e])}</li>)}</ul>)}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {w("propose")}</button></div>
      </form>
    </Card>
  );
}

/** One version in the list, with the buttons that fit the seat. */
function Line(p: { c: TermsChange }) {
  const { lang, w } = useW();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const c = p.c;
  const me = personFor(data, state.role);
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const [word, tone] = ST[c.status];
  const act = (type: "pt-terms-signoff" | "pt-terms-decline", k: WordKey)
    : void => {
    dispatch({ type, id: c.id, by: me, on: data.people.asOf,
      role: state.role });
    toast.show(w(k));
  };
  return (
    <li className={s.item} data-testid={`pt-version-${c.id}`}>
      <span className={s.text}>
        <span>{w("histLine", { status: w(word),
          date: formatDate(c.effectiveOn, lang),
          proposed: formatDate(c.proposedOn, lang),
          name: nm(c.proposedBy) })}</span>
        {c.decidedBy !== null && c.decidedOn !== null && (
          <span className={s.lineEnd}>{w("decidedBy", { status: w(word),
            name: nm(c.decidedBy), date: formatDate(c.decidedOn, lang)
          })}</span>)}
      </span>
      <StatusChip tone={tone}>{w(word)}</StatusChip>
      {c.status === "proposed" && (
        <span className={s.row}>
          {maySign(state) && c.proposedBy !== me && <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act("pt-terms-signoff", "signedToast")}>
              {w("signOff")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act("pt-terms-decline", "declinedToast")}>
              {w("decline")}</button></>}
          {mayEdit(state) && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                dispatch({ type: "pt-terms-takeback", id: c.id, by: me,
                  on: data.people.asOf });
                toast.show(w("tookBack"));
              }}>{w("takeBack")}</button>)}
        </span>)}
    </li>
  );
}

/** The person's category, its history, and HR's way to change it. */
function Category(p: { employeeId: string }) {
  const { lang, w } = useW();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const today = data.people.asOf;
  const cats = categoriesOf(state.ptCategories);
  const now = assignmentOn(state.ptAssign, p.employeeId, today);
  const [pick, setPick] = useState(cats[0]?.id ?? "");
  const [from, setFrom] = useState(today);
  const me = personFor(data, state.role);
  const lines = state.ptAssign.filter((a) => a.employeeId ===
    p.employeeId);
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const cur = cats.find((c) => c.id === now?.categoryId);
  return (
    <div data-testid="pt-category">
      <Card container pad="md">
        <div className={s.stack}>
          <SectionHeader level={2} title={w("assignTitle")} />
          {cur === undefined ? <p className={s.muted}>{w("noCat")}</p> : (
            <p>{cur[lang]}{" "}
              {cur.contingent === true && (
                <StatusChip tone="neutral" quiet>
                  {w("contingent")}</StatusChip>)}</p>)}
          {mayEdit(state) && (
            <div className={s.row}>
              <div className={s.field}>
                <label className={s.label} htmlFor="pt-pick">
                  {w("assignTitle")}</label>
                <select id="pt-pick" className={s.input} value={pick}
                  onChange={(e) => setPick(e.target.value)}>
                  {cats.map((c) => <option key={c.id} value={c.id}>
                    {c[lang]}</option>)}
                </select>
              </div>
              <div className={s.field}>
                <label className={s.label} htmlFor="pt-cfrom">
                  {w("assignFrom")}</label>
                <input id="pt-cfrom" className={s.input} type="date"
                  value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => {
                  dispatch({ type: "pt-cat-assign",
                    employeeId: p.employeeId, categoryId: pick,
                    effectiveOn: from, by: me, on: today });
                  toast.show(w("assigned"));
                }}>{w("assign")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={!lines.some((a) => a.status === "in")}
                onClick={() => {
                  dispatch({ type: "pt-cat-undo",
                    employeeId: p.employeeId, by: me, on: today });
                  toast.show(w("undoneCat"));
                }}>{w("undoCat")}</button>
            </div>)}
          {lines.length === 0 ? <p className={s.muted}>{w("noAssign")}</p> : (
            <ul className={s.history} data-testid="pt-cat-history">
              {lines.map((a) => (
                <li key={a.id}>{w("catLine", {
                  cat: cats.find((c) => c.id === a.categoryId)?.[lang] ??
                    a.categoryId, date: formatDate(a.effectiveOn, lang),
                  on: formatDate(a.on, lang), name: nm(a.by),
                  state: a.status === "in" ? "" : w("takenSuffix") })}</li>))}
            </ul>)}
        </div>
      </Card>
    </div>
  );
}

/** `#/pterms/person/<id>`: the terms in force on a date with an
 * explain drawer, the versions, the category. HR proposes, the General
 * manager decides, the person reads their own. */
export function PersonPage(p: { employeeId: string }) {
  const { lang, w } = useW();
  const { data, state } = useDemo();
  const [open, setOpen] = useDrawerParam("pt-terms");
  const today = data.people.asOf;
  const [on, setOn] = useState(today);
  const person = data.people.person(p.employeeId);
  if (person === null || !mayOpenPerson(data, state, p.employeeId)) {
    return seatOf(state.role) === "none" ? <Outside /> : (
      <Page id="pt-nf" title={w("title")}>
        <p className={s.note} role="status">{w("notFound")}</p></Page>);
  }
  const own = personFor(data, state.role) === p.employeeId &&
    seatOf(state.role) === "own";
  const base = baseTerms(person);
  const inForce = termsOn(base, state.ptChanges, p.employeeId, on);
  const now = termsOn(base, state.ptChanges, p.employeeId, today).terms;
  const all = state.ptChanges.filter((c) => c.employeeId === p.employeeId
    && (!own || c.status === "signed"));
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const c = inForce.change;
  return (
    <Page id="pt-ph" title={own ? w("myTitle")
      : w("personTitle", { name: person.name[lang] })}
    lede={own ? w("mineLede") : w("personLede")}
    back={own ? undefined : { label: w("navPeople"),
      href: hrefOf("pterms", "people") }}>
      <div data-testid="pt-in-force">
        <Card container pad="md">
          <div className={s.stack}>
            <SectionHeader level={2} title={w("asOfDate")} />
            <div className={s.row}>
              <input className={s.input} type="date" value={on}
                aria-label={w("asOfDate")}
                onChange={(e) => setOn(e.target.value === "" ? today
                  : e.target.value)} />
              <StatusChip tone="neutral" quiet>{inForce.number === 0
                ? w("version0") : w("versionN", { n: inForce.number })}
              </StatusChip>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setOpen(true)}>{w("explainTerms")}</button>
            </div>
            <Facts t={inForce.terms} />
          </div>
        </Card>
      </div>
      <Category employeeId={p.employeeId} />
      <Card container pad="md">
        <div className={s.stack}>
          <SectionHeader level={2} title={w("history")} />
          {all.length === 0 ? <Empty compact title={w("noRows")} /> : (
            <ul className={s.list} data-testid="pt-versions">
              {all.map((x) => <Line key={x.id} c={x} />)}</ul>)}
        </div>
      </Card>
      {mayEdit(state) && openChange(state.ptChanges, p.employeeId) ===
        null && <Propose key={JSON.stringify(now)}
        employeeId={p.employeeId} from={now} />}
      <p className={s.muted}>
        <a href={hrefOf("pterms")}>{w("companyPolicy")}</a></p>
      <Drawer open={open} onClose={() => setOpen(false)}
        title={w("explainTitle")}
        lede={`${person.name[lang]} · ${formatDate(on, lang)}`}>
        {c === null ? <p>{w("exFile")}</p> : (
          <div className={s.stack}>
            <p>{w("exVersion", { n: inForce.number,
              date: formatDate(c.effectiveOn, lang) })}</p>
            <p>{w("exProposed", { name: nm(c.proposedBy),
              date: formatDate(c.proposedOn, lang) })}</p>
            {c.decidedBy !== null && c.decidedOn !== null && (
              <p>{w("exSigned", { name: nm(c.decidedBy),
                date: formatDate(c.decidedOn, lang) })}</p>)}
            <p>{w("exWhy", { reason: c.reason })}</p>
          </div>)}
      </Drawer>
    </Page>
  );
}
