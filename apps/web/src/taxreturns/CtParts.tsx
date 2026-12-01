import { useState } from "react";
import { AmountInput, tryAmt } from "../leaveadv/bits";
import b from "../ui/button.module.css";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import s from "../otherpay/otherpay.module.css";
import type { CtView } from "./ct";
import type { Effect, Sbr } from "./model";
import type { Tax } from "./useTax";

/**
 * What a person adds to the corporate tax workings: adjustments that
 * add back or deduct (a label, a note on why, the source of the figure,
 * an amount, which way), and the small business relief election with the
 * two answers it needs. Both lock once the preparer sends the return for
 * review, and when the ledger month is closed.
 */
export function AdjForm(p: { t: Tax; v: CtView; edit: boolean }) {
  const { t, v } = p;
  const { say } = t;
  const toast = useToast();
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [source, setSource] = useState("");
  const [amount, setAmount] = useState("");
  const [effect, setEffect] = useState<Effect>("add");
  const n = tryAmt(amount);
  const ok = label.trim().length >= 3 && note.trim().length >= 3 &&
    source.trim().length >= 3 && n !== null && n > 0;
  return (
    <section aria-labelledby="ct-adj" className={s.form}>
      <h2 id="ct-adj" className={s.h2}>{say("adj.title")}</h2>
      <p className={s.muted}>{say("adj.lede")}</p>
      {v.adjs.length === 0 ? <Empty compact title={say("adj.none")} />
        : <ul className={s.rows}>{v.adjs.map((a) => (
          <li key={a.id} className={s.row}>
            <div className={s.rowMain}><strong>{a.label}</strong>
              <span className={s.muted}>{say(`adj.${a.effect}`)}</span>
              <span className={s.muted}>{a.note}</span>
              <span className={s.muted}>{a.source}</span></div>
            {p.edit && <div className={s.rowSide}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => t.act({ type: "tax-adj-remove", id: a.id })}>
                {say("act.adj.remove")}</button></div>}
          </li>))}</ul>}
      {p.edit && (
        <div className={s.form}>
          <label className={s.field}>{say("adj.label")}
            <input value={label} maxLength={120}
              onChange={(e) => setLabel(e.target.value)} /></label>
          <label className={s.field}>{say("adj.note")}
            <input value={note} maxLength={300}
              onChange={(e) => setNote(e.target.value)} /></label>
          <label className={s.field}>{say("adj.source")}
            <input value={source} maxLength={120}
              onChange={(e) => setSource(e.target.value)} /></label>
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
              t.act({ type: "tax-adj-add", label, note, source, amount: n,
                effect });
              setLabel("");
              setNote("");
              setSource("");
              setAmount("");
              toast.show(say("toast.adj"));
            }}>{say("act.adj.add")}</button>
        </div>)}
    </section>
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
    <section aria-labelledby="ct-sbr" className={s.form}>
      <h2 id="ct-sbr" className={s.h2}>{say("sbr.title")}</h2>
      <p className={s.muted}>{say("sbr.lede")}</p>
      <label className={s.field}>{say("sbr.q.elected")}
        <select value={v.sbr.elected ? "yes" : "no"} disabled={!p.edit}
          onChange={(e) => set({ ...v.sbr,
            elected: e.target.value === "yes" })}>
          <option value="no">{say("sbr.notElected")}</option>
          <option value="yes">{say("sbr.elect")}</option>
        </select></label>
      {v.sbr.elected && q("priorWithin")}
      {v.sbr.elected && q("freeZoneOrMne")}
    </section>
  );
}
