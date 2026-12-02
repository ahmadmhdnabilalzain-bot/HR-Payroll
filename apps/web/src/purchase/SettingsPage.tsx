import { signOffRoute, type RouteRule } from "@payroll/engine";
import { useState } from "react";
import { newKey } from "../payables/util";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, Page, plainAmt, Tabs, tryAmt } from "./Bits";
import { DEFAULT_SETTINGS, type PurchaseRole } from "./model";
import { tryPo } from "./po-act";
import { pctText, tryPct } from "./po-util";
import { MAX_BP, routesProblem } from "./reduce-po";
import type { Pur } from "./usePur";
import type { WordKey } from "./words";
import s from "../payables/payables.module.css";
import x from "./purchase-po.module.css";
import pc from "./purchase.module.css";

const ROLES: PurchaseRole[] = ["department-head", "finance-officer", "gm"];

interface TierText { key: string; upTo: string; noLimit: boolean;
  steps: PurchaseRole[] }
interface RuleText { key: string; centre: string; tiers: TierText[] }

const toText = (rs: readonly RouteRule[]): RuleText[] => rs.map((r) => ({
  key: newKey(), centre: r.costCentre, tiers: r.tiers.map((t) => ({
    key: newKey(), upTo: t.upToFils === null ? "" : plainAmt(t.upToFils),
    noLimit: t.upToFils === null, steps: [...t.steps] })) }));

/** The rules as typed, or the tier whose amount is not an amount. */
function fromText(rs: RuleText[]): RouteRule[] | null {
  const out: RouteRule[] = [];
  for (const r of rs) {
    const tiers = [];
    for (const t of r.tiers) {
      const up = t.noLimit ? null : tryAmt(t.upTo);
      if (!t.noLimit && up === null) return null;
      tiers.push({ upToFils: up, steps: ROLES.filter((k) =>
        t.steps.includes(k)) });
    }
    out.push({ costCentre: r.centre, tiers });
  }
  return out;
}

/** `#/purchase/settings`: tolerances and sign-off routes (HR, GM). */
export function SettingsPage(p: { pur: Pur }) {
  const { pur } = p;
  const { say } = pur;
  if (!pur.can.setUp) {
    return <Page title={say("na.title")}>
      <Card variant="tinted" tone="attention">
        <p>{say("set.na")}</p></Card></Page>;
  }
  return <Settings pur={pur} />;
}

