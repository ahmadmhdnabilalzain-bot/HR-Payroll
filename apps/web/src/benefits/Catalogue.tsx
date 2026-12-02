import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { Empty, PageHead } from "../ui/templates";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { aedInput, filsOf, parseAmount } from "./amount";
import {
  BENEFIT_TYPES,
  checkItem,
  FREQUENCIES,
  type BenefitType,
  type CatalogueEntry,
  type CatalogueInput,
  type ItemProblem,
} from "./catalogue";
import type { Frequency } from "./model";
import s from "./benefits.module.css";
import { type BenWordKey, useBenWords } from "./words";

const TYPE_KEY: Record<BenefitType, BenWordKey> = {
  allowance: "type_allowance", insurance: "type_insurance",
  leisure: "type_leisure", learning: "type_learning",
  travel: "type_travel", other: "type_other",
};
const FREQ_KEY: Record<Frequency, BenWordKey> = {
  once: "freq_once", monthly: "freq_monthly", yearly: "freq_yearly",
};
const ERR_KEY: Record<ItemProblem, BenWordKey> = {
  name: "err_name", grades: "err_grades", value: "err_value",
  dates: "err_dates",
};

/** The form's text. Grades and value stay text until they are checked. */
interface Form {
  name: string; nameAr: string; type: BenefitType; min: string; max: string;
  value: string; freq: Frequency; start: string; end: string;
}

function formOf(i: CatalogueEntry | null, today: string): Form {
  if (i === null) {
    return { name: "", nameAr: "", type: "allowance", min: "1", max: "12",
      value: "", freq: "yearly", start: today, end: "" };
  }
  return { name: i.name, nameAr: i.nameAr, type: i.type,
    min: String(i.minGrade), max: String(i.maxGrade),
    value: aedInput(i.costFils), freq: i.frequency, start: i.startsOn,
    end: i.endsOn ?? "" };
}

/** Whole digits as a number; NaN for anything else (checked next). */
const intOf = (t: string): number => /^\d+$/.test(t.trim())
  ? Number(t.trim()) : Number.NaN;

/** The form as a catalogue line, or the first problem in it. */
function lineOf(f: Form): CatalogueInput | ItemProblem {
  const cost = parseAmount(f.value);
  if (cost === null) return "value";
  const input: CatalogueInput = {
    name: f.name.trim(), nameAr: f.nameAr.trim(), type: f.type,
    minGrade: intOf(f.min), maxGrade: intOf(f.max), costFils: cost,
    frequency: f.freq, startsOn: f.start.trim(),
    endsOn: f.end.trim() === "" ? null : f.end.trim(),
  };
  return checkItem(input) ?? input;
}

/** HR and the General manager set the catalogue. Every change is one
 * audit line and one action. */
