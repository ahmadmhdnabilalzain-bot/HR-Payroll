import { useState } from "react";
import type { Fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import type { DemoData } from "../demo/data/types";
import type { RoleKey } from "../demo/data/shifts-types";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useShiftsAct } from "./act";
import { extraExplanation } from "./explain";
import { buildView, isPublished, type Scope } from "./model";
import { doer, Ids } from "./ops";
import type { Issue } from "./rotation";
import { applyAudit, applyRotationOps } from "./rotation-ops";
import { planRotation, type Plan } from "./rotation-plan";
import { templatesOf } from "./rotation-templates";
import type { Where } from "./route";
import s from "./shifts.module.css";
import { Card } from "../ui/kit";

const SKIP = { leave: "rot.skipLeave", away: "rot.skipAway",
  holiday: "rot.skipHoliday" } as const;

const nameOf = (d: DemoData, id: string): string =>
  d.shifts.people.find((x) => x.id === id)?.name ?? id;

/** One thing the cycle would do to rest, in words. */
export function issueText(d: DemoData, t: T, i: Issue, max: number,
  minRest: number): string {
  const name = nameOf(d, i.employeeId);
  const day = d.shifts.lib.dayWord(i.dates[0]!);
  if (i.code === "consecutive") {
    return t("rot.iRun", { name, n: i.amount, day, max });
  }
  if (i.code === "rest") {
    return t("rot.iRest", { name, hours: d.shifts.lib.hoursOf(i.amount),
      a: day, b: d.shifts.lib.dayWord(i.dates[1]!),
      min: d.shifts.lib.hoursOf(minRest) });
  }
  return t("rot.iRestDay", { name, day });
}

/** The first Monday that is not published and not in the past. */
function firstOpenMonday(d: DemoData, v: ReturnType<typeof buildView>,
  branchId: string): string {
  const mondays = d.shifts.lib.datesOf(d.shifts.from, d.shifts.weeks)
    .filter((x) => d.shifts.lib.dow(x) === 0);
  return mondays.find((m) => m > d.shifts.asOf && !isPublished(v, d,
    branchId, m)) ?? mondays[mondays.length - 1]!;
}

function Preview(p: { plan: Plan; max: number; scope: Scope;
  branchId: string; from: string }) {
  const { data: d, state } = useDemo();
  const { t } = useLocale();
  const v = buildView(d, state.shifts);
  const { plan } = p;
  const total = plan.extras.reduce((n, e) => n + e.extra.amount, 0n) as Fils;
  const by = new Map(plan.gen.entries.map((e) => [`${e.employeeId}|${e.date}`,
    e]));
  const word = (id: string, date: string): string => {
    const e = by.get(`${id}|${date}`)!;
    return e.skipped !== null ? t(SKIP[e.skipped])
      : e.shiftId === null ? t("rot.off")
        : d.shifts.shifts.find((x) => x.id === e.shiftId)?.label ?? "";
  };
  const issues = plan.gen.issues.map((i) => issueText(d, t, i, p.max,
    v.settings.minRestMinutes));
  return (
    <section className={s.section} aria-labelledby="rp-h">
      <h3 className={s.h2} id="rp-h">{t("rot.previewTitle")}</h3>
      {plan.dates.length === 0 ? <p className={s.muted}>
        {t("rot.noDates")}</p> : (
        <div className={s.scroll} role="region" tabIndex={0}
          aria-label={t("rot.previewScroll")}>
          <table className={s.grid}>
            <caption className="visually-hidden">{t("rot.previewTitle")}
            </caption>
            <thead><tr><th scope="col">{t("rot.person")}</th>
              {plan.dates.map((x) => <th key={x} scope="col">
                {d.shifts.lib.dayWord(x).slice(0, 7)}</th>)}</tr></thead>
            <tbody>{plan.people.map((x) => (
              <tr key={x.id}><th scope="row">{x.name}</th>
                {plan.dates.map((date) => <td key={date}>
                  {word(x.id, date)}</td>)}</tr>))}</tbody>
          </table>
        </div>
      )}
      <dl className={s.strip}>
        <div><dd>{plan.writes.length}</dd><dt>{t("rot.daysToWrite")}</dt>
        </div>
        <div><dd>{plan.gapHoursBefore} / {plan.gapHoursAfter}</dd>
          <dt>{t("rot.gapHours")}</dt></div>
        <div><dd>{plan.newWarnings.length}</dd><dt>{t("rot.newChecks")}</dt>
        </div>
        {p.scope.sawCost && <div><dd><Explainable explanation={
          extraExplanation(`shifts:rotation:${p.branchId}:${p.from}`,
            t("rot.extraTitle"), d.shifts.branch(p.branchId).name,
            plan.extras)}><Money value={total} size="md" tween={false} />
        </Explainable></dd><dt>{t("rot.extraPay")}</dt></div>}
      </dl>
      <p className={s.muted}>{t("rot.left", { leave: plan.skips.leave,
        away: plan.skips.away, holiday: plan.skips.holiday })}
      {plan.publishedWeeks.length > 0 && ` ${t("rot.publishedLeft", {
        n: plan.publishedWeeks.length })}`}</p>
      {issues.length > 0 && <ul className={s.why}>{issues.map((x) => (
        <li key={x}>{x}</li>))}</ul>}
      {plan.newGaps.length > 0 && <ul className={s.why}>
        {plan.newGaps.map((g) => <li key={g.id}>{t("rot.newGap", {
          what: d.shifts.lib.gapWords(g) })}</li>)}</ul>}
    </section>
  );
}