function Settings(p: { pur: Pur }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const st = pur.p.settings;
  const [tol, setTol] = useState({ qty: pctText(st.tolerances.qtyBp),
    price: pctText(st.tolerances.priceBp),
    abs: plainAmt(st.tolerances.absFils), over: pctText(st.overReceiptBp) });
  const [rules, setRules] = useState<RuleText[]>(toText(st.routes));
  const [tolMsg, setTolMsg] = useState("");
  const [routeMsg, setRouteMsg] = useState("");
  const [sample, setSample] = useState({ amount: "", centre: "*" });

  const pct = (t: string): number | null => {
    const n = tryPct(t);
    return n === null || n > MAX_BP ? null : n;
  };
  const saveTol = (): void => {
    const q = pct(tol.qty);
    const pr = pct(tol.price);
    const ov = pct(tol.over);
    const abs = tryAmt(tol.abs);
    if (q === null || pr === null || ov === null) {
      setTolMsg(say("set.err.pct"));
      return;
    }
    if (abs === null) { setTolMsg(say("set.err.amt")); return; }
    setTolMsg("");
    toast.show(say(tryPo(pur, { type: "pur-set-tolerances", tolerances:
      { qtyBp: q, priceBp: pr, absFils: abs }, overReceiptBp: ov,
    by: pur.me }) ? "set.saved" : "set.unchanged"));
  };
  const typed = fromText(rules);
  const problem = typed === null ? "amount" : routesProblem(typed);
  const saveRoutes = (): void => {
    if (typed === null || problem !== null) {
      setRouteMsg(say(`set.err.${problem ?? "amount"}`));
      return;
    }
    setRouteMsg("");
    toast.show(say(tryPo(pur, { type: "pur-set-routes", routes: typed,
      by: pur.me }) ? "set.saved" : "set.unchanged"));
  };
  const reset = (): void => {
    if (tryPo(pur, { type: "pur-set-reset", by: pur.me })) {
      const d = DEFAULT_SETTINGS;
      setTol({ qty: pctText(d.tolerances.qtyBp),
        price: pctText(d.tolerances.priceBp),
        abs: plainAmt(d.tolerances.absFils), over: pctText(d.overReceiptBp) });
      setRules(toText(d.routes));
      toast.show(say("set.resetDone"));
    }
  };
  const setRule = (key: string, f: (r: RuleText) => RuleText): void =>
    setRules(rules.map((r) => r.key === key ? f(r) : r));
  const setTier = (rk: string, tk: string, patch: Partial<TierText>) =>
    setRule(rk, (r) => ({ ...r, tiers: r.tiers.map((t) => t.key === tk
      ? { ...t, ...patch } : t) }));
  const centreName = (c: string): string => c === "*" ? say("set.star")
    : `${c}: ${pur.centre(c)}`;
  const free = pur.centres.filter((c) => !rules.some((r) =>
    r.centre === c.id));

  const amt = tryAmt(sample.amount);
  const using = typed !== null && problem === null ? typed : st.routes;
  let steps: PurchaseRole[] | null = null;
  try {
    steps = amt === null ? null
      : [...signOffRoute(amt, sample.centre, using)];
  } catch {
    steps = null;
  }
  const ruleUsed = using.find((r) => r.costCentre === sample.centre) ??
    using.find((r) => r.costCentre === "*");
  return (
    <Page title={say("set.title")}>
      <Tabs at="settings" say={say} />
      <p className={s.muted}>{say("set.intro")}</p>
      <Card as="section" labelledBy="set-tol" container>
      <SectionHeader id="set-tol" title={say("set.tol")} />
      <p className={s.muted}>{say("set.tolIntro")}</p>
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        saveTol(); }}>
        <div className={s.grid2}>
          {(["qty", "price", "over"] as const).map((k) => (
            <label key={k} className={s.field}>{say(`set.${k}`)}
              <input value={tol[k]} inputMode="decimal" dir="ltr"
                onChange={(e) => setTol({ ...tol, [k]: e.target.value })} />
            </label>))}
          <AmountInput label={say("set.abs")} value={tol.abs}
            onChange={(v) => setTol({ ...tol, abs: v })} />
        </div>
        {tolMsg !== "" && <p className={s.error} role="alert">{tolMsg}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("set.saveTol")}</button></div>
      </form>
      </Card>
      <Card as="section" labelledBy="set-routes" container>
      <SectionHeader id="set-routes" title={say("set.routes")} />
      <p className={s.muted}>{say("set.routesIntro")}</p>
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        saveRoutes(); }}>
        {rules.map((r) => (
          <Card key={r.key} variant="flat" container>
          <fieldset className={pc.rule}>
            <legend><strong>{say("set.ruleFor",
              { c: centreName(r.centre) })}</strong></legend>
            {r.tiers.map((t, i) => (
              <div key={t.key} className={x.tier}>
                <span>{say("set.tier", { n: i + 1 })}</span>
                {t.noLimit ? <span>{say("set.noLimit")}</span>
                  : <AmountInput label={say("set.upTo")} value={t.upTo}
                    onChange={(v) => setTier(r.key, t.key, { upTo: v })} />}
                <label className={x.check}>
                  <input type="checkbox" checked={t.noLimit}
                    onChange={(e) => setTier(r.key, t.key,
                      { noLimit: e.target.checked })} />
                  {say("set.noLimitAsk")}</label>
                <div className={x.checks} role="group"
                  aria-label={say("set.steps")}>
                  {ROLES.map((k) => (
                    <label key={k} className={x.check}>
                      <input type="checkbox" checked={t.steps.includes(k)}
                        onChange={(e) => setTier(r.key, t.key, { steps:
                          e.target.checked ? [...t.steps, k]
                            : t.steps.filter((y) => y !== k) })} />
                      {say(`po.role.${k}`)}</label>))}
                </div>
                {r.tiers.length > 1 && <button type="button"
                  className={`${b.btn} ${b.quiet}`} onClick={() =>
                    setRule(r.key, (z) => ({ ...z, tiers: z.tiers.filter(
                      (y) => y.key !== t.key) }))}>
                  {say("set.removeTier")}</button>}
              </div>))}
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setRule(r.key, (z) => ({ ...z, tiers: [
                  { key: newKey(), upTo: "", noLimit: false,
                    steps: ["department-head"] }, ...z.tiers] }))}>
                {say("set.addTier")}</button>
              {r.centre !== "*" && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() =>
                  setRules(rules.filter((z) => z.key !== r.key))}>
                {say("set.removeRule")}</button>}
            </div>
          </fieldset></Card>))}
        {free.length > 0 && <label className={s.field}>{say("set.addRule")}
          <select value="" onChange={(e) => e.target.value !== "" &&
            setRules([...rules, { key: newKey(), centre: e.target.value,
              tiers: [{ key: newKey(), upTo: "", noLimit: true,
                steps: ["department-head"] }] }])}>
            <option value="">{say("po.form.pick")}</option>
            {free.map((c) => <option key={c.id} value={c.id}>
              {`${c.id}: ${c.name}`}</option>)}
          </select></label>}
        {problem !== null && <p className={s.muted}>
          {say(`set.err.${problem}`)}</p>}
        {routeMsg !== "" && <p className={s.error} role="alert">{routeMsg}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("set.saveRoutes")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={reset}>{say("set.reset")}</button>
        </div>
      </form>
      </Card>
      <Card as="section" labelledBy="set-sample" container>
      <SectionHeader id="set-sample" title={say("set.sample")} />
      <div className={s.grid2}>
        <AmountInput label={say("set.sampleAmount")} value={sample.amount}
          onChange={(v) => setSample({ ...sample, amount: v })} />
        <label className={s.field}>{say("set.sampleCentre")}
          <select value={sample.centre} onChange={(e) =>
            setSample({ ...sample, centre: e.target.value })}>
            <option value="*">{say("set.star")}</option>
            {pur.centres.map((c) => <option key={c.id} value={c.id}>
              {`${c.id}: ${c.name}`}</option>)}
          </select></label>
      </div>
      <Card variant="tinted" tone="info"><div role="status">
        {amt === null ? say("set.sampleBad") : <>
          <p><Amt n={amt} />{" "}{say("set.sampleFor",
            { c: centreName(sample.centre) })}</p>
          <p>{say("set.sampleRule", { c: centreName(ruleUsed?.costCentre ??
            "*") })}</p>
          <p>{steps === null || steps.length === 0 ? say("set.sampleNone")
            : say("set.sampleOut", { steps: steps.map((k) =>
              say(`po.role.${k}` as WordKey)).join(", ") })}</p></>}
      </div></Card>
      </Card>
    </Page>
  );
}
