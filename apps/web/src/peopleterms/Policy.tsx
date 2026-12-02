import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Drawer, useDrawerParam } from "../ui/Drawer";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { mayEdit } from "./access";
import {
  DEFAULT_POLICY,
  type PolicyEdit,
  type PolicyError,
  policyOn,
  validatePolicy,
} from "./model";
import { payPolicyOf } from "../hrflags/state";
import { Page } from "./Shell";
import { useW, type WordKey } from "./strings";
import s from "./pterms.module.css";

const ERR: Record<PolicyError, WordKey> = { overtimeMin: "errOvMin",
  overtimeRound: "errOvRound", rounding: "errOvRound", cap: "errCap",
  deduction: "errDeduct", accounts: "errCap", effective: "errEffective" };

/** `#/pterms`: the company payroll policy defaults, versioned. HR saves
 * a new version; the General manager reads. */
export function PolicyPage() {
  const { lang, w } = useW();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [open, setOpen] = useDrawerParam("pt-policy");
  const today = data.people.asOf;
  const inForce = policyOn(state.ptPolicy, today);
  const v = inForce.values;
  const last = state.ptPolicy.at(-1);
  const [form, setForm] = useState({ min: String(v.overtimeMinMinutes),
    step: String(v.overtimeRoundMinutes), mode: v.overtimeRounding,
    cap: v.oneOffCap ?? "", days: String(v.unjustifiedDeductionDays),
    acc: v.accountsPolicy, from: today });
  const [errs, setErrs] = useState<PolicyError[]>([]);
  const pay = payPolicyOf(state);
  const hide = amountsHidden(state);
  const who = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const edit: PolicyEdit = { overtimeMinMinutes: Number(form.min),
    overtimeRoundMinutes: Number(form.step), overtimeRounding: form.mode,
    oneOffCap: form.cap.trim() === "" ? null : form.cap.trim(),
    unjustifiedDeductionDays: Number(form.days),
    accountsPolicy: form.acc };
  const save = (): void => {
    const e = validatePolicy(edit, form.from, last?.effectiveOn ?? null);
    setErrs(e);
    if (e.length > 0) return;
    dispatch({ type: "pt-policy-save", values: edit,
      effectiveOn: form.from, by: personFor(data, state.role),
      on: today });
    toast.show(w("policySaved"));
  };
  const fact = (k: WordKey, val: React.ReactNode) => (
    <><dt>{w(k)}</dt><dd>{val}</dd></>);
  const num = (id: string, k: WordKey, key: "min" | "step" | "days") => (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{w(k)}</label>
      <input id={id} className={s.input} type="number" value={form[key]}
        disabled={!mayEdit(state)}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>);
  const ver = inForce.version;
  return (
    <Page id="pt-h" title={w("policyTitle")} lede={w("lede")} links>
      <div data-testid="pt-policy-now">
        <Card container pad="md">
          <div className={s.stack}>
            <SectionHeader level={2} title={w("policyIn", {
              date: formatDate(today, lang) })} />
            <dl className={s.facts}>
              {fact("ovMin", v.overtimeMinMinutes)}
              {fact("ovRound", v.overtimeRoundMinutes)}
              {fact("ovMode", w(v.overtimeRounding))}
              {fact("cap", v.oneOffCap === null ? w("capNone")
                : <Money value={parseAmountInput(v.oneOffCap)} size="sm" />)}
              {fact("deduct", v.unjustifiedDeductionDays)}
              {fact("accounts", w(v.accountsPolicy === "uae" ? "accUae"
                : "accAny"))}
              {fact("payAccount", pay.noAccountPolicy)}
              {fact("cutoff", pay.cutoffDay === null ? w("cutoffNone")
                : pay.cutoffDay)}
            </dl>
            <p className={s.muted}>{w("inPaySettings")}:{" "}
              <a href={hrefOf("paypolicy")}>{w("openPaySettings")}</a></p>
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setOpen(true)}>{w("explain")}</button></div>
          </div>
        </Card>
      </div>
      {mayEdit(state) && (
        <Card container pad="md">
          <form className={s.stack} aria-label={w("savePolicy")}
            onSubmit={(e) => { e.preventDefault(); save(); }}>
            {num("pt-min", "ovMin", "min")}
            {num("pt-step", "ovRound", "step")}
            <div className={s.field}>
              <label className={s.label} htmlFor="pt-mode">{w("ovMode")}
              </label>
              <select id="pt-mode" className={s.input} value={form.mode}
                onChange={(e) => setForm({ ...form,
                  mode: e.target.value as PolicyEdit["overtimeRounding"] })}>
                {(["down", "nearest", "up"] as const).map((m) => (
                  <option key={m} value={m}>{w(m)}</option>))}
              </select>
            </div>
            <div className={s.field}>
              <label className={s.label} htmlFor="pt-cap">{w("capInput")}
              </label>
              <input id="pt-cap" className={s.input} inputMode="decimal"
                value={hide ? MONEY_MASK : form.cap} readOnly={hide}
                onChange={(e) => setForm({ ...form,
                  cap: e.target.value })} />
            </div>
            {num("pt-days", "deduct", "days")}
            <div className={s.field}>
              <label className={s.label} htmlFor="pt-acc">{w("accounts")}
              </label>
              <select id="pt-acc" className={s.input} value={form.acc}
                onChange={(e) => setForm({ ...form,
                  acc: e.target.value as PolicyEdit["accountsPolicy"] })}>
                <option value="uae">{w("accUae")}</option>
                <option value="any">{w("accAny")}</option>
              </select>
            </div>
            <div className={s.field}>
              <label className={s.label} htmlFor="pt-from">
                {w("effectiveOn")}</label>
              <input id="pt-from" className={s.input} type="date"
                value={form.from} onChange={(e) => setForm({ ...form,
                  from: e.target.value })} />
            </div>
            {errs.length > 0 && (
              <ul className={`${s.history} ${s.alert}`} role="alert">
                {errs.map((e) => <li key={e}>{w(ERR[e])}</li>)}</ul>)}
            <div className={s.row}>
              <button type="submit" className={`${b.btn} ${b.primary}`}>
                {w("savePolicy")}</button></div>
          </form>
        </Card>
      )}
      <Card container pad="md">
        <div className={s.stack}>
          <SectionHeader level={2} title={w("policyHistory")} />
          {state.ptPolicy.length === 0 ? (
            <p className={s.muted}>{w("policyNoVersion")}</p>
          ) : (
            <ul className={s.list} data-testid="pt-policy-versions">
              {state.ptPolicy.map((x) => (
                <li key={x.version} className={s.item}>
                  {w("policyVersion", { n: x.version,
                    date: formatDate(x.effectiveOn, lang),
                    saved: formatDate(x.on, lang), name: who(x.by) })}
                </li>))}
            </ul>)}
        </div>
      </Card>
      <Drawer open={open} onClose={() => setOpen(false)}
        title={w("policyExplainTitle")}>
        <p>{ver === null ? w("policyExplainBase")
          : w("policyExplainVer", { n: ver.version,
            date: formatDate(ver.effectiveOn, lang),
            saved: formatDate(ver.on, lang), name: who(ver.by) })}</p>
        <p className={s.muted}>{v === DEFAULT_POLICY ? w("policyNoVersion")
          : ""}</p>
      </Drawer>
    </Page>
  );
}
