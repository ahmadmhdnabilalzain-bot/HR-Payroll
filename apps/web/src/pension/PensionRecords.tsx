import type { GpssaRegime } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { emirateName } from "../emirati/data";
import { sitesOf } from "../emirati/model";
import { useEmirati } from "../emirati/useEmirati";
import s from "../intel/workforce/intel.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { useMaskText } from "../ui/mask";
import { Money } from "../ui/Money";
import { pensionExplain } from "./explain";
import type { PensionRow } from "./model";
import { usePension, usePensionSteps } from "./use";
import { useWords, type Say, type WordKey } from "./words";

/**
 * On `#/intel/pension`, inside the UAE-national card: each national's
 * site, emirate, fund, first-insured cohort (HR records it), status and
 * the shares worked out "as we read it". With Compute pension off it
 * says so, and no figure is shown.
 */

const COHORTS: readonly [GpssaRegime | "", WordKey][] = [
  ["", "co.none"], ["law7-1999", "co.l7"], ["dl57-2023", "co.dl57"]];

function fundWord(code: string | null): WordKey {
  if (code === null) return "fund.unknown";
  return code === "AD" ? "fund.adpf" : "fund.gpssa";
}

function Status(p: { row: PensionRow; say: Say; lang: "en" | "ar" }) {
  const o = p.row.pension;
  const mask = useMaskText();
  if (o.status === "computed") return (
    <StatusChip tone="positive" quiet>{p.say("st.computed")}</StatusChip>);
  return (
    <span data-not-computed="">
      <StatusChip tone="attention" quiet>{p.say("st.notComputed")}
      </StatusChip>
      {o.status === "not-computed" && <span className={s.muted}>
        {" "}{mask(o.reason[p.lang])}</span>}
    </span>);
}

function Shares(p: { row: PensionRow; say: Say; lang: "en" | "ar" }) {
  const o = p.row.pension;
  if (o.status !== "computed") {
    return <><td className={s.num}>-</td><td className={s.num}>-</td>
      <td className={s.num}>-</td></>;
  }
  const who = { id: p.row.employeeId, name: p.row.name[p.lang] };
  const cell = (k: "employee" | "employer" | "gov", v: typeof o.employee) =>
    <td className={s.num}><Explainable explanation={pensionExplain(k, o,
      who, p.say)}><Money value={v} size="sm" tween={false} />
    </Explainable></td>;
  return <>{cell("employee", o.employee)}
    {cell("employer", o.employerPayable)}{cell("gov", o.govSupport)}</>;
}

export function PensionRecords() {
  const e = useEmirati();
  const say = useWords();
  const view = usePension();
  const steps = usePensionSteps();
  const text = new Map(sitesOf(e.seed.people).map((x) => [x.key, x.text]));
  const rows = view.rows.filter((r) => r.national);
  const on = view.settings.computePension;
  const t = view.totals;
  return (
    <section aria-labelledby="pr-h" data-pension-records="">
      <Card container pad="md">
      <SectionHeader level={3} id="pr-h" title={say("rec.title")} />
      {!on && <p className={s.warn} role="note" data-pension-off="">
        {say("rec.off")}</p>}
      <p className={s.muted}>{say("rec.asRead")}</p>
      {rows.length === 0 ? <p className={s.muted}>{say("rec.none")}</p>
        : <div className={s.tableWrap}><table className={s.table}>
          <caption className="visually-hidden">{say("rec.title")}</caption>
          <thead><tr>
            {(["rec.person", "rec.site", "rec.emirate", "rec.fund",
              "rec.cohort", "rec.status"] as const).map((k) =>
              <th key={k} scope="col">{say(k)}</th>)}
            {(["rec.employee", "rec.employer", "rec.gov"] as const).map(
              (k) => <th key={k} scope="col" className={s.num}>{say(k)}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.employeeId} data-person={r.employeeId}
                data-status={r.pension.status}>
                <th scope="row">{r.name[e.lang]}</th>
                <td>{text.get(r.site) ?? r.site}</td>
                <td>{r.emirate === null ? say("fund.unknown")
                  : emirateName(r.emirate, e.lang)}</td>
                <td>{say(fundWord(r.emirate))}</td>
                <td><select className={s.input} disabled={!steps.may}
                  aria-label={say("rec.cohortFor",
                    { name: r.name[e.lang] })}
                  value={r.cohort ?? ""}
                  onChange={(ev) => steps.setCohort(r.employeeId,
                    ev.target.value === "" ? null
                      : ev.target.value as GpssaRegime)}>
                  {COHORTS.map(([v, k]) => <option key={k} value={v}>
                    {say(k)}</option>)}</select></td>
                <td><Status row={r} say={say} lang={e.lang} /></td>
                <Shares row={r} say={say} lang={e.lang} />
              </tr>))}
          </tbody>
          {t.pensionComputed > 0 && <tfoot><tr>
            <th scope="row" colSpan={6}>{say("rec.totals")}</th>
            <td className={s.num}><Money value={t.employee} size="sm"
              tween={false} /></td>
            <td className={s.num}><Money value={t.employerPayable}
              size="sm" tween={false} /></td>
            <td className={s.num}><Money value={t.govSupport} size="sm"
              tween={false} /></td></tr></tfoot>}
        </table></div>}
      </Card>
    </section>
  );
}
