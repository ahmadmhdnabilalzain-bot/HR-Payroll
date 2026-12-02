import { sayWhy } from "./words";
import { useState } from "react";
import b from "../ui/button.module.css";
import { MoneyField } from "./c-bits";
import { parseMinor } from "./c-moves";
import { previewRecharge, type Preview } from "./c-recharge";
import { PreviewPair } from "./c-Preview";
import type { C } from "./c-use";
import { ENTITIES } from "./data";
import { whyNotRecharge, type RechargeInput } from "./ic";
import { CURRENCIES, isCcy, type Ccy } from "./types";
import { Card, SectionHeader } from "../ui/kit";
import s from "./moves.module.css";

/** Post a recharge between two entities as a pair of journals. */
export function RechargeForm(p: { c: C }) {
  const { c } = p;
  const { say, e } = c;
  const [from, setFrom] = useState("e-digital");
  const [to, setTo] = useState("e-india");
  const [date, setDate] = useState(c.today);
  const [ccy, setCcy] = useState<Ccy>("USD");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (!c.money) {
    return (
      <Card as="div" variant="tinted" tone="info" pad="sm" informational>
        <p className={s.line}>{say("c.r.noMoney")}</p>
      </Card>
    );
  }
  const minor = parseMinor(amount);
  const input: RechargeInput = { from, to, date, ccy,
    amount: minor ?? 0n, memo };
  const pv: Preview | null = minor === null ? null
    : previewRecharge(e, { ...input, memo: memo || "preview" });
  const problem = (): string | null => {
    if (minor === null) return say("c.p.badAmount");
    const why = whyNotRecharge(input);
    if (why !== null) return sayWhy(say, why);
    if (pv?.kind === "none" && pv.missing !== null) {
      return say("c.p.noRate", { ccy: pv.missing.ccy,
        date: c.day(pv.missing.date) });
    }
    return null;
  };
  const submit = (): void => {
    setDone(false);
    const why = problem();
    if (why !== null) { setMsg(why); return; }
    c.dispatch({ type: "ent-recharge", input, by: c.me, on: c.stamp() });
    setMsg(null);
    setDone(true);
    setAmount("");
    setMemo("");
  };
  const ents = (v: string, set: (x: string) => void, label: string) => (
    <label className={s.field}>{label}
      <select value={v} onChange={(x) => set(x.target.value)}>
        {ENTITIES.map((x) => <option key={x.id} value={x.id}>
          {c.entity(x.id)}</option>)}
      </select></label>);
  return (
    <Card as="section" container pad="md" labelledBy="c-rform">
      <SectionHeader level={2} id="c-rform" title={say("c.p.title")} />
      <div className={s.grid2}>
        {ents(from, setFrom, say("c.p.from"))}
        {ents(to, setTo, say("c.p.to"))}
        <label className={s.field}>{say("c.p.date")}
          <input type="date" value={date}
            onChange={(x) => setDate(x.target.value)} /></label>
        <label className={s.field}>{say("c.p.ccy")}
          <select value={ccy} onChange={(x) =>
            isCcy(x.target.value) && setCcy(x.target.value)}>
            {CURRENCIES.map((k) => <option key={k}>{k}</option>)}
          </select></label>
        <MoneyField label={say("c.p.amount")} value={amount}
          onChange={setAmount} />
        <label className={s.field}>{say("c.p.memo")}
          <input value={memo} maxLength={120}
            onChange={(x) => setMemo(x.target.value)} /></label>
      </div>
      <PreviewPair pv={pv} i={input} c={c} />
      {msg !== null && <p role="alert" className={s.error}>{msg}</p>}
      {done && <p role="status" className={s.muted}>{say("c.p.done")}</p>}
      <p><button type="button" className={`${b.btn} ${b.primary}`}
        onClick={submit}>{say("c.p.submit")}</button></p>
    </Card>
  );
}
