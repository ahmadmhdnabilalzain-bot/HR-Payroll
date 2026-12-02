import { useState } from "react";
import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDayMonth } from "../i18n/format";
import { parseAmountInput } from "../i18n/amount-input";
import { useLocale } from "../i18n/LocaleProvider";
import type { MidRow, MidRun } from "../payfx/midmonth";
import {
  midMonthExplain,
  midMonthPayExplain,
} from "../payfx/midmonth-explain";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import {
  Avatar,
  Card,
  SectionHeader,
  StatusChip,
} from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Empty, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { useMidRun } from "./model";
import { midPolicyOf, type MidPolicy } from "./state";
import s from "./midmonth.module.css";

const amountOf = (text: string): bigint | null => {
  try {
    return parseAmountInput(text);
  } catch {
    return null;
  }
};

/**
 * `#/midmonth`: the policy for a salary change dated inside the run
 * month (PAY-031), the changes HR enters and the General manager signs
 * off, and what each does to the run month's payslip. A flag only by
 * default. Every figure opens the explain drawer; every action writes
 * an audit line.
 */
export function MidMonthChange(_p: ViewProps) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = midPolicyOf(state);
  const [policy, setPolicy] = useState<MidPolicy>(now);
  const run = useMidRun();
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{t("midmonth.outside")}</p>;
  }
  const may = state.role === "hr" && !state.readOnly;
  const last = state.midPolicy.at(-1);
  const save = (): void => {
    dispatch({ type: "midmonth-policy", by: personFor(data, state.role),
      on: data.people.asOf, value: policy });
    toast.show(t("midmonth.saved"));
  };
  return (
    <div className={s.frame}>
      <PageHead title={t("midmonth.title")} lede={t("midmonth.lede")} />
      {!may && <p className={s.muted}>{t("midmonth.readOnly")}</p>}
      <Card pad="md">
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          save();
        }}>
          <fieldset className={s.form}>
            <legend><strong>{t("midmonth.policyLegend")}</strong></legend>
            {(["flag", "prorate"] as const).map((k) => (
              <label key={k} className={s.choice} data-on={policy === k}>
                <span><input type="radio" name="mid-policy" value={k}
                  checked={policy === k} disabled={!may}
                  onChange={() => setPolicy(k)} />{" "}
                <strong>{t(k === "flag" ? "midmonth.flag"
                  : "midmonth.prorate")}</strong></span>
                <span className={s.muted}>{t(k === "flag"
                  ? "midmonth.flagDoes" : "midmonth.prorateDoes")}</span>
              </label>))}
          </fieldset>
          {may && <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("midmonth.save")}</button>}
        </form>
      </Card>
      <p className={s.muted}>{last === undefined ? t("midmonth.noVersion")
        : t("midmonth.version", { n: last.version, on: last.on })}</p>
      {run !== null && <Changes run={run} may={may} />}
    </div>
  );
}