export function CataloguePage() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const w = useBenWords();
  const today = data.people.asOf;
  const formId = useId();
  const listId = useId();
  const [editId, setEditId] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const ro = state.readOnly;
  const edit = state.benItems.find((i) => i.id === editId) ?? null;
  const done = (): void => {
    setEditId(null);
    setRound((n) => n + 1);
  };
  return (
    <div>
      <PageHead title={w("catTitle")} lede={w("catLede")} />
      <Card as="section" labelledBy={formId} container pad="md">
        <SectionHeader id={formId} level={2}
          title={w(edit === null ? "addTitle" : "editTitle")} />
        <ItemForm key={`${editId ?? "new"}-${round}`} edit={edit}
          today={today} disabled={ro}
          onSave={(input) => {
            if (edit === null) {
              dispatch({ type: "ben-item-add", item: input,
                by: state.role, on: today });
            } else {
              dispatch({ type: "ben-item-edit", id: edit.id, item: input,
                by: state.role, on: today });
            }
            done();
          }}
          onCancel={done} />
      </Card>
      <Card as="section" labelledBy={listId} container pad="md">
        <SectionHeader id={listId} level={2} title={w("catTitle")} />
        {state.benItems.length === 0 ? <Empty compact title={w("noItems")} />
          : (
            <ul className={s.list}>
              {state.benItems.map((i) => {
                const open = i.endsOn === null || i.endsOn >= today;
                return (
                  <li key={i.id} className={s.row}>
                    <span className={s.rowText}>
                      <strong>{lang === "ar" ? i.nameAr : i.name}</strong>
                      <span className={s.meta}>
                        {w(TYPE_KEY[i.type])} · {w(FREQ_KEY[i.frequency])} · {w(
                          "grades", { min: i.minGrade, max: i.maxGrade })} · {w(
                          "range", { start: i.startsOn, end: i.endsOn ?? w(
                            "endOpen") })}
                      </span>
                      <StatusChip tone={open ? "positive" : "neutral"}>
                        {w(open ? "st_open" : "st_ended")}
                      </StatusChip>
                    </span>
                    <span className={s.rowActions}>
                      {i.costFils === 0 ? <span className={s.meta}>
                        {w("noValue")}</span> : (
                        <Money value={filsOf(i.costFils)} size="md" />
                      )}
                      <Button variant="secondary" disabled={ro}
                        onClick={() => setEditId(i.id)}>{w("edit")}</Button>
                      {open && (
                        <Button variant="quiet" disabled={ro}
                          onClick={() => dispatch({ type: "ben-item-end",
                            id: i.id, name: i.name, by: state.role,
                            on: today })}>
                          {w("end")}</Button>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
      </Card>
      <p className={s.meta}>{w("demoNote")}</p>
    </div>
  );
}

function ItemForm(p: { edit: CatalogueEntry | null; today: string;
  disabled: boolean; onSave(i: CatalogueInput): void; onCancel(): void }) {
  const w = useBenWords();
  const { state } = useDemo();
  // While amounts are hidden the value box shows the mask and is locked,
  // so no figure sits in an input (as ui/AmountInput does).
  const masked = amountsHidden(state);
  const [f, setF] = useState<Form>(() => formOf(p.edit, p.today));
  const [err, setErr] = useState<ItemProblem | null>(null);
  const set = (k: keyof Form) => (e: ChangeEvent<HTMLInputElement
    | HTMLSelectElement>) => setF({ ...f, [k]: e.currentTarget.value } as Form);
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const r = lineOf(f);
    if (typeof r === "string") {
      setErr(r);
      return;
    }
    setErr(null);
    p.onSave(r);
  };
  const dis = p.disabled;
  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <label className={s.field}>{w("fName")}
        <input className={s.input} value={f.name} disabled={dis}
          onChange={set("name")} /></label>
      <label className={s.field}>{w("fNameAr")}
        <input className={s.input} value={f.nameAr} disabled={dis}
          onChange={set("nameAr")} /></label>
      <label className={s.field}>{w("fType")}
        <select className={s.input} value={f.type} disabled={dis}
          onChange={set("type")}>
          {BENEFIT_TYPES.map((t) => (
            <option key={t} value={t}>{w(TYPE_KEY[t])}</option>
          ))}
        </select></label>
      <label className={s.field}>{w("fMin")}
        <input className={s.input} inputMode="numeric" value={f.min}
          disabled={dis} onChange={set("min")} /></label>
      <label className={s.field}>{w("fMax")}
        <input className={s.input} inputMode="numeric" value={f.max}
          disabled={dis} onChange={set("max")} /></label>
      <label className={s.field}>{w("fValue")}
        <input className={s.input} inputMode="decimal"
          value={masked && f.value !== "" ? MONEY_MASK : f.value}
          readOnly={masked} disabled={dis} onChange={set("value")} />
      </label>
      <label className={s.field}>{w("fFreq")}
        <select className={s.input} value={f.freq} disabled={dis}
          onChange={set("freq")}>
          {FREQUENCIES.map((x) => (
            <option key={x} value={x}>{w(FREQ_KEY[x])}</option>
          ))}
        </select></label>
      <label className={s.field}>{w("fStart")}
        <input className={s.input} value={f.start} disabled={dis}
          onChange={set("start")} /></label>
      <label className={s.field}>{w("fEnd")}
        <input className={s.input} value={f.end} disabled={dis}
          onChange={set("end")} /></label>
      {err !== null && <p className={s.error} role="alert">{w(ERR_KEY[err])}
      </p>}
      <div className={s.actions}>
        <Button type="submit" variant="primary" disabled={dis}>
          {w(p.edit === null ? "add" : "save")}</Button>
        {p.edit !== null && (
          <Button type="button" variant="secondary" onClick={p.onCancel}>
            {w("cancel")}</Button>
        )}
      </div>
    </form>
  );
}
