import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, crumb, Method, Page, Tabs, WhyLine }
  from "./Bits";
import { ADJUST_REASONS, DEFAULT_LOC, IN_SOURCES, OUT_REASONS,
  type AdjustReason, type InSource, type OutReason } from "./model";
import { placeLabel } from "./places";
import { planMove, type MoveAction } from "./plan";
import { avgCost } from "./rules";
import { freeQty, positionOf } from "./world";
import { dataText } from "./seedAr";
import type { Stock } from "./useStock";
import { tryAmt, tryQty } from "./util";
import s from "./stock.module.css";
import o from "./stock-ops-blocks.module.css";
import type { WordKey } from "./words";

const KINDS = ["in", "out", "adjust"] as const;
type Kind = (typeof KINDS)[number];

interface Fields { itemId: string; date: string; qty: string; cost: string;
  source: InSource; outWhy: OutReason; adjWhy: AdjustReason; ref: string;
  note: string; locId: string }

/** The action the fields describe (a bad number becomes 0, which the
 * rules refuse in words). */
function actionOf(kind: Kind, f: Fields, st: Stock, resId?: string):
  MoveAction {
  const at = { itemId: f.itemId, date: f.date, by: st.me, on: st.today,
    locId: f.locId };
  const qty = tryQty(f.qty) ?? 0;
  if (kind === "in") return { type: "stk-in", ...at, qty, unitCost:
    tryAmt(f.cost) ?? 0, source: f.source, ref: f.ref };
  if (kind === "out") return { type: "stk-out", ...at, qty,
    reason: f.outWhy, ref: f.ref,
    ...(resId === undefined ? {} : { resId }) };
  return { type: "stk-adjust", ...at, qty, reason: f.adjWhy, note: f.note,
    unitCost: f.adjWhy === "count-up" && f.cost.trim() !== ""
      ? tryAmt(f.cost) ?? 0 : null };
}

/** `#/stock/movements/new[/<item>[/<kind>]]`: record stock in, out or
 * an adjustment. Every refusal is said in words before the button. */
