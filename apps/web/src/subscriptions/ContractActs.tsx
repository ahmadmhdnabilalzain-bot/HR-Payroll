import { changeCharge, daysBetween } from "@payroll/engine";
import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, Err } from "./Bits";
import { mayWork } from "./access";
import type { Contract } from "./model";
import { reasonOk, whyNotStep } from "./rules";
import type { Subs } from "./useSubs";
import type { WordKey } from "./words";
import s from "./subscriptions.module.css";

type Mode = "pause" | "resume" | "cancel" | "change" | "renew";
const MODES: Record<string, Mode[]> = {
  active: ["pause", "change", "renew", "cancel"],
  paused: ["resume", "renew", "cancel"], cancelled: [] };

const WHY: Record<string, WordKey> = { state: "ct.whyState",
  date: "ct.whyDate", "before-start": "ct.whyBefore", reason: "ct.whyReason",
  plan: "ct.whyPlan", same: "ct.whySame", term: "ct.whyTerm" };

/** The steps on one contract, each a small form with a confirm. */
export function ContractActs(p: { subs: Subs; c: Contract }) {
  const { subs, c } = p;
  const { say } = subs;
  const toast = useToast();
  const [mode, setMode] = useState<Mode | null>(null);
  const [date, setDate] = useState(subs.today);
  const [reason, setReason] = useState("");
  const [toPlan, setToPlan] = useState("");
  const [term, setTerm] = useState("12");
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  if (!mayWork(subs.seat) || (MODES[c.state] ?? []).length === 0) {
    return null;
  }
  const others = subs.plans.filter((x) => x.id !== c.planId);
  const target = subs.plans.find((x) => x.id === toPlan);
  const inside = c.cur !== null && daysBetween(c.cur.from, date) >= 0 &&
    daysBetween(date, c.cur.to) > 0;
  const prev = mode === "change" && target !== undefined && inside
    ? changeCharge({ oldPrice: c.cur!.price, newPrice: target.price,
      from: c.cur!.from, to: c.cur!.to, on: date }) : null;
  const open = (m: Mode): void => { setMode(m); setErr(""); setDone("");
    setDate(subs.today); };
  const confirm = (): void => {
    if (mode === null) return;
    const step = mode === "renew" ? subs.today : date;
    const why = whyNotStep(c, mode, step);
    if (why !== null) { setErr(say(WHY[why]!)); return; }
    const by = subs.me;
    const on = subs.today;
    if (mode === "pause") subs.act({ type: "subs-pause", id: c.id, date,
      by, on });
    else if (mode === "resume") {
      const last = c.pauses.at(-1);
      if (last !== undefined && daysBetween(last.from, date) < 0) {
        setErr(say("ct.whyDate")); return;
      }
      subs.act({ type: "subs-resume", id: c.id, date, by, on });
    } else if (mode === "cancel") {
      if (!reasonOk(reason)) { setErr(say("ct.whyReason")); return; }
      subs.act({ type: "subs-cancel", id: c.id, date, reason, by, on });
    } else if (mode === "change") {
      if (target === undefined) { setErr(say("ct.whyPlan")); return; }
      subs.act({ type: "subs-change", id: c.id, toPlanId: toPlan, date,
        by, on });
    } else {
      const n = /^\d{1,3}$/.test(term.trim()) ? Number(term) : 0;
      if (n < 1 || n > 120) { setErr(say("ct.whyTerm")); return; }
      subs.act({ type: "subs-renew", id: c.id, termMonths: n, by, on });
    }
    setErr("");
    setDone(say(`ct.done.${mode}`));
    toast.show(say(`ct.done.${mode}`));
    setMode(null);
  };
  return (
    <section aria-label={say("ct.actions")}>
      <h2 className={s.h2}>{say("ct.actions")}</h2>
      <div className={s.actions}>
        {(MODES[c.state] ?? []).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m}
            className={`${b.btn} ${mode === m ? b.primary : b.secondary}`}
            onClick={() => open(m)}>{say(`ct.a.${m}`)}</button>))}
      </div>
      {done !== "" && <p className={s.muted} role="status">{done}</p>}
      {mode !== null && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          confirm(); }}>
          <p className={s.muted}>{say(`ct.h.${mode}`)}</p>
          {mode !== "renew" && <label className={s.field}>
            {say("ct.date")}
            <input type="date" value={date}
              onChange={(e) => setDate(e.target.value)} /></label>}
          {mode === "cancel" && <label className={s.field}>
            {say("ct.reason")}
            <input value={reason}
              onChange={(e) => setReason(e.target.value)} /></label>}
          {mode === "renew" && <label className={s.field}>
            {say("ct.renewTerm")}
            <input value={term} inputMode="numeric" dir="ltr"
              onChange={(e) => setTerm(e.target.value)} /></label>}
          {mode === "change" && <>
            <label className={s.field}>{say("ct.newPlan")}
              <select value={toPlan}
                onChange={(e) => setToPlan(e.target.value)}>
                <option value="">{say("co.pick")}</option>
                {others.map((x) => <option key={x.id} value={x.id}>
                  {subs.lang === "ar" ? x.nameAr : x.name}</option>)}
              </select></label>
            {target !== undefined && (prev === null
              ? <p className={s.note}>{say("ct.nextCycle")}</p>
              : <div className={s.note}>
                <p>{say("ct.prorata", { unused: prev.unusedDays,
                  total: prev.totalDays })}</p>
                <p>{say("ct.credit1")}: <Amt n={prev.credit} /></p>
                <p>{say("ct.charge1")}: <Amt n={prev.charge} /></p>
                <p>{prev.difference >= 0 ? say("ct.billedNowLine")
                  : say("ct.carriedLine")}: <Amt n={Math.abs(
                  prev.difference)} /></p></div>)}
          </>}
          <Err text={err} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("ct.confirm")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setMode(null)}>{say("cancel")}</button>
          </div>
        </form>)}
    </section>
  );
}