function Changes(p: { run: MidRun; may: boolean }) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { run } = p;
  const day = (iso: string) => formatDayMonth(iso, lang);
  const name = (id: string) => data.employee(id).name[lang];
  const sign = (id: string): void => {
    dispatch({ type: "midmonth-signoff", id,
      by: personFor(data, state.role), on: data.people.asOf });
    toast.show(t("midmonth.signed"));
  };
  return (
    <>
      {p.may && <Enter run={run} />}
      <div data-testid="midmonth-list">
        <Card as="section" labelledBy="mid-list" pad="md">
          <SectionHeader level={2} id="mid-list"
            title={t("midmonth.listTitle", { month: run.month })} />
          {run.rows.length === 0 ? (
            <Empty compact art="calendar" title={t("midmonth.listNone")} />
          ) : (
            <div className={s.list}>
              {run.rows.map((r) => (
                <Row key={r.id} r={r} run={run} name={name(r.employeeId)}
                  day={day} may={state.role === "gm" && !state.readOnly}
                  onSign={() => sign(r.id)} />))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function Row(p: { r: MidRow; run: MidRun; name: string;
  day: (iso: string) => string; may: boolean; onSign: () => void }) {
  const { t, lang } = useLocale();
  const { data, state } = useDemo();
  const { r } = p;
  const ch = state.midChanges.find((x) => x.id === r.id)!;
  const sp = r.split;
  const en = data.employee(r.employeeId).name.en;
  const status = ch.signedBy === null ? t("midmonth.waiting")
    : t("midmonth.signedBy", { who: data.employee(ch.signedBy).name[lang],
      on: ch.signedOn ?? "" });
  return (
    <div data-testid={`midmonth-row-${r.id}`}>
    <Card as="article" pad="md">
        <div className={s.cardHead}>
          <a className={s.who} href={hrefOf("people", r.employeeId)}>
            <Avatar id={r.employeeId} name={p.name} size={32} />
            <span>{p.name}</span></a>
          <span>{t("midmonth.from", { on: p.day(sp.effective) })}</span>
        </div>
        <dl className={s.facts}>
          <div><dt>{t("midmonth.oldRate")}</dt>
            <dd><Money value={sp.monthlyBefore} size="sm" tween={false} />
            </dd></div>
          <div><dt>{t("midmonth.newRate")}</dt>
            <dd><Money value={fils(sp.new.basicRate + sp.new.allowanceRate)}
              size="sm" tween={false} /></dd></div>
          <div><dt>{t("midmonth.days")}</dt>
            <dd>{t("midmonth.daysAt", { old: sp.old.days,
              new: sp.new.days })}</dd></div>
          <div><dt>{t("midmonth.prorated")}</dt>
            <dd><Explainable explanation={midMonthPayExplain(r, en,
              p.run.scope)}>
              <Money value={sp.total} size="sm" tween={false} />
            </Explainable></dd></div>
          <div><dt>{t("midmonth.netChange")}</dt>
            <dd><Explainable explanation={midMonthExplain(r, en,
              p.run.scope)}>
              <Money value={fils(r.netAfter - r.netBefore)} size="sm"
                tween={false} />
            </Explainable></dd></div>
        </dl>
        <p className={s.muted}>{ch.reason} {status}</p>
        {!r.applied && <p><StatusChip tone="attention">
          {t("midmonth.flagOnly")}</StatusChip>{" "}
        <span className={s.muted}>{t("midmonth.ifProrated")}{" "}
          <Money value={fils(r.netIfProrated - r.netBefore)} size="sm"
            tween={false} /></span></p>}
        {ch.signedBy === null && p.may && (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={p.onSign}>{t("midmonth.signOff")}</button>
          </div>)}
    </Card>
    </div>
  );
}

function Enter(p: { run: MidRun }) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { run } = p;
  const [who, setWho] = useState("");
  const [basic, setBasic] = useState("");
  const [allow, setAllow] = useState("");
  const [eff, setEff] = useState("");
  const [why, setWhy] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const me = run.people.find((x) => x.employeeId === who);
  const submit = (): void => {
    const nb = amountOf(basic);
    const na = amountOf(allow);
    if (me === undefined) return setErr(t("midmonth.errPerson"));
    if (nb === null || nb <= 0n) return setErr(t("midmonth.errBasic"));
    if (na === null) return setErr(t("midmonth.errAllowance"));
    if (eff < run.window.from || eff > run.window.to) {
      return setErr(t("midmonth.errDate", { from: run.window.from,
        to: run.window.to }));
    }
    if (nb === me.basic && na === me.allowances) {
      return setErr(t("midmonth.errSame"));
    }
    if (run.rows.some((r) => r.employeeId === who) ||
      state.midChanges.some((c) => c.employeeId === who &&
        c.effective >= run.window.from && c.effective <= run.window.to)) {
      return setErr(t("midmonth.errTwice"));
    }
    setErr(null);
    dispatch({ type: "midmonth-add", employeeId: who, newBasic: fils(nb),
      newAllowances: fils(na), effective: eff, reason: why.trim(),
      by: personFor(data, state.role), on: data.people.asOf });
    toast.show(t("midmonth.entered"));
    setBasic("");
    setAllow("");
    setEff("");
    setWhy("");
  };
  return (
    <Card as="section" labelledBy="mid-enter" pad="md">
      <SectionHeader level={2} id="mid-enter"
        title={t("midmonth.enterTitle")} />
      <form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}>
        <label className={s.field}>
          <strong>{t("midmonth.person")}</strong>
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">{t("midmonth.choose")}</option>
            {run.people.map((x) => (
              <option key={x.employeeId} value={x.employeeId}>
                {data.employee(x.employeeId).name[lang]}</option>))}
          </select>
        </label>
        {me !== undefined && <p className={s.muted}>
          {t("midmonth.now")}{" "}
          <Money value={me.basic} size="sm" tween={false} />{" + "}
          <Money value={me.allowances} size="sm" tween={false} /></p>}
        <label className={s.field}>
          <strong>{t("midmonth.newBasic")}</strong>
          <input type="text" inputMode="decimal" value={basic}
            onChange={(e) => setBasic(e.target.value)} />
        </label>
        <label className={s.field}>
          <strong>{t("midmonth.newAllowances")}</strong>
          <input type="text" inputMode="decimal" value={allow}
            onChange={(e) => setAllow(e.target.value)} />
        </label>
        <label className={s.field}>
          <strong>{t("midmonth.effective")}</strong>
          <input type="date" value={eff} min={run.window.from}
            max={run.window.to} onChange={(e) => setEff(e.target.value)} />
        </label>
        <label className={s.field}>
          <strong>{t("midmonth.reason")}</strong>
          <input type="text" value={why}
            onChange={(e) => setWhy(e.target.value)} />
        </label>
        {err !== null && <p role="alert" className={s.error}>{err}</p>}
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("midmonth.enter")}</button>
      </form>
    </Card>
  );
}
