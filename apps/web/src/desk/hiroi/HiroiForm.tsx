import { useState } from "react";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import s from "./Hiroi.module.css";
import { useDo } from "../ui";
import { IDEA, type Picture } from "./model";
import { SAMPLE_REVENUE_FILS } from "./seed";
import type { Say } from "./words";

/** Whole dirhams and up to two decimals, as fils, or null. */
export function parseFils(text: string): bigint | null {
  const m = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(
    text.trim().replace(/[,\s]/g, ""));
  if (m === null) return null;
  const n = BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0") ||
    "0");
  return n > 0n ? n : null;
}

/**
 * What the company types: a revenue figure for one department over the
 * last twelve months. Each save is a logged step with an undo. Revenue
 * is for a department; there is no field for a person.
 */
export function HiroiForm(p: { pic: Picture; say: Say }) {
  const { pic, say } = p;
  const act = useDo();
  const [dept, setDept] = useState(pic.depts[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [bad, setBad] = useState(false);
  const one = (id: string, fils: bigint) => ({ idea: IDEA,
    kind: "hiroi-revenue", ref: id, data: { fils: Number(fils) } });
  const save = (): void => {
    const f = parseFils(amount);
    setBad(f === null);
    if (f !== null) {
      act.log(one(dept, f), say("said.revenue"));
      setAmount("");
    }
  };
  const sample = (): void => act.logMany(Object.entries(
    SAMPLE_REVENUE_FILS).map(([id, f]) => one(id, BigInt(f))),
  say("said.sample"));
  return (
    <Card as="section" container labelledBy="hiroi-set">
      <SectionHeader id="hiroi-set" title={say("set.title")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <label className={s.field}>{say("set.dept")}
          <select className={s.input} value={dept}
            onChange={(e) => setDept(e.target.value)}>
            {pic.depts.map((d) => <option key={d.id} value={d.id}>
              {d.name}</option>)}
          </select></label>
        <label className={s.field}>{say("set.amount")}
          <input className={s.input} inputMode="decimal" value={amount}
            onChange={(e) => setAmount(e.target.value)} /></label>
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}>
            {say("set.save")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={sample}>{say("set.sample")}</button>
        </div>
        {bad && <p className={s.warn} role="alert">{say("set.bad")}</p>}
      </form>
      <p className={s.muted}>{say("set.note")}</p>
    </Card>
  );
}
