import { useState } from "react";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import s from "../desk.module.css";
import { useDo } from "../ui";
import { parseFils } from "./alloc";
import { IDEA, type Picture } from "./model";
import { SAMPLE_PRESENT_FILS, SAMPLE_TARGET_FILS } from "./seed";
import type { Say } from "./words";

/**
 * What the company types: the target for the period and, if it likes,
 * the present split to compare with. Each save is a logged step with
 * an undo. Amounts are typed as dirhams and read as whole fils.
 */
export function QuotaForms(p: { pic: Picture; say: Say }) {
  const { pic, say } = p;
  const act = useDo();
  const [target, setTarget] = useState("");
  const [present, setPresent] = useState<Record<string, string>>({});
  const [bad, setBad] = useState(false);
  const key = pic.period.key;
  const target1 = (fils: bigint) => ({ idea: IDEA, kind: "quota-target",
    ref: key, data: { fils: Number(fils) } });
  const present1 = (id: string, fils: bigint) => ({ idea: IDEA,
    kind: "quota-present", ref: `${key}/${id}`, data: { fils:
      Number(fils) } });
  const saveTarget = (): void => {
    const f = parseFils(target);
    setBad(f === null);
    if (f !== null) {
      act.log(target1(f), say("said.target"));
      setTarget("");
    }
  };
  const savePresent = (): void => {
    const list = pic.rows.flatMap((r) => {
      const f = parseFils(present[r.id] ?? "");
      return f === null ? [] : [present1(r.id, f)];
    });
    if (list.length > 0) {
      act.logMany(list, say("said.present"));
      setPresent({});
    }
  };
  const sample = (): void => act.logMany([
    target1(BigInt(SAMPLE_TARGET_FILS)),
    ...pic.rows.filter((r) => SAMPLE_PRESENT_FILS[r.id] !== undefined)
      .map((r) => present1(r.id, BigInt(SAMPLE_PRESENT_FILS[r.id]!)))],
  say("said.sample"));
  return (
    <Card as="section" ariaLabel={say("set.title")}>
      <SectionHeader title={say("set.title")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        saveTarget();
      }}>
        <label className={s.field}>{say("set.target")}
          <input className={s.input} inputMode="decimal" value={target}
            onChange={(e) => setTarget(e.target.value)} /></label>
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}>
            {say("set.saveTarget")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={sample}>{say("set.sample")}</button>
        </div>
        {bad && <p className={s.warn} role="alert">{say("set.badAmount")}
        </p>}
      </form>
      {pic.rows.length > 0 && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          savePresent();
        }}>
          {pic.rows.map((r) => (
            <label key={r.id} className={s.field}>
              {say("set.present", { name: r.name })}
              <input className={s.input} inputMode="decimal"
                value={present[r.id] ?? ""} onChange={(e) =>
                  setPresent({ ...present, [r.id]: e.target.value })} />
            </label>))}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {say("set.savePresent")}</button>
          </div>
        </form>)}
      <p className={s.muted}>{say("set.note")}</p>
    </Card>
  );
}
