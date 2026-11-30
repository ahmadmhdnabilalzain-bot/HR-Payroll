import { useMemo, useState } from "react";
import { CrmTemplate, type CrmField, type CrmTemplateEdits }
  from "../api/contract";
import { Btn, Pick, Problems, Text, Tick } from "./setup-bits";
import { issueLines } from "./setup-util";
import type { Crm } from "./useCrm";
import s from "./crm-setup.module.css";

const blankField = (): CrmField => ({ key: "", label: { en: "", ar: "" },
  type: "text", required: false, options: [], appliesTo: "both" });

/** The Custom fields editor: key, label, type, choices, where it shows. */
export function FieldsEditor(p: { crm: Crm; edits: CrmTemplateEdits | null;
  save: (e: CrmTemplateEdits) => void }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const [rows, setRows] = useState<CrmField[]>(() => tpl.fields);
  const lines = useMemo(() => {
    const r = CrmTemplate.safeParse({ ...tpl, fields: rows });
    return r.success ? [] : issueLines(r.error, say);
  }, [rows, tpl, say]);
  const patch = (i: number, f: Partial<CrmField>): void =>
    setRows(rows.map((r, j) => (j === i ? { ...r, ...f } : r)));
  const types: [string, string][] = (["text", "number", "date", "money",
    "choice"] as const).map((t) => [t, say(`set.type.${t}`)]);
  const where: [string, string][] = (["lead", "opportunity", "both"] as
    const).map((t) => [t, say(`set.apply.${t}`)]);
  return (
    <section className={s.panel} aria-labelledby="set-fields">
      <h2 className={s.h2} id="set-fields">{say("set.fields")}</h2>
      <p className={s.muted}>{say("set.fieldsHelp")}</p>
      {rows.length === 0 ? <p className={s.muted}>{say("set.f.none")}</p>
        : null}
      {rows.map((f, i) => (
        <div key={i} className={s.item} role="group"
          aria-label={say("set.f.row", { n: i + 1 })}>
          <h3 className={s.h3}>{say("set.f.row", { n: i + 1 })}</h3>
          <div className={s.grid}>
            <Text label={`${say("set.f.key")} (${i + 1})`} value={f.key}
              dir="ltr" onChange={(v) => patch(i, { key: v })} />
            <Text label={`${say("set.f.en")} (${i + 1})`} value={f.label.en}
              onChange={(v) => patch(i, { label: { ...f.label, en: v } })} />
            <Text label={`${say("set.f.ar")} (${i + 1})`} value={f.label.ar}
              dir="rtl"
              onChange={(v) => patch(i, { label: { ...f.label, ar: v } })} />
            <Pick label={`${say("set.f.type")} (${i + 1})`} value={f.type}
              options={types} onChange={(v) => patch(i,
                { type: v as CrmField["type"] })} />
            <Pick label={`${say("set.f.applies")} (${i + 1})`}
              value={f.appliesTo} options={where} onChange={(v) => patch(i,
                { appliesTo: v as CrmField["appliesTo"] })} />
          </div>
          <Tick label={`${say("set.f.required")} (${i + 1})`}
            on={f.required} onChange={(v) => patch(i, { required: v })} />
          {f.type !== "choice" ? null : (
            <fieldset className={s.group}>
              <legend>{say("set.f.options")}</legend>
              {f.options.map((o, j) => (
                <div key={j} className={s.grid}>
                  <Text label={`${say("set.f.optValue")} (${i + 1}.${j + 1})`}
                    value={o.value} dir="ltr" onChange={(v) => patch(i,
                      { options: f.options.map((x, n) => (n === j
                        ? { ...x, value: v } : x)) })} />
                  <Text label={`${say("set.f.en")} (${i + 1}.${j + 1})`}
                    value={o.label.en} onChange={(v) => patch(i,
                      { options: f.options.map((x, n) => (n === j
                        ? { ...x, label: { ...x.label, en: v } } : x)) })} />
                  <Text label={`${say("set.f.ar")} (${i + 1}.${j + 1})`}
                    value={o.label.ar} dir="rtl" onChange={(v) => patch(i,
                      { options: f.options.map((x, n) => (n === j
                        ? { ...x, label: { ...x.label, ar: v } } : x)) })} />
                  <Btn aria={`${say("set.remove")} ${say("set.f.opt",
                    { n: j + 1 })} (${i + 1})`} onClick={() => patch(i,
                    { options: f.options.filter((_, n) => n !== j) })}>
                    {say("set.remove")}</Btn>
                </div>))}
              <Btn aria={`${say("set.f.addOpt")} (${i + 1})`}
                onClick={() => patch(i, { options: [...f.options,
                  { value: "", label: { en: "", ar: "" } }] })}>
                {say("set.f.addOpt")}</Btn>
            </fieldset>)}
          <div className={s.row}>
            <Btn aria={`${say("set.remove")} ${say("set.f.row",
              { n: i + 1 })}`}
              onClick={() => setRows(rows.filter((_, j) => j !== i))}>
              {say("set.remove")}</Btn>
          </div>
        </div>))}
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.row}>
        <Btn onClick={() => setRows([...rows, blankField()])}>
          {say("set.f.add")}</Btn>
        <Btn primary disabled={lines.length > 0}
          onClick={() => p.save({ ...(p.edits ?? {}), fields: rows })}>
          {say("set.save")}</Btn>
      </div>
    </section>
  );
}
