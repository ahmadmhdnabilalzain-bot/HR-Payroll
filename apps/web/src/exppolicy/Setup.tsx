import { useState } from "react";
import { fils, formatAed } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import tpl from "../ui/templates/templates.module.css";
import { AmountInput } from "../ui/AmountInput";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import { categoryChoices, categoryLabel, mayOffice } from "./model";
import { policyOf, type OverLimit, type PolicyRuleRow } from "./state";
import { useSay } from "./words";
import s from "./exppolicy.module.css";

interface Draft {
  category: string;
  grade: string;
  perItem: string;
  monthly: string;
  receipt: string;
  over: OverLimit;
}

const text = (v: number | null): string => v === null ? ""
  : formatAed(fils(BigInt(v))).replace(/^AED\s*/, "")
    .replace(/,/g, "");

const toDraft = (r: PolicyRuleRow): Draft => ({ category: r.category,
  grade: r.grade === null ? "" : String(r.grade),
  perItem: text(r.perItemMax), monthly: text(r.monthlyMax),
  receipt: text(r.receiptAbove), over: r.overLimit });

/** Empty is "no limit"; anything else must be an AED amount. */
function amount(t: string): number | null | "bad" {
  if (t.trim() === "") return null;
  try {
    return Number(parseAmountInput(t));
  } catch {
    return "bad";
  }
}

/**
 * `#/exppolicy/setup`: the limits for each category and grade, the
 * receipt rule and what happens over a limit. Saved as a new version;
 * always opens for HR and the General manager, on or off.
 */
export function Setup() {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = policyOf(state);
  const [on, setOn] = useState(now.enabled);
  const [rows, setRows] = useState<Draft[]>(now.rules.map(toDraft));
  const [err, setErr] = useState<string | null>(null);
  if (!mayOffice(state)) {
    return <p className={s.muted}>{say("outside")}</p>;
  }
  const may = !state.readOnly;
  const cats = categoryChoices();
  const grades = data.grades.ladder().map((g) => g.grade);
  const set = (i: number, p: Partial<Draft>): void =>
    setRows(rows.map((r, j) => j === i ? { ...r, ...p } : r));
  const save = (): void => {
    const out: PolicyRuleRow[] = [];
    const seen = new Set<string>();
    for (const r of rows) {
      const a = [amount(r.perItem), amount(r.monthly), amount(r.receipt)];
      if (a.includes("bad")) return setErr(say("set.badAmount"));
      const id = `${r.category}|${r.grade}`;
      if (seen.has(id)) return setErr(say("set.dupRule"));
      seen.add(id);
      out.push({ category: r.category,
        grade: r.grade === "" ? null : Number(r.grade),
        perItemMax: a[0] as number | null,
        monthlyMax: a[1] as number | null,
        receiptAbove: a[2] as number | null, overLimit: r.over });
    }
    setErr(null);
    dispatch({ type: "exp-policy-save", by: personFor(data, state.role),
      on: data.people.asOf, enabled: on, rules: out });
    toast.show(say("set.saved"));
  };
  return (
    <div className={tpl.page}>
      <PageHead title={say("set.title")} lede={say("set.lede")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <Card pad="md" container>
          <label className={s.check}>
            <input type="checkbox" checked={on} disabled={!may}
              onChange={(e) => setOn(e.target.checked)} />
            <span><strong>{say("set.on")}</strong></span>
          </label>
          <p className={s.muted}>{say("set.onHelp")}</p>
        </Card>
        <SectionHeader level={2} title={say("set.rules")} />
        {rows.map((r, i) => (
          <Card key={i} pad="md" container>
            <fieldset className={s.rule}>
              <label className={s.field}>{say("set.category")}
                <select value={r.category} disabled={!may}
                  onChange={(e) => set(i, { category: e.target.value })}>
                  {cats.map((c) => <option key={c.code} value={c.code}>
                    {categoryLabel(c.code, lang, c.en)}</option>)}
                </select></label>
              <label className={s.field}>{say("set.grade")}
                <select value={r.grade} disabled={!may}
                  onChange={(e) => set(i, { grade: e.target.value })}>
                  <option value="">{say("set.allGrades")}</option>
                  {grades.map((g) => <option key={g} value={g}>
                    {say("set.gradeN", { n: g })}</option>)}
                </select></label>
              <AmountInput className={s.field} label={say("set.perItem")}
                value={r.perItem} placeholder={say("set.noLimit")}
                disabled={!may}
                onChange={(v) => set(i, { perItem: v })} />
              <AmountInput className={s.field} label={say("set.monthly")}
                value={r.monthly} placeholder={say("set.noLimit")}
                disabled={!may}
                onChange={(v) => set(i, { monthly: v })} />
              <AmountInput className={s.field} label={say("set.receipt")}
                value={r.receipt} placeholder={say("set.noLimit")}
                disabled={!may}
                onChange={(v) => set(i, { receipt: v })} />
              <label className={s.field}>{say("set.over")}
                <select value={r.over} disabled={!may}
                  onChange={(e) => set(i,
                    { over: e.target.value as OverLimit })}>
                  <option value="flag">{say("set.flag")}</option>
                  <option value="block">{say("set.block")}</option>
                </select></label>
              {may && <button type="button"
                className={`${b.btn} ${b.quiet}`}
                onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                {say("set.remove")}</button>}
            </fieldset>
          </Card>))}
        {may && (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setRows([...rows, { category: cats[0]?.code
                ?? "", grade: "", perItem: "", monthly: "", receipt: "",
              over: "flag" }])}>{say("set.add")}</button>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("set.save")}</button>
          </div>)}
        {err !== null && <p role="alert" className={s.error}>{err}</p>}
        <p className={s.muted}>{say("set.note")}</p>
      </form>
      <Card as="section" labelledBy="exp-vers" pad="md" informational>
        <SectionHeader level={2} id="exp-vers"
          title={say("set.versions")} />
        {state.expPolicy.length === 0
          ? <p className={s.muted}>{say("set.noVersion")}</p> : (
            <ul className={s.hist}>
              {[...state.expPolicy].reverse().map((v) => (
                <li key={v.version}>{say("set.version", { n: v.version,
                  on: v.on, state: say(v.enabled ? "set.stateOn"
                    : "set.stateOff"), count: v.rules.length })}</li>))}
            </ul>)}
      </Card>
    </div>
  );
}
