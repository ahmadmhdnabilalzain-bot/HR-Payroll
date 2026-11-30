import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Method, Page, Tabs } from "./Bits";
import { PlanRows } from "./PlanRows";
import { isMade, partOf } from "./world";
import { tryNum } from "./ops-util";
import { purchasePort } from "./ports";
import type { Mfg } from "./useMfg";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

function DemandForm(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const made = m.parts.filter(isMade);
  const [partId, setPartId] = useState(made[0]?.id ?? "");
  const [qty, setQty] = useState("");
  const [date, setDate] = useState(st.today);
  const [source, setSource] = useState("");
  const n = tryNum(qty);
  return (
    <form className={o.inline} onSubmit={(e) => { e.preventDefault();
      if (n === null || n < 1 || date === "") return;
      st.act({ type: "mfg-demand-add", partId, qty: n, date, source,
        by: st.me, on: st.today });
      toast.show(say("mrp.dem.saved")); setQty(""); }}>
      <label className={s.field}>{say("mrp.dem.part")}
        <select value={partId} onChange={(e) => setPartId(e.target.value)}>
          {made.map((x) => <option key={x.id} value={x.id}>
            {x.code} {st.nameOf(x)}</option>)}</select></label>
      <label className={s.field}>{say("mrp.dem.qty")}
        <input value={qty} inputMode="numeric" dir="ltr"
          onChange={(e) => setQty(e.target.value)} /></label>
      <label className={s.field}>{say("mrp.dem.date")}
        <input type="date" value={date} dir="ltr"
          onChange={(e) => setDate(e.target.value)} /></label>
      <label className={s.field}>{say("mrp.dem.source")}
        <input value={source} onChange={(e) => setSource(e.target.value)} />
      </label>
      <button type="submit" className={`${b.btn} ${b.primary}`}
        disabled={n === null || n < 1 || date === ""}>
        {say("mrp.dem.add")}</button>
    </form>
  );
}

/** `#/mfg/mrp`: demand, open buys, the run, shortages and planned
 * orders, and the purchase requests kept here. */
export function MrpPage(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const [horizon, setHorizon] = useState("60");
  const h = tryNum(horizon);
  const last = m.runs[m.runs.length - 1];
  const port = purchasePort();
  return (
    <Page title={say("mrp.title")}>
      <Tabs at="mrp" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("mrp.intro")}</p>
      <p className={s.honest}>{say(port.present ? "mrp.viaPurchase"
        : "mrp.noPurchase")}</p>
      <h2 className={s.h2}>{say("mrp.dem.title")}</h2>
      {m.demand.length === 0 && <p className={s.muted}>
        {say("mrp.dem.none")}</p>}
      <ul className={s.rows}>
        {m.demand.map((d) => {
          const part = partOf(m, d.partId);
          return (
            <li key={d.id} className={s.row}>
              <div className={s.rowMain}>
                <strong>{part?.code} {part === undefined ? ""
                  : st.nameOf(part)}</strong>
                <span>{say("mrp.dem.line", { qty: st.num(d.qty),
                  date: st.day(d.date) })}</span>
                <span className={s.muted}>{d.source}</span>
              </div>
              {st.canWork && <div className={s.rowSide}>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => { st.act({ type: "mfg-demand-remove",
                    id: d.id, by: st.me });
                  toast.show(say("mrp.dem.removed")); }}>
                  {say("mrp.dem.remove")}</button></div>}
            </li>);
        })}
      </ul>
      {st.canWork && <DemandForm st={st} />}
      <h2 className={s.h2}>{say("mrp.buys.title")}</h2>
      {m.openBuys.length === 0 && <p className={s.muted}>
        {say("mrp.buys.none")}</p>}
      <ul className={s.rows}>
        {m.openBuys.map((x) => {
          const part = partOf(m, x.partId);
          return (
            <li key={x.id} className={s.row}><div className={s.rowMain}>
              <strong>{part?.code} {part === undefined ? ""
                : st.nameOf(part)}</strong>
              <span>{say("mrp.dem.line", { qty: st.num(x.qty),
                date: st.day(x.date) })}</span>
              <span className={s.muted}>{x.ref}</span></div></li>);
        })}
      </ul>
      <h2 className={s.h2}>{say("mrp.run.title")}</h2>
      {st.canWork && <form className={o.inline} onSubmit={(e) => {
        e.preventDefault();
        if (h === null || h < 1 || h > 365) return;
        st.act({ type: "mfg-mrp-run", date: st.today, horizon: h,
          by: st.me });
        toast.show(say("mrp.run.done")); }}>
        <label className={s.field}>{say("mrp.run.horizon")}
          <input value={horizon} inputMode="numeric" dir="ltr"
            onChange={(e) => setHorizon(e.target.value)} /></label>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={h === null || h < 1 || h > 365}>
          {say("mrp.run.go", { day: st.day(st.today) })}</button>
      </form>}
      {last === undefined && <p className={s.muted}>{say("mrp.run.never")}
      </p>}
      {last !== undefined && <>
        <p className={s.muted}>{say("mrp.run.last", {
          day: st.day(last.date), n: st.num(last.horizon) })}</p>
        <h2 className={s.h2}>{say("mrp.short.title")}</h2>
        {last.shortages.length === 0 && <p className={s.muted}>
          {say("mrp.short.none")}</p>}
        <ul className={s.rows}>
          {last.shortages.map((x) => {
            const part = partOf(m, x.partId);
            return (
              <li key={`${x.partId}:${x.date}`} className={s.row}>
                <div className={s.rowMain}>
                  <strong>{part?.code} {part === undefined ? ""
                    : st.nameOf(part)}</strong>
                  <span>{say("mrp.short.line", { qty: st.num(x.short),
                    date: st.day(x.date) })}</span></div></li>);
          })}
        </ul>
      </>}
      <h2 className={s.h2}>{say("mrp.plan.title")}</h2>
      <PlanRows st={st} />
      <h2 className={s.h2}>{say("mrp.reqs.title")}</h2>
      {m.reqs.length === 0 && <p className={s.muted}>
        {say("mrp.reqs.none")}</p>}
      <ul className={s.rows}>
        {m.reqs.map((r) => {
          const part = partOf(m, r.partId);
          return (
            <li key={r.id} className={s.row}><div className={s.rowMain}>
              <strong>{part?.code} {part === undefined ? ""
                : st.nameOf(part)}</strong>
              <span>{say("mrp.reqs.line", { qty: st.num(r.qty),
                date: st.day(r.needBy) })}</span>
              <span className={s.muted}>{r.supplier === "" ? ""
                : r.supplier} {say(r.via === "purchase" ? "mrp.reqs.sent"
                : "mrp.reqs.kept")}</span></div></li>);
        })}
      </ul>
    </Page>
  );
}
