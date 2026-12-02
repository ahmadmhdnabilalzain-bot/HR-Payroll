import { fils, GCC_PACKS, type Fils } from "@payroll/engine";
import { gccFor, type GccOutcome } from "@payroll/demo-data/gcc-lines";
import { useState } from "react";
import { Explainable } from "../components/explain";
import { gccName } from "../emirati/data";
import { sitesOf } from "../emirati/model";
import { useEmirati } from "../emirati/useEmirati";
import s from "../intel/workforce/intel.module.css";
import { dayText } from "../people/words";
import { useDemo } from "../demo/state";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK, useMaskText } from "../ui/mask";
import { gccExplain } from "./explain";
import { runOfTenant } from "./source";
import { HOME_COUNTRIES, isHomeCountry, type HomeCountry }
  from "./state";
import { usePension, usePensionSteps } from "./use";
import { useWords, type Say } from "./words";

/**
 * On `#/intel/pension`, under the UAE-national card: GCC nationals on
 * the run with their home-scheme shares "as we read it", a worked
 * example (the demo run has no GCC national), what stays Not computed
 * and the sources. With Compute pension off nothing is computed.
 */

type Lang = "en" | "ar";

function Outcome(p: { o: GccOutcome; lang: Lang; say: Say;
  who: { id: string; name: string } }) {
  const o = p.o;
  const mask = useMaskText();
  if (o.status === "computed") {
    return <><td><StatusChip tone="positive" quiet>
      {p.say("st.computed")}</StatusChip></td>
      <td className={s.num}><Explainable explanation={gccExplain(
        "employee", o, p.who, p.say)}><Money value={o.result.employee}
        size="sm" tween={false} /></Explainable></td>
      <td className={s.num}><Explainable explanation={gccExplain(
        "employer", o, p.who, p.say)}><Money value={o.result.employer}
        size="sm" tween={false} /></Explainable></td></>;
  }
  return <><td data-not-computed="">
    <StatusChip tone="attention" quiet>{p.say("st.notComputed")}
    </StatusChip>
    {o.status === "not-computed" && <span className={s.muted}>
      {" "}{mask(o.reason[p.lang])}</span>}</td>
  <td className={s.num}>-</td><td className={s.num}>-</td></>;
}

function HomeSelect(p: { value: string; label: string; say: Say;
  lang: Lang; disabled: boolean; noneOff?: boolean;
  onPick: (c: HomeCountry | null) => void }) {
  return (
    <select className={s.input} disabled={p.disabled}
      aria-label={p.label} value={p.value}
      onChange={(ev) => p.onPick(isHomeCountry(ev.target.value)
        ? ev.target.value : null)}>
      <option value="" disabled={p.noneOff}>{p.say("gcc.homeNone")}
      </option>
      {HOME_COUNTRIES.map((c) => <option key={c} value={c}>
        {gccName(c, p.lang)}</option>)}
    </select>);
}

const toFils = (text: string): Fils | null => {
  const n = Number(text);
  return text.trim() === "" || !Number.isFinite(n) || n <= 0 ? null
    : fils(BigInt(Math.round(n * 100)));
};

function Example(p: { on: boolean; say: Say; lang: Lang }) {
  const run = runOfTenant();
  const [country, setCountry] = useState("");
  const [wage, setWage] = useState("10000");
  const hidden = amountsHidden(useDemo().state);
  const f = toFils(wage);
  const home = isHomeCountry(country) ? country : null;
  const out: GccOutcome | null = !p.on || f === null || home === null
    ? null : gccFor({ year: run.year, month: run.month, monthlyBasic: f,
      monthlyWage: f, fixedAllowance: fils(0n) }, { settings: {
      computePension: true, difcEmployer: false }, emirate: null,
    homeCountry: home });
  const who = { id: "example", name: p.say("gcc.exSubject") };
  return (
    <div data-gcc-example="">
     <Card variant="flat" container pad="md">
      <SectionHeader level={3} title={p.say("gcc.exTitle")} />
      <p className={s.muted}>{p.say("gcc.exLede")}</p>
      {!p.on && <p className={s.warn} role="note" data-gcc-off="">
        {p.say("gcc.off")}</p>}
      <label>{p.say("gcc.exCountryLabel")}{" "}
        <HomeSelect value={country} say={p.say} lang={p.lang}
          label={p.say("gcc.exCountry")} disabled={!p.on}
          onPick={(c) => setCountry(c ?? "")} /></label>{" "}
      <label>{p.say("gcc.exWageLabel")}{" "}
        <input className={s.input} min="0" step="0.01" dir="ltr"
          type={hidden ? "text" : "number"}
          inputMode="decimal" disabled={!p.on}
          value={hidden ? MONEY_MASK : wage} readOnly={hidden}
          aria-label={p.say("gcc.exWage")}
          onChange={(ev) => setWage(ev.target.value)} /></label>
      {p.on && f === null && <p className={s.muted}>{p.say("gcc.exBad")}
      </p>}
      {p.on && f !== null && home === null && <p className={s.muted}>
        {p.say("gcc.exPick")}</p>}
      {out !== null && <div className={s.tableWrap}><table
        className={s.table}><caption className="visually-hidden">
          {p.say("gcc.exTitle")}</caption>
      <thead><tr><th scope="col">{p.say("gcc.status")}</th>
        <th scope="col" className={s.num}>{p.say("gcc.employee")}</th>
        <th scope="col" className={s.num}>{p.say("gcc.employer")}</th>
      </tr></thead>
      <tbody><tr data-status={out.status}><Outcome o={out} lang={p.lang}
        say={p.say} who={who} /></tr></tbody></table>
      {out.status === "computed" && <p className={s.muted}>
        {p.say("gcc.due", { date: dayText(out.result.dueBy, p.lang) })}
      </p>}</div>}
     </Card>
    </div>);
}

