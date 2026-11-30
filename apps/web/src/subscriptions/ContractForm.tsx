import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, Back, Err, Page, Tabs } from "./Bits";
import { mayWork } from "./access";
import { vatExplain } from "./explain";
import { whyNotContract } from "./rules";
import { TEMPLATES } from "./templates";
import type { Subs } from "./useSubs";
import { pct, rateSource, vatOf } from "./vat";
import type { WordKey } from "./words";
import s from "./subscriptions.module.css";

const WHY: Record<string, WordKey> = { name: "co.errName",
  plan: "co.errPlan", start: "co.errStart", term: "co.errTerm",
  customer: "co.errName" };

/** `#/subscriptions/contracts/new`: start a contract from a plan. */
export function ContractForm(p: { subs: Subs }) {
  const { subs } = p;
  const { say, plans } = subs;
  const toast = useToast();
  const [tpl, setTpl] = useState(TEMPLATES[0]!.id);
  const inTpl = plans.filter((x) => x.templateId === tpl);
  const [planId, setPlanId] = useState(inTpl[0]?.id ?? "");
  const plan = plans.find((x) => x.id === planId);
  const [custId, setCustId] = useState("");
  const [name, setName] = useState("");
  const [start, setStart] = useState(subs.today);
  const [term, setTerm] = useState(String(plan?.termMonths ?? 12));
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  if (!mayWork(subs.seat)) {
    return <Page title={say("co.addTitle")}>
      <p className={s.muted}>{say("co.cannot")}</p></Page>;
  }
  const picked = subs.customers.find((c) => c.id === custId);
  const who = subs.salesOn ? picked?.name ?? "" : name;
  const pickTemplate = (id: string): void => {
    setTpl(id);
    const first = plans.find((x) => x.templateId === id);
    setPlanId(first?.id ?? "");
    if (first !== undefined) setTerm(String(first.termMonths));
  };
  const pickPlan = (id: string): void => {
    setPlanId(id);
    const x = plans.find((q) => q.id === id);
    if (x !== undefined) setTerm(String(x.termMonths));
  };
  const first = plan === undefined ? null
    : vatOf(plan.price, plan.taxCode, start);
  const rate = rateSource(start);
  const save = (): void => {
    const termMonths = /^\d{1,3}$/.test(term.trim()) ? Number(term) : 0;
    const why = whyNotContract(subs.p, plans, { name: who, planId, start,
      termMonths });
    if (why !== null) { setErr(say(WHY[why]!)); return; }
    setErr("");
    const id = `sub-${subs.p.next.contract}`;
    subs.act({ type: "subs-contract-add", f: { party: { id: subs.salesOn
      ? custId : null, name: who }, planId, start, termMonths, note },
    by: subs.me, on: subs.today });
    toast.show(say("co.saved"));
    navigate("subscriptions", "contracts", id);
  };
  return (
    <Page title={say("co.addTitle")}>
      <Tabs at="contracts" say={say} />
      <Back say={say} k="co.back" rest={["contracts"]} />
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <div className={s.grid2}>
          <label className={s.field}>{say("co.template")}
            <select value={tpl} onChange={(e) => pickTemplate(e.target.value)}>
              {TEMPLATES.map((t) => <option key={t.id} value={t.id}>
                {subs.lang === "ar" ? t.nameAr : t.name}</option>)}
              <option value="custom">{say("co.custom")}</option>
            </select></label>
          <label className={s.field}>{say("co.plan")}
            <select value={planId} onChange={(e) => pickPlan(e.target.value)}>
              {inTpl.map((x) => <option key={x.id} value={x.id}>
                {subs.lang === "ar" ? x.nameAr : x.name}</option>)}
            </select></label>
        </div>
        <div className={s.grid2}>
          {subs.salesOn ? <label className={s.field}>{say("co.customer")}
            <select value={custId} onChange={(e) => setCustId(e.target.value)}>
              <option value="">{say("co.pick")}</option>
              {subs.customers.map((c) => <option key={c.id} value={c.id}>
                {c.name}</option>)}
            </select></label>
            : <label className={s.field}>{say("co.customerName")}
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>}
          <label className={s.field}>{say("co.start")}
            <input type="date" value={start}
              onChange={(e) => setStart(e.target.value)} /></label>
          <label className={s.field}>{say("co.term")}
            <input value={term} inputMode="numeric" dir="ltr"
              onChange={(e) => setTerm(e.target.value)} /></label>
        </div>
        <label className={s.field}>{say("co.note")}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {plan !== undefined && first !== null && <>
          <div className={s.scroll}><table className={s.table}>
            <caption>{say("co.firstCycle", { cycle: say(`cy.${plan.cycle}`)
            })}</caption>
            <tbody>
              <tr><th>{say("co.net")}</th><td className={s.num}>
                <Amt n={first.net} /></td></tr>
              <tr><th>{say("co.vat")}</th><td className={s.num}>
                <Explainable explanation={vatExplain("new", who || plan.name,
                  plan.price, plan.taxCode, start, say)}>
                  <Amt n={first.vat} /></Explainable></td></tr>
              <tr><th>{say("co.total")}</th><td className={s.num}>
                <Amt n={first.total} /></td></tr>
            </tbody></table></div>
          <p className={s.muted}>{rate === null ? say("co.noRate")
            : say("co.rateSource", { rate: pct(rate.bps), pack: rate.pack
            })}</p></>}
        <Err text={err} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("co.save")}</button>
        </div>
      </form>
    </Page>
  );
}
