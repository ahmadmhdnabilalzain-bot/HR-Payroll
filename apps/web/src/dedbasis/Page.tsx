import { useState } from "react";
import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { DedRun } from "../payfx/dedbasis";
import { dedbasisExplain } from "../payfx/dedbasis-explain";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import {
  BPS_MAX,
  bpsFromPercent,
  DED_TYPES,
  isCurrent,
  percentText,
  type BasisChoice,
  type DedPolicy,
  type DedType,
} from "./model";
import { dedPolicyOf } from "./state";
import { useDedRun } from "./useDedRun";
import s from "./dedbasis.module.css";

const TYPE_KEY = { fine: "dedbasis.typeFine", loan: "dedbasis.typeLoan",
  advance: "dedbasis.typeAdvance", correction: "dedbasis.typeCorrection",
  other: "dedbasis.typeOther" } as const;

const OPT_KEY = { current: "dedbasis.optCurrent",
  basic: "dedbasis.optBasic", gross: "dedbasis.optGross",
  net: "dedbasis.optNet" } as const;

const WORD_KEY = { basic: "dedbasis.basisBasic",
  gross: "dedbasis.basisGross", net: "dedbasis.basisNet" } as const;

/**
 * `#/dedbasis`: what each kind of deduction is taken from (PAY-032),
 * a company policy per deduction type, and what it would take in the
 * October run. The default keeps every deduction as it is today. Every
 * figure opens the explain drawer; every save writes an audit line.
 */
export function DeductionBasis(_p: ViewProps) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const saved = dedPolicyOf(state);
  const [draft, setDraft] = useState<DedPolicy>(saved);
  const [pct, setPct] = useState<Record<DedType, string>>(() =>
    Object.fromEntries(DED_TYPES.map((k) =>
      [k, percentText(saved[k].bps)])) as Record<DedType, string>);
  const run = useDedRun(draft);
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{t("dedbasis.outside")}</p>;
  }
  const may = state.role === "hr" && !state.readOnly;
  const last = state.dedBasis.at(-1);
  const set = (k: DedType, basis: BasisChoice, text: string): void => {
    const bps = Math.min(BPS_MAX, bpsFromPercent(text));
    setPct({ ...pct, [k]: text });
    setDraft({ ...draft, [k]: basis === "current"
      ? { basis: "current", bps: 0 } : { basis, bps } });
  };
  const save = (): void => {
    dispatch({ type: "dedbasis-policy", by: personFor(data, state.role),
      on: data.people.asOf, policy: draft });
    toast.show(t("dedbasis.saved"));
  };
  return (
    <div className={s.frame}>
      <PageHead title={t("dedbasis.title")} lede={t("dedbasis.lede")} />
      {!may && <p className={s.muted}>{t("dedbasis.readOnly")}</p>}
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        {DED_TYPES.map((k) => (
          <Card key={k} pad="md" container className={s.kind}>
            <fieldset className={s.fieldset} data-testid={`ded-type-${k}`}>
              <legend className={s.legend}>{t(TYPE_KEY[k])}</legend>
              {isCurrent(saved[k]) && <p className={s.muted}>
                {t("dedbasis.current")}</p>}
              <label className={s.field}>
                <strong>{t("dedbasis.basisLabel")}</strong>
                <select value={draft[k].basis} disabled={!may}
                  aria-label={`${t(TYPE_KEY[k])}: ${t("dedbasis.basisLabel")}`}
                  onChange={(e) => set(k, e.target.value as BasisChoice,
                    pct[k])}>
                  {(["current", "basic", "gross", "net"] as const).map((o) =>
                    <option key={o} value={o}>{t(OPT_KEY[o])}</option>)}
                </select>
              </label>
              {!isCurrent(draft[k]) && (
                <label className={s.field}>
                  <strong>{t("dedbasis.percentLabel")}</strong>
                  <input type="number" min={0} max={100} step="0.01"
                    inputMode="decimal" value={pct[k]} disabled={!may}
                    aria-label={`${t(TYPE_KEY[k])}: ` +
                      t("dedbasis.percentLabel")}
                    onChange={(e) => set(k, draft[k].basis, e.target.value)}
                  />
                  <span className={s.muted}>{t("dedbasis.percentHelp")}</span>
                </label>)}
            </fieldset>
          </Card>))}
        {may && <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("dedbasis.save")}</button>}
      </form>
      <p className={s.muted}>{last === undefined ? t("dedbasis.noVersion")
        : t("dedbasis.version", { n: last.version, on: last.on })}</p>
      {run !== null && <Rows run={run} />}
    </div>
  );
}

function Rows(p: { run: DedRun }) {
  const { t, lang } = useLocale();
  const { data } = useDemo();
  const { run } = p;
  return (
    <Card as="section" labelledBy="dedbasis-list" pad="md" container
      className={s.listCard}>
      <div data-testid="dedbasis-list">
        <SectionHeader id="dedbasis-list" level={2}
          title={t("dedbasis.listTitle", { month: run.month })} />
        <p className={s.note}>{t("dedbasis.draftNote")}</p>
        {DED_TYPES.map((k) => {
          const rows = run.rows.filter((r) => r.type === k);
          return (
            <div key={k} className={s.group} data-testid={`ded-list-${k}`}>
              <SectionHeader level={3} title={t(TYPE_KEY[k])} />
              {rows.length === 0 ? (
                <Empty compact title={t("dedbasis.nobody",
                  { month: run.month })} />
              ) : (
                <div className={s.list}>
                  <div className={`${s.row} ${s.head}`} aria-hidden="true">
                    <span>{t("dedbasis.colPerson")}</span>
                    <span>{t("dedbasis.colToday")}</span>
                    <span>{t("dedbasis.colUnder")}</span>
                    <span className={s.end}>{t("dedbasis.colChange")}</span>
                  </div>
                  {rows.map((r) => {
                    const name = data.employee(r.employeeId).name;
                    return (
                      <div key={`${r.employeeId}-${r.ref}`} className={s.row}
                        data-testid={`ded-row-${r.employeeId}-${r.ref}`}>
                        <a className={s.who}
                          href={hrefOf("people", r.employeeId)}>
                          {name[lang]}</a>
                        <span><Money value={r.takenBefore} size="sm"
                          tween={false} /></span>
                        <span><Money value={r.takenAfter} size="sm"
                          tween={false} /></span>
                        <span className={s.end}>
                          <Explainable explanation={dedbasisExplain(r,
                            name.en, run.scope)}>
                            <Money value={fils(r.netAfter - r.netBefore)}
                              size="sm" tween={false} signed />
                          </Explainable>
                        </span>
                        <span className={s.wide}>
                          {r.basis === null ? t("dedbasis.keepsCurrent")
                            : t("dedbasis.takenFrom",
                              { basis: t(WORD_KEY[r.basis]) })}
                          {" · "}{r.label}</span>
                        {r.deferred > 0n && (
                          <span className={s.wide}>{t("dedbasis.deferred")}
                            {" "}<Money value={r.deferred} size="sm"
                              tween={false} /></span>)}
                      </div>
                    );
                  })}
                </div>)}
            </div>);
        })}
        <div className={s.sums}>
          <StatTile flat label={t("dedbasis.sumBefore")}
            value={<Money value={run.netBefore} size="md" tween={false} />} />
          <StatTile flat label={t("dedbasis.sumAfter")}
            value={<Money value={run.netAfter} size="md" tween={false} />} />
        </div>
      </div>
    </Card>
  );
}