function Stays(p: { say: Say; lang: Lang }) {
  const run = runOfTenant();
  const mask = useMaskText();
  const sample = fils(1000000n);
  const sources = new Map<string, string>();
  for (const pack of GCC_PACKS) {
    for (const x of Object.values(pack.params)) {
      if (x.source !== null) sources.set(x.source.url, x.source.note);
    }
  }
  return (
    <Card variant="flat" informational pad="md">
     <div data-gcc-stays="">
      <SectionHeader level={3} title={p.say("gcc.stays")} />
      <p className={s.muted}>{p.say("gcc.staysLede")}</p>
      <ul className={s.list}>
        {HOME_COUNTRIES.map((c) => {
          const o = gccFor({ year: run.year, month: run.month,
            monthlyBasic: sample, monthlyWage: sample,
            fixedAllowance: fils(0n) }, { settings: {
            computePension: true, difcEmployer: false }, emirate: null,
          homeCountry: c });
          return <li key={c} className={s.item} data-country={c}>
            <span><strong>{gccName(c, p.lang)}</strong>{" "}
              {o.status === "not-computed" ? mask(o.reason[p.lang])
                : p.say("gcc.staysOk")}</span></li>;
        })}
      </ul>
      <SectionHeader level={3} title={p.say("gcc.sources")} />
      <ul className={s.list}>
        {[...sources].map(([url, note]) => <li key={url}
          className={s.item}><span>{mask(note)}</span></li>)}
      </ul>
     </div>
    </Card>);
}

export function GccRecords() {
  const e = useEmirati();
  const say = useWords();
  const view = usePension();
  const steps = usePensionSteps();
  const text = new Map(sitesOf(e.seed.people).map((x) => [x.key, x.text]));
  const rows = view.rows.filter((r) => r.gccNational);
  const on = view.settings.computePension;
  const t = view.totals;
  const derived = new Map(e.recs.map((r) => [r.id, r.gccCountry]));
  return (
    <section aria-labelledby="gcc-rec-h" data-gcc-records="">
      <Card container pad="md">
      <SectionHeader level={3} id="gcc-rec-h" title={say("gcc.title")} />
      <p className={s.muted}>{say("gcc.lede")}</p>
      {!on && <p className={s.warn} role="note" data-gcc-off="">
        {say("gcc.off")}</p>}
      <p className={s.muted}>{say("gcc.asRead")}</p>
      {on && rows.length === 0 && <p className={s.muted}>
        {say("gcc.none")}</p>}
      {rows.length > 0 && <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">{say("gcc.title")}
          </caption>
          <thead><tr>
            {(["gcc.person", "gcc.site", "gcc.home", "gcc.status"] as
              const).map((k) => <th key={k} scope="col">{say(k)}</th>)}
            {(["gcc.employee", "gcc.employer"] as const).map((k) =>
              <th key={k} scope="col" className={s.num}>{say(k)}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const name = r.name[e.lang];
              return (
                <tr key={r.employeeId} data-person={r.employeeId}
                  data-status={r.gcc.status}>
                  <th scope="row">{name}</th>
                  <td>{text.get(r.site) ?? r.site}</td>
                  <td><HomeSelect value={r.homeCountry ?? ""} say={say}
                    lang={e.lang} disabled={!steps.may}
                    noneOff={isHomeCountry(derived.get(r.employeeId) ??
                      null)}
                    label={say("gcc.homeFor", { name })}
                    onPick={(c) => steps.setHomeCountry(r.employeeId,
                      c)} /></td>
                  <Outcome o={r.gcc} lang={e.lang} say={say}
                    who={{ id: r.employeeId, name }} />
                </tr>);
            })}
          </tbody>
          {t.gccComputed > 0 && <tfoot><tr>
            <th scope="row" colSpan={4}>{say("gcc.totals")}</th>
            <td className={s.num}><Money value={t.gccEmployee} size="sm"
              tween={false} /></td>
            <td className={s.num}><Money value={t.gccEmployer} size="sm"
              tween={false} /></td></tr></tfoot>}
        </table></div>}
      <Example on={on} say={say} lang={e.lang} />
      {on && <Stays say={say} lang={e.lang} />}
      </Card>
    </section>
  );
}
