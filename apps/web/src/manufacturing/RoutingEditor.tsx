import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { Explainable } from "../components/explain/Explain";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { plainAmt, tryAmt, whole } from "./amount";
import { AmountInput, crumb, Method, Page, Tabs } from "./Bits";
import { routingExplain } from "./explain-master";
import { routingCost } from "./math/routing";
import type { Op } from "./model";
import type { Mfg } from "./useMfg";
import { centreOf, partOf, routingFor } from "./world";
import m2 from "./mfg-master.module.css";
import s from "./mfg.module.css";

interface Step { seq: string; name: string; sub: boolean; wc: string;
  supplier: string; fee: string; setup: string; run: string }

/** `#/mfg/routings/<partId>`: view and edit the part's routing. */
export function RoutingEditor(p: { st: Mfg; partId: string }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const x = partOf(m, p.partId);
  const was = routingFor(m, p.partId);
  const [name, setName] = useState(was?.name ?? "");
  const [steps, setSteps] = useState<Step[]>((was?.ops ?? []).map((o) => ({
    seq: String(o.seq), name: o.name, sub: o.supplier !== "",
    wc: o.wcId, supplier: o.supplier, fee: plainAmt(o.feePerUnit),
    setup: String(o.setupMin), run: String(o.runMinPerUnit) })));
  if (x === undefined || x.kind === "raw") {
    return <Page title={say("rt.title")}><Tabs at="routings" say={say} />
      <p className={s.muted}>{say("part.gone")}</p></Page>;
  }
  const set = (i: number, k: keyof Step, v: string | boolean): void =>
    setSteps(steps.map((r, j) => j === i ? { ...r, [k]: v } : r));
  const ops: Op[] = steps.map((r) => ({ seq: whole(r.seq), name: r.name,
    wcId: r.sub ? "" : r.wc, setupMin: whole(r.setup),
    runMinPerUnit: whole(r.run), supplier: r.sub ? r.supplier : "",
    feePerUnit: r.sub ? tryAmt(r.fee) ?? -1 : 0 }));
  const seqs = new Set(ops.map((o) => o.seq));
  const bad = name.trim() === "" || ops.length === 0 ||
    seqs.size !== ops.length || ops.some((o) => o.seq < 1 ||
    o.setupMin < 0 || o.runMinPerUnit < 0 || o.feePerUnit < 0 ||
    (o.supplier === "" ? centreOf(m, o.wcId) === undefined
      : o.supplier.trim() === "" || o.feePerUnit === 0));
  const save = (): void => {
    if (bad || !st.canWork) return;
    st.act({ type: "mfg-routing-save", partId: p.partId, name, ops,
      by: st.me, on: st.today });
    toast.show(say("rt.saved"));
    navigate("mfg", "routings");
  };
  const lot = Math.max(1, x.lotSize);
  const cost = was === undefined ? null : routingCost(was.ops, lot, (id) => {
    const c = centreOf(m, id);
    return { labourPerHour: c?.labourPerHour ?? 0,
      overheadPerHour: c?.overheadPerHour ?? 0 };
  });
  return (
    <Page title={`${x.code} ${st.nameOf(x)}`}>
      <Tabs at="routings" say={say} />
      <Method say={say} />
      {crumb(st, "rt.back", ["routings"])}
      {was !== undefined && cost !== null && <p>
        <Explainable explanation={routingExplain(say, m, was, x,
          st.nameOf)}>{say("rt.cost", { lot })}</Explainable></p>}
      {!st.canWork && steps.map((r, i) => (
        <p key={i} className={s.muted}>{r.seq}. {r.name}</p>))}
      {st.canWork && <form className={s.form} onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <label className={s.field}>{say("rt.name")}
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {steps.map((r, i) => (
          <div key={i} className={m2.stepRow}>
            <label className={s.field}>{say("rt.seq")}
              <input value={r.seq} inputMode="numeric" dir="ltr"
                onChange={(e) => set(i, "seq", e.target.value)} /></label>
            <label className={s.field}>{say("rt.stepName")}
              <input value={r.name} onChange={(e) =>
                set(i, "name", e.target.value)} /></label>
            <label className={s.field}>{say("rt.kind")}
              <select value={r.sub ? "sub" : "in"} onChange={(e) =>
                set(i, "sub", e.target.value === "sub")}>
                <option value="in">{say("rt.inHouse")}</option>
                <option value="sub">{say("rt.subcontract")}</option>
              </select></label>
            {r.sub ? <>
              <label className={s.field}>{say("rt.supplier")}
                <input value={r.supplier} onChange={(e) =>
                  set(i, "supplier", e.target.value)} /></label>
              <AmountInput label={say("rt.fee")} value={r.fee}
                onChange={(v) => set(i, "fee", v)} /></> :
              <label className={s.field}>{say("rt.centre")}
                <select value={r.wc} onChange={(e) =>
                  set(i, "wc", e.target.value)}>
                  <option value="">{say("bom.choose")}</option>
                  {m.centres.map((c) => <option key={c.id} value={c.id}>
                    {c.code}</option>)}</select></label>}
            <label className={s.field}>{say("rt.setup")}
              <input value={r.setup} inputMode="numeric" dir="ltr"
                onChange={(e) => set(i, "setup", e.target.value)} /></label>
            <label className={s.field}>{say("rt.run")}
              <input value={r.run} inputMode="numeric" dir="ltr"
                onChange={(e) => set(i, "run", e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.small}`}
              onClick={() => setSteps(steps.filter((_, j) => j !== i))}>
              {say("bom.remove")}</button>
          </div>))}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setSteps([...steps, { seq: String(
              (Math.max(0, ...ops.map((o) => o.seq)) || 0) + 10),
            name: "", sub: false, wc: "", supplier: "", fee: "0",
            setup: "0", run: "0" }])}>{say("rt.addStep")}</button></div>
        {bad && steps.length > 0 && <p className={s.error} role="alert">
          {say("rt.bad")}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={bad}>{say("cmn.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("mfg", "routings")}>{say("cmn.cancel")}</a></div>
      </form>}
    </Page>
  );
}
