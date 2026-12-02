import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { DateField } from "../people/DateField";
import { Outside } from "../shell/Outside";
import { tenantCompany } from "../tenant/company";
import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { mayRead } from "./access";
import { personExplain, totalExplain } from "./explain";
import { peopleOf } from "./ledger";
import { liabilityOf, whyNotRange } from "./model";
import { PostingPanel } from "./Posting";
import { useWords } from "./words";
import s from "./gratacc.module.css";

const firstOf = (iso: string): string => `${iso.slice(0, 7)}-01`;

/**
 * `#/gratacc`: the gratuity liability report for a chosen date or
 * range. Each person's computed entitlement at the start and the end,
 * the change, the total; every figure opens its working; CSV, Excel and
 * PDF come from the same rows. The ledger posting setting sits above
 * the table. HR and the General manager only (the IT manager sees no
 * pay); Hide amounts masks every figure and every file.
 */
export function GratuityReport() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const today = data.payCalendar().asOf;
  const [from, setFrom] = useState(firstOf(today));
  const [to, setTo] = useState(today);
  const people = useMemo(() => peopleOf(data), [data]);
  const why = whyNotRange(from, to);
  const method = state.gratAcc.method;
  const l = useMemo(() => why === null
    ? liabilityOf(people, from, to, method) : null,
  [people, from, to, method, why]);
  if (!mayRead(state)) return <Outside />;
  const day = (iso: string): string => formatDate(iso, lang);
  const emp = new Map(tenantCompany().employees.map((e) => [e.id, e]));
  const name = (ref: string): string => data.employee(ref).name[lang];
  const dept = (ref: string): string => data.employee(ref).department[lang];
  const rows: Cell[][] = (l?.rows ?? []).map((r) => [name(r.ref),
    dept(r.ref), { fils: fils(r.opening) }, { fils: fils(r.closing) },
    { fils: fils(r.change), signed: true }, say(`out.${r.outcome}`)]);
  const meta = (
    <div className={s.form} aria-label={say("range.title")}>
      <div className={s.grid2}>
        <div className={s.field}>{say("range.from")}
          <DateField label={say("range.from")} value={from} min="2000-01-01"
            max="2035-12-31" today={today} onChange={setFrom} /></div>
        <div className={s.field}>{say("range.to")}
          <DateField label={say("range.to")} value={to} min="2000-01-01"
            max="2035-12-31" today={today} onChange={setTo} /></div>
      </div>
      <p className={s.muted}>{why === null ? say("range.one")
        : <span role="alert">{say(`range.${why}`)}</span>}</p>
    </div>
  );
  return (
    <ReportPage id="ga-title" title={say("page.title")}
      period={l === null ? say("page.lede") : say("csv.period",
        { from: day(from), to: day(to) })}
      meta={meta}
      framed
      crumbs={[{ label: say("page.back"), href: hrefOf("reports") }]}
      {...(l === null ? {} : { figure: { label: say("sum.closing",
        { date: day(to) }), value: <Money value={fils(l.closing)}
        size="lg" tween={false} />, swap: `${from}:${to}:${method}`,
      explanation: totalExplain(l, day, name, say) },
      total: [say("col.total"), "", { fils: fils(l.opening) },
        { fils: fils(l.closing) }, { fils: fils(l.change), signed: true },
        ""],
      foot: say("x.people", { n: l.rows.length }) })}
      chart={<>
        <p className={s.honest}>{say("page.basis")}</p>
        {l !== null && <p className={s.muted}>
          {say("sum.opening", { date: day(l.openingAsOf) })}{": "}
          <Money value={fils(l.opening)} size="sm" tween={false} />{" · "}
          {say("sum.change")}{": "}
          <Money value={fils(l.change)} size="sm" tween={false} signed />
        </p>}
        <PostingPanel />
      </>}
      columns={[{ label: say("col.person") }, { label: say("col.dept") },
        { label: say("sum.opening", { date: l === null ? ""
          : day(l.openingAsOf) }), end: true, money: true },
        { label: say("sum.closing", { date: day(to) }), end: true,
          money: true },
        { label: say("col.change"), end: true, money: true },
        { label: say("col.note") }]}
      rows={rows}
      explain={(i, j) => {
        if (l === null || j !== 3) return undefined;
        if (i === l.rows.length) return totalExplain(l, day, name, say);
        const r = l.rows[i];
        const e = r === undefined ? undefined : emp.get(r.ref);
        return r === undefined || e === undefined ? undefined
          : personExplain(r, { name: name(r.ref), joined: e.joiningDate,
            basic: e.basicMonthly, workerClass: e.workerClass }, l, day,
          say);
      }}
      rowHref={(i) => {
        const r = l?.rows[i];
        return r === undefined ? undefined : hrefOf("people", r.ref);
      }}
      {...(l !== null && l.rows.length === 0
        ? { note: say("page.none") } : {})}
      csvName="gratuity-liability.csv" />
  );
}
