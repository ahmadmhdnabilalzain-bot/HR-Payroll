import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { plainAmt, tryAmt, whole } from "./amount";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { AmountInput, crumb, Page, Tabs, WhyLine } from "./Bits";
import { UNITS } from "./units";
import { PART_KINDS, type PartFields, type PartKind } from "./model";
import { partFields } from "./reduce-master";
import type { Host } from "./rules";
import type { Mfg } from "./useMfg";
import { partOf } from "./world";
import s from "./mfg.module.css";

/** `#/mfg/parts/new` and `#/mfg/parts/<id>/edit`. */
export function PartForm(p: { st: Mfg; id: string }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const was = partOf(m, p.id);
  const [f, setF] = useState({ code: was?.code ?? "", name: was?.name ?? "",
    nameAr: was?.nameAr ?? "", unit: was?.unit ?? "each",
    kind: (was?.kind ?? "raw") as PartKind,
    cost: plainAmt(was?.stdCost ?? 0), lead: String(was?.leadDays ?? 7),
    lot: String(was?.lotSize ?? 1), safety: String(was?.safety ?? 0),
    open: String(was?.opening ?? 0), stockCode: was?.stockCode ?? "",
    supplier: was?.supplier ?? "" });
  const set = (k: keyof typeof f, v: string): void => setF({ ...f, [k]: v });
  if (p.id !== "" && was === undefined) {
    return <Page title={say("part.title")}><Tabs at="parts" say={say} />
      <p className={s.muted}>{say("part.gone")}</p></Page>;
  }
  const made = f.kind !== "raw";
  const fields: PartFields = { code: f.code, name: f.name,
    nameAr: f.nameAr, unit: f.unit, kind: f.kind,
    stdCost: made ? 0 : tryAmt(f.cost) ?? -1, leadDays: whole(f.lead),
    lotSize: whole(f.lot), safety: whole(f.safety),
    stockCode: f.stockCode, supplier: f.supplier };
  const clean = partFields(st.state as unknown as Host, fields, p.id);
  const opening = whole(f.open);
  const bad = clean === null || opening < 0;
  const touched = f.code !== "" || f.name !== "";
  const save = (): void => {
    if (bad || !st.canWork) return;
    if (was === undefined) {
      const id = `part-${m.next.part}`;
      st.act({ type: "mfg-part-add", fields: clean, opening, by: st.me,
        on: st.today });
      toast.show(say("part.added"));
      navigate("mfg", "parts", id);
    } else {
      st.act({ type: "mfg-part-edit", id: was.id, fields: clean,
        by: st.me });
      toast.show(say("part.saved"));
      navigate("mfg", "parts", was.id);
    }
  };
  return (
    <Page title={say(was === undefined ? "part.addTitle"
      : "part.editTitle")}>
      <Tabs at="parts" say={say} />
      {crumb(st, "part.back", ["parts"])}
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <label className={s.field}>{say("part.code")}
          <input value={f.code} dir="ltr" onChange={(e) =>
            set("code", e.target.value)} /></label>
        <label className={s.field}>{say("part.name")}
          <input value={f.name} onChange={(e) =>
            set("name", e.target.value)} /></label>
        <label className={s.field}>{say("part.nameAr")}
          <input value={f.nameAr} dir="rtl" onChange={(e) =>
            set("nameAr", e.target.value)} /></label>
        <label className={s.field}>{say("part.kind")}
          <select value={f.kind} onChange={(e) =>
            set("kind", e.target.value)}>
            {PART_KINDS.map((k) => <option key={k} value={k}>
              {say(`kind.${k}`)}</option>)}</select></label>
        <label className={s.field}>{say("part.unit")}
          <select value={f.unit} onChange={(e) =>
            set("unit", e.target.value)}>
            {UNITS.map((u) => <option key={u.id} value={u.id}>
              {st.unitOf(u.id)}</option>)}</select></label>
        {made ? <p className={s.muted}>{say("part.costMade")}</p>
          : <AmountInput label={say("part.cost")} value={f.cost}
            onChange={(v) => set("cost", v)} />}
        {([["lead", "part.lead"], ["lot", "part.lot"],
          ["safety", "part.safety"]] as const).map(([k, w]) => (
          <label key={k} className={s.field}>{say(w)}
            <input value={f[k]} inputMode="numeric" dir="ltr"
              onChange={(e) => set(k, e.target.value)} /></label>))}
        {was === undefined && <label className={s.field}>
          {say("part.opening")}
          <input value={f.open} inputMode="numeric" dir="ltr"
            onChange={(e) => set("open", e.target.value)} /></label>}
        <label className={s.field}>{say("part.stockCode")}
          <input value={f.stockCode} dir="ltr" onChange={(e) =>
            set("stockCode", e.target.value)} /></label>
        {!made && <label className={s.field}>{say("part.supplier")}
          <input value={f.supplier} onChange={(e) =>
            set("supplier", e.target.value)} /></label>}
        <WhyLine why={touched && bad ? "part-bad" : null} say={say} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={bad}>{say("cmn.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("mfg", "parts", ...(was === undefined ? []
              : [was.id]))}>{say("cmn.cancel")}</a>
        </div>
      </form>
    </Page>
  );
}
