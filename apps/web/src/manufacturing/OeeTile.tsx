import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { oeeExplain } from "./explain-master";
import { oeeOf } from "./math/oee";
import type { Mfg } from "./useMfg";
import m2 from "./mfg-master.module.css";
import s from "./mfg.module.css";

const num = (t: string): number => /^\d{1,7}$/.test(t.trim())
  ? Number(t) : -1;

/** One card per work centre with its OEE, and a form to log a shift. */
export function OeeTile(p: { st: Mfg }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const [f, setF] = useState({ wc: m.centres[0]?.id ?? "", date: st.today,
    planned: "480", down: "0", ideal: "1", units: "0", good: "0" });
  const set = (k: keyof typeof f, v: string): void =>
    setF({ ...f, [k]: v });
  const ok = m.centres.some((c) => c.id === f.wc) && num(f.planned) > 0 &&
    num(f.down) >= 0 && num(f.down) <= num(f.planned) &&
    num(f.ideal) > 0 && num(f.units) >= 0 && num(f.good) >= 0 &&
    num(f.good) <= num(f.units);
  const save = (): void => {
    if (!ok || !st.canWork) return;
    st.act({ type: "mfg-oee-add", wcId: f.wc, date: f.date,
      plannedMin: num(f.planned), downMin: num(f.down),
      idealMinPerUnit: num(f.ideal), units: num(f.units),
      good: num(f.good), by: st.me });
    toast.show(say("oee.logged"));
  };
  return (
    <section aria-label={say("oee.title")}>
      <h2 className={s.h2}>{say("oee.title")}</h2>
      <p className={s.muted}>{say("oee.intro")}</p>
      {m.oee.length === 0 && <p className={s.muted}>{say("oee.none")}</p>}
      <ul className={m2.oee}>
        {m.centres.map((c) => {
          const logs = m.oee.filter((l) => l.wcId === c.id);
          if (logs.length === 0) return null;
          const o = oeeOf(logs);
          const nm = st.lang === "ar" && c.nameAr !== "" ? c.nameAr
            : c.name;
          return (
            <li key={c.id} className={m2.oeeCard}>
              <strong>{c.code} {nm}</strong>
              <Explainable explanation={oeeExplain(say, `${c.code} ${nm}`,
                logs, st.pct)}>
                <span className={m2.big}>{st.pct(o.oee)}</span>
              </Explainable>
              <span className={s.muted}>{say("oee.parts", {
                a: st.pct(o.availability), p: st.pct(o.performance),
                q: st.pct(o.quality) })}</span>
            </li>);
        })}
      </ul>
      {st.canWork && m.centres.length > 0 && <form className={s.form}
        onSubmit={(e) => { e.preventDefault(); save(); }}>
        <h3 className={s.h2}>{say("oee.log")}</h3>
        <label className={s.field}>{say("oee.centre")}
          <select value={f.wc} onChange={(e) => set("wc", e.target.value)}>
            {m.centres.map((c) => <option key={c.id} value={c.id}>
              {c.code}</option>)}</select></label>
        <label className={s.field}>{say("oee.date")}
          <input value={f.date} dir="ltr" onChange={(e) =>
            set("date", e.target.value)} /></label>
        {([["planned", "oee.planned"], ["down", "oee.down"],
          ["ideal", "oee.ideal"], ["units", "oee.units"],
          ["good", "oee.good"]] as const).map(([k, w]) => (
          <label key={k} className={s.field}>{say(w)}
            <input value={f[k]} inputMode="numeric" dir="ltr"
              onChange={(e) => set(k, e.target.value)} /></label>))}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!ok}>{say("oee.save")}</button></div>
      </form>}
    </section>
  );
}