export function MoveForm(p: { st: Stock; itemId?: string; kind?: string;
  resId?: string }) {
  const { st } = p;
  const { say, w } = st;
  const toast = useToast();
  const held = p.resId === undefined ? undefined
    : w.res.find((r) => r.id === p.resId && r.status === "held");
  const [kind, setKind] = useState<Kind>(held !== undefined ? "out"
    : KINDS.find((k) => k === p.kind) ?? "in");
  const [f, setF] = useState<Fields>({ itemId: held?.itemId ?? p.itemId ??
    w.items[0]?.id ?? "", date: st.today, qty: held === undefined ? ""
    : String(held.qty), cost: "", source: "supplier", outWhy: "sale",
  adjWhy: "count-down", ref: held?.ref ?? "", note: "",
  locId: held?.locId ?? DEFAULT_LOC });
  const item = w.items.find((i) => i.id === f.itemId);
  const pos = positionOf(w, f.itemId, "9999-12-31", f.locId);
  const useRes = held !== undefined && kind === "out" &&
    held.itemId === f.itemId && held.locId === f.locId;
  const act = actionOf(kind, f, st, useRes ? held.id : undefined);
  const plan = planMove(st.state.stock, st.state.ledgerLog, act);
  const touched = f.qty !== "" || f.ref !== "" || f.note !== "";
  const set = (patch: Partial<Fields>): void => setF({ ...f, ...patch });
  const save = (): void => {
    if (!plan.ok) return;
    st.act(act);
    toast.show(say("form.saved"));
    navigate("stock", "items", f.itemId);
  };
  const unit = item === undefined ? "" : st.unitOf(item.unit);
  return (
    <Page title={say("form.title")}>
      <Tabs at="movements" say={say} />
      <Method say={say} />
      {crumb(st, "mv.back", ["movements"])}
      <div className={b.seg} role="group" aria-label={say("form.kind")}>
        {KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k}
            className={b.segItem}
            onClick={() => setKind(k)}>{say(`form.k.${k}` as WordKey)}
          </button>))}
      </div>
      <p className={s.muted}>{say(`form.about.${kind}` as WordKey)}</p>
      <Card container>
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          save(); }}>
          <label className={s.field}>{say("form.item")}
            <select value={f.itemId} onChange={(e) =>
              set({ itemId: e.target.value })}>
              {w.items.map((i) => <option key={i.id} value={i.id}>
                {i.code} {st.nameOf(i)}</option>)}
            </select></label>
          <label className={s.field}>{say("loc.formLoc")}
            <select value={f.locId} onChange={(e) =>
              set({ locId: e.target.value })}>
              {w.places.map((x) => <option key={x.id} value={x.id}>
                {placeLabel(x, st.lang)}</option>)}
            </select></label>
          <p className={s.muted}>{say("form.onHand", { n: st.num(pos.qty),
            unit })}{" "}{say("loc.formFree", { n: st.num(freeQty(w, f.itemId,
            st.today, f.locId)), unit })}</p>
          {useRes && <Card variant="tinted" informational tone="info" pad="sm">
            <p className={o.noteText}>{say("loc.formRes", { ref:
              dataText(st.lang, held.ref), n: st.num(held.qty) })}</p>
          </Card>}
          <label className={s.field}>{say("form.date")}
            <input type="date" value={f.date} max={st.today} dir="ltr"
              onChange={(e) => set({ date: e.target.value })} /></label>
          {kind === "in" && <label className={s.field}>{say("form.source")}
            <select value={f.source} onChange={(e) =>
              set({ source: e.target.value as InSource })}>
              {IN_SOURCES.map((x) => <option key={x} value={x}>
                {say(`mv.r.${x}` as WordKey)}</option>)}
            </select></label>}
          {kind === "out" && <label className={s.field}>{say("form.outWhy")}
            <select value={f.outWhy} onChange={(e) =>
              set({ outWhy: e.target.value as OutReason })}>
              {OUT_REASONS.map((x) => <option key={x} value={x}>
                {say(`mv.r.${x}` as WordKey)}</option>)}
            </select></label>}
          {kind === "adjust" && <label className={s.field}>
            {say("form.adjWhy")}
            <select value={f.adjWhy} onChange={(e) =>
              set({ adjWhy: e.target.value as AdjustReason })}>
              {ADJUST_REASONS.map((x) => <option key={x} value={x}>
                {say(`mv.r.${x}` as WordKey)}</option>)}
            </select></label>}
          <label className={s.field}>{say("form.qty")}
            <input value={f.qty} inputMode="numeric" dir="ltr"
              onChange={(e) => set({ qty: e.target.value })} /></label>
          {(kind === "in" || (kind === "adjust" && f.adjWhy === "count-up"))
            && <AmountInput label={say(kind === "in" ? "form.cost"
              : "form.costOpt")} value={f.cost} placeholder="0.00"
              onChange={(v) => set({ cost: v })} />}
          {kind !== "adjust" && <label className={s.field}>
            {say(kind === "in" ? "form.refIn" : "form.refOut")}
            <input value={f.ref} onChange={(e) =>
              set({ ref: e.target.value })} /></label>}
          {kind === "adjust" && <label className={s.field}>
            {say("form.note")}
            <input value={f.note} onChange={(e) =>
              set({ note: e.target.value })} /></label>}
          {plan.ok && <Card variant="tinted" informational tone="info" pad="sm">
            <p className={o.noteText}>{say(`form.cost.${kind}` as
              WordKey)} <Amt n={plan.move.value} />
            {" "}{say("form.after", { n: st.num(pos.qty + plan.move.dir *
              plan.move.qty), unit })}
            {pos.qty > 0 && <span className={s.muted}> {say("form.avgNow")}{" "}
              <Amt n={avgCost(pos)} /></span>}</p>
          </Card>}
          <WhyLine why={touched && !plan.ok ? plan.why : null} say={say} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!plan.ok}>{say("form.save")}</button>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("stock", "movements")}>{say("cancel")}</a>
          </div>
        </form>
      </Card>
    </Page>
  );
}
