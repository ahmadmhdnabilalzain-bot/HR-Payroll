import { useState } from "react";
import { AmountInput, tryAmt } from "../leaveadv/bits";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import s from "../otherpay/otherpay.module.css";
import tp from "./tax-pages.module.css";
import type { CtView } from "./ct";
import type { Effect, Sbr } from "./model";
import type { Tax } from "./useTax";

/**
 * What a person adds to the corporate tax workings: adjustments that
 * add back or deduct (a label, an amount, which way), and the small
 * business relief election with the two answers it needs. Both lock
 * once the preparer sends the return for review.
 */
export function AdjForm(p: { t: Tax; v: CtView; edit: boolean }) {
  const { t, v } = p;
  const { say } = t;
  const toast = useToast();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [effect, setEffect] = useState<Effect>("add");
  const n = tryAmt(amount);
  const ok = label.trim().length >= 3 && n !== null && n > 0;
  return (
    <Card as="section" labelledBy="ct-adj" pad="md" className={tp.full}>
      <SectionHeader id="ct-adj" title={say("adj.title")} />
      <p className={tp.lede}>{say("adj.lede")}</p>
      {v.adjs.length === 0 ? <Empty compact title={say("adj.none")} />
        : <ul className={s.rows}>{v.adjs.map((a) => (
          <li key={a.id} className={s.row}>
            <div className={s.rowMain}><strong>{a.label}</strong>
              <span className={s.muted}>{say(`adj.${a.effect}`)}</span></div>
            {p.edit && <div className={s.rowSide}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => t.act({ type: "tax-adj-remove", id: a.id })}>
                {say("act.adj.remove")}</button></div>}
          </li>))}</ul>}
      {p.edit && (
        <div className={tp.stack}>
          <label className={s.field}>{say("adj.label")}
            <input value={label} maxLength={120}
              onChange={(e) => setLabel(e.target.value)} /></label>
          <AmountInput label={say("adj.amount")} value={amount}
            onChange={setAmount} />
          <label className={s.field}>{say("adj.effect")}
            <select value={effect} onChange={(e) =>
              setEffect(e.target.value === "deduct" ? "deduct" : "add")}>
              <option value="add">{say("adj.add")}</option>
              <option value="deduct">{say("adj.deduct")}</option>
            </select></label>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!ok} onClick={() => {
              if (n === null) return;
              t.act({ type: "tax-adj-add", label, amount: n, effect });
              setLabel("");
              setAmount("");
              toast.show(say("toast.adj"));
            }}>{say("act.adj.add")}</button>
        </div>)}
    </Card>
  );
}

type Tri = "yes" | "no" | "";
const tri = (x: boolean | null): Tri => x === null ? "" : x ? "yes" : "no";
const fromTri = (x: string): boolean | null => x === "yes" ? true
  : x === "no" ? false : null;

export function SbrForm(p: { t: Tax; v: CtView; edit: boolean }) {
  const { t, v } = p;
  const { say } = t;
  const set = (x: Sbr): void => t.act({ type: "tax-sbr", sbr: x });
  const q = (k: "priorWithin" | "freeZoneOrMne") => (
    <label className={s.field}>{say(`sbr.q.${k}`)}
      <select value={tri(v.sbr[k])} disabled={!p.edit}
        onChange={(e) => set({ ...v.sbr, [k]: fromTri(e.target.value) })}>
        <option value="">{say("sbr.notEntered")}</option>
        <option value="yes">{say("sbr.yes")}</option>
        <option value="no">{say("sbr.no")}</option>
      </select></label>);
  return (
    <Card as="section" labelledBy="ct-sbr" pad="md" className={tp.full}>
      <SectionHeader id="ct-sbr" title={say("sbr.title")} />
      <p className={tp.lede}>{say("sbr.lede")}</p>
      <div className={tp.stack}>
        <label className={s.field}>{say("sbr.q.elected")}
          <select value={v.sbr.elected ? "yes" : "no"} disabled={!p.edit}
            onChange={(e) => set({ ...v.sbr,
              elected: e.target.value === "yes" })}>
            <option value="no">{say("sbr.notElected")}</option>
            <option value="yes">{say("sbr.elect")}</option>
          </select></label>
        {v.sbr.elected && q("priorWithin")}
        {v.sbr.elected && q("freeZoneOrMne")}
      </div>
    </Card>
  );
}