/** Pick a template, a team and dates; see it; put it on as a draft. */
export function RotationPlan(p: { where: Where; scope: Scope }) {
  const { data: d, state } = useDemo();
  const { t } = useLocale();
  const act = useShiftsAct();
  const v = buildView(d, state.shifts);
  const branchId = p.where.branchId;
  const tpls = templatesOf(state.shifts, t);
  const roles = [...new Set(d.shifts.people.filter((x) => x.branchId ===
    branchId).map((x) => x.role))];
  const [tplId, setTplId] = useState("rot-4-2");
  const [team, setTeam] = useState("all");
  const [from, setFrom] = useState(() => firstOpenMonday(d, v, branchId));
  const [weeks, setWeeks] = useState(2);
  const [stagger, setStagger] = useState(1);
  const [base, setBase] = useState(1);
  const [max, setMax] = useState(6);
  const tpl = tpls.find((x) => x.id === tplId) ?? tpls[0]!;
  const input = { cycle: tpl.days, branchId, from, weeks, stagger,
    role: (team === "all" ? "all" : team) as RoleKey | "all",
    base: base - 1, maxConsecutive: max };
  const plan = planRotation(d, v, input);
  const me = personFor(d, state.role);
  const go = (): void => {
    const ids = new Ids(state.shifts.nextN);
    act(applyRotationOps(d, v, ids, doer(d, state.role, me), plan, tpl,
      branchId, from, weeks), applyAudit(d, t, tpl.name, branchId, from,
      plan.writes.length), t("rot.toastApplied", { n: plan.writes.length }));
  };
  const may = p.scope.canPlan(branchId);
  return (
    <section className={s.section} aria-labelledby="rpl-h">
      <h2 className={s.h2} id="rpl-h">{t("rot.planTitle")}</h2>
      <p className={s.muted}>{t("rot.planLede")}</p>
      <div className={s.form}>
        <label className={s.field}><span>{t("rot.fTemplate")}</span>
          <select value={tplId} aria-label={t("rot.fTemplate")}
            onChange={(e) => setTplId(e.target.value)}>
            {tpls.map((x) => <option key={x.id} value={x.id}>{x.name}
            </option>)}</select></label>
        <label className={s.field}><span>{t("rot.fTeam")}</span>
          <select value={team} aria-label={t("rot.fTeam")}
            onChange={(e) => setTeam(e.target.value)}>
            <option value="all">{t("rot.teamAll", { branch: d.shifts
              .branch(branchId).name })}</option>
            {roles.map((r) => <option key={r} value={r}>{t("rot.teamRole", {
              role: d.shifts.roleWord[r] })}</option>)}</select></label>
        <label className={s.field}><span>{t("rot.fStart")}</span>
          <input type="date" value={from} min={d.shifts.from}
            onChange={(e) => setFrom(e.target.value)} /></label>
        <label className={s.field}><span>{t("rot.fWeeks")}</span>
          <input type="number" min={1} max={8} value={weeks}
            onChange={(e) => setWeeks(Math.min(8, Math.max(1,
              Number(e.target.value) || 1)))} /></label>
        <label className={s.field}><span>{t("rot.fBase")}</span>
          <input type="number" min={1} max={tpl.days.length} value={base}
            onChange={(e) => setBase(Math.min(tpl.days.length, Math.max(1,
              Number(e.target.value) || 1)))} /></label>
        <label className={s.field}><span>{t("rot.fStagger")}</span>
          <input type="number" min={0} max={27} value={stagger}
            onChange={(e) => setStagger(Math.min(27, Math.max(0,
              Number(e.target.value) || 0)))} /></label>
        <label className={s.field}><span>{t("rot.fMax")}</span>
          <input type="number" min={1} max={14} value={max}
            aria-label={t("rot.fMax")}
            onChange={(e) => setMax(Math.min(14, Math.max(1,
              Number(e.target.value) || 1)))} /></label>
      </div>
      <Preview plan={plan} max={max} scope={p.scope} branchId={branchId}
        from={from} />
      {may ? (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={plan.writes.length === 0} onClick={go}>
            {t("rot.apply")}</button>
          {plan.writes.length === 0 && <span className={s.muted}>
            {t("rot.nothing")}</span>}
        </div>
      ) : <p className={s.muted}>{t("rot.hrOnly")}</p>}
      {(state.shifts.rotRuns ?? []).length > 0 && (
        <Card pad="none" container>
          <ul className={s.list} aria-label={t("rot.runsTitle")}>
          {(state.shifts.rotRuns ?? []).slice(0, 5).map((r) => (
            <li key={r.id} className={s.item}>{t("rot.runLine", {
              name: tpls.find((x) => x.id === r.templateId)?.name ??
                r.templateId, branch: d.shifts.branch(r.branchId).name,
              n: r.people.length, from: d.shifts.lib.dayWord(r.from),
              days: r.days })}</li>))}
        </ul></Card>
      )}
    </section>
  );
}
