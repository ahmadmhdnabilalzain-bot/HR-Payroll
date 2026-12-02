import { useState } from "react";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import b from "../ui/button.module.css";
import { useDemo } from "../demo/state";
import { parseMinorText, whyNotPaySet } from "./b-fx";
import type { Fx } from "./b-use";
import { Card, SectionHeader } from "../ui/kit";
import { CURRENCIES, isCcy } from "./types";
import s from "./fx.module.css";

/** A pay figure typed in; it shows the mask while amounts are hidden. */
function Amount(p: { label: string; value: string;
  onChange: (v: string) => void }) {
  const hidden = amountsHidden(useDemo().state);
  return (
    <label className={s.field}>{p.label}
      <input value={hidden ? MONEY_MASK : p.value} readOnly={hidden}
        inputMode="decimal" dir="ltr"
        onChange={(e) => p.onChange(e.target.value)} /></label>
  );
}

/** Pay currency of one person from a date, with a reason. */
export function PaySet(p: { fx: Fx; personId: string;
  onDone: () => void }) {
  const { say, name, today } = p.fx;
  const [v, setV] = useState({ ccy: "AED", basic: "", housing: "",
    transport: "", from: today, reason: "" });
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (x: string): void =>
    setV({ ...v, [k]: x });
  const save = (): void => {
    const why = whyNotPaySet(v);
    setErr(why);
    if (why !== null || !isCcy(v.ccy)) return;
    p.fx.act({ type: "ent-pay-set", personId: p.personId, from: v.from,
      pay: { ccy: v.ccy, basic: parseMinorText(v.basic) ?? 0n,
        housing: parseMinorText(v.housing) ?? 0n,
        transport: parseMinorText(v.transport) ?? 0n },
      reason: v.reason, by: p.fx.me, on: p.fx.stamp() });
    p.onDone();
  };
  return (
    <Card as="section" container pad="md">
      <form className={s.form} onSubmit={(e) => { e.preventDefault(); save(); }}
        aria-label={say("b.set.title")}>
        <SectionHeader level={2}
          title={say("b.set.for", { who: name(p.personId) })} />
        <div className={s.grid4}>
          <label className={s.field}>{say("b.set.ccy")}
            <select value={v.ccy} onChange={(e) => set("ccy")(e.target.value)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></label>
          <Amount label={say("b.set.basic")} value={v.basic}
            onChange={set("basic")} />
          <Amount label={say("b.set.housing")} value={v.housing}
            onChange={set("housing")} />
          <Amount label={say("b.set.transport")} value={v.transport}
            onChange={set("transport")} />
        </div>
        <div className={s.grid2}>
          <label className={s.field}>{say("b.set.from")}
            <input type="date" value={v.from}
              onChange={(e) => set("from")(e.target.value)} /></label>
          <label className={s.field}>{say("b.set.reason")}
            <input value={v.reason}
              onChange={(e) => set("reason")(e.target.value)} /></label>
        </div>
        {err !== null && <p role="alert" className={s.alert}>{say(err)}</p>}
        <span>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("b.set.save")}</button>{" "}
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onDone}>{say("b.cancel")}</button>
        </span>
      </form>
    </Card>
  );
}
