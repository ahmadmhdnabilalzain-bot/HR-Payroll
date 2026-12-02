import { sayWhy } from "./words";
import { useState } from "react";
import b from "../ui/button.module.css";
import { RATE_CCYS } from "./b-fx";
import type { Fx } from "./b-use";
import { Card, SectionHeader } from "../ui/kit";
import { whyNotRate } from "./state";
import s from "./fx.module.css";

/** Add a rate: the person types it and names where it came from. */
export function RateForm(p: { fx: Fx }) {
  const { say, today } = p.fx;
  const [ccy, setCcy] = useState("USD");
  const [date, setDate] = useState(today);
  const [rate, setRate] = useState("");
  const [source, setSource] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const submit = (): void => {
    const why = whyNotRate(ccy, date, rate, source);
    setErr(why === null ? null : sayWhy(say, why));
    if (why !== null) return;
    p.fx.act({ type: "ent-rate-add", ccy, date, rate, source,
      by: p.fx.me, on: p.fx.stamp() });
    setRate("");
    setSource("");
  };
  return (
    <Card as="section" container pad="md">
      <form className={s.form} aria-label={say("b.rate.add")}
        onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <SectionHeader level={2} title={say("b.rate.add")} />
        <div className={s.grid2}>
          <label className={s.field}>{say("b.rate.ccy")}
            <select value={ccy} onChange={(e) => setCcy(e.target.value)}>
              {RATE_CCYS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></label>
          <label className={s.field}>{say("b.rate.date")}
            <input type="date" value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}>{say("b.rate.value")}
            <input value={rate} inputMode="decimal" dir="ltr"
              onChange={(e) => setRate(e.target.value)} /></label>
          <label className={s.field}>{say("b.rate.source")}
            <input value={source}
              onChange={(e) => setSource(e.target.value)} /></label>
        </div>
        {err !== null && <p role="alert" className={s.alert}>{err}</p>}
        <p><button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("b.rate.addGo")}</button></p>
      </form>
    </Card>
  );
}
