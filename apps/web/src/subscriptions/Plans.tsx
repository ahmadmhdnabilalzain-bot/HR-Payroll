import { useState } from "react";
import b from "../ui/button.module.css";
import { Amt, AmountInput, Page, Tabs } from "./Bits";
import { CYCLES, PLAN_TAX, type Cycle, type PlanTax } from "./model";
import { whyNotPlan } from "./rules";
import { TEMPLATES } from "./templates";
import type { Subs } from "./useSubs";
import { parseAedText } from "./plan-fmt";
import s from "./subscriptions.module.css";

/**
 * `#/subscriptions/plans`: the industry templates (data, not code) and
 * the company's own plans, with a form to add a plan.
 */
export function Plans(p: { subs: Subs }) {
  const { subs } = p;
  const { say, lang } = subs;
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [price, setPrice] = useState("");
  const [term, setTerm] = useState("12");
  const [tax, setTax] = useState<PlanTax>("SR");
  const [err, setErr] = useState("");
  const nm = (x: { name: string; nameAr: string }): string =>
    lang === "ar" && x.nameAr !== "" ? x.nameAr : x.name;
  const submit = () => {
    const fils = parseAedText(price);
    const f = { name, nameAr: nameAr === "" ? name : nameAr, cycle,
      price: fils ?? 0, termMonths: Number(term), taxCode: tax };
    const why = fils === null ? "price" : whyNotPlan(f);
    if (why !== null) { setErr(say(`pl.why.${why}`)); return; }
    setErr("");
    subs.act({ type: "subs-plan-add", f, by: subs.me, on: subs.today });
    setName(""); setNameAr(""); setPrice("");
  };
  const rows = (list: readonly { id?: string; name: string; nameAr: string;
    cycle: Cycle; price: number; termMonths: number; taxCode: PlanTax }[],
  key: string) => (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>{say("pl.plan")}</th><th>{say("pl.cycle")}</th>
          <th className={s.num}>{say("pl.price")}</th>
          <th className={s.num}>{say("pl.term")}</th>
          <th>{say("pl.tax")}</th></tr></thead>
        <tbody>
          {list.map((x, i) => (
            <tr key={`${key}:${x.id ?? i}`}><td>{nm(x)}</td>
              <td>{say(`pl.c.${x.cycle}`)}</td>
              <td className={s.num}><Amt n={x.price} /></td>
              <td className={s.num}>{x.termMonths}</td>
              <td>{x.taxCode}</td></tr>))}
        </tbody>
      </table></div>);
  return (
    <Page title={say("pl.title")}>
      <Tabs at="plans" say={say} />
      <p className={s.muted}>{say("pl.intro")}</p>
      {TEMPLATES.map((t) => (
        <section key={t.id} aria-label={nm(t)}>
          <h2 className={s.h2}>{nm(t)}</h2>
          <p className={s.muted}>{say("pl.templateLine", {
            offer: lang === "ar" ? t.offerAr : t.offer, days: t.remindDays,
            role: say(`pl.role.${t.ownerRole}`) })}</p>
          {rows(t.plans.map((x) => ({ ...x })), t.id)}
        </section>))}
      <h2 className={s.h2}>{say("pl.customTitle")}</h2>
      {subs.p.plans.length === 0 ? <p className={s.muted}>
        {say("pl.customNone")}</p> : rows(subs.p.plans, "custom")}
      <h3 className={s.h2}>{say("pl.add")}</h3>
      <div className={s.form}>
        <label className={s.field}>{say("pl.name")}
          <input value={name} maxLength={120}
            onChange={(e) => setName(e.target.value)} /></label>
        <label className={s.field}>{say("pl.nameAr")}
          <input value={nameAr} maxLength={120} dir="rtl"
            onChange={(e) => setNameAr(e.target.value)} /></label>
        <label className={s.field}>{say("pl.cycle")}
          <select value={cycle}
            onChange={(e) => setCycle(e.target.value as Cycle)}>
            {CYCLES.map((c) => <option key={c} value={c}>
              {say(`pl.c.${c}`)}</option>)}</select></label>
        <AmountInput label={say("pl.priceAed")} value={price}
          onChange={setPrice} />
        <label className={s.field}>{say("pl.term")}
          <input value={term} inputMode="numeric" dir="ltr"
            onChange={(e) => setTerm(e.target.value)} /></label>
        <label className={s.field}>{say("pl.tax")}
          <select value={tax}
            onChange={(e) => setTax(e.target.value as PlanTax)}>
            {PLAN_TAX.map((c) => <option key={c} value={c}>{c}</option>)}
          </select></label>
        {err !== "" && <p className={s.error} role="alert">{err}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={submit}>{say("pl.addBtn")}</button></div>
      </div>
      <p className={s.honest}>{say("pl.honest")}</p>
    </Page>
  );
}
