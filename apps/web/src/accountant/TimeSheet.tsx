import { useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { windowWhy } from "./model";
import { SAMPLE, sampleEnd } from "./sample";
import { useWork } from "./useWork";
import s from "./accountant.module.css";

/**
 * The time box: give access to a named person for a window of days
 * (mode "give"), or move the end date later (mode "extend"). Both are
 * stamped with who and when, both can be taken back from the toast, and
 * both write an audit line.
 */
export function TimeSheet(p: { mode: "give" | "extend"; onClose(): void }) {
  const { state, dispatch } = useDemo();
  const w = useWork();
  const toast = useToast();
  const g = state.acctGrant;
  const give = p.mode === "give";
  const [v, setV] = useState({ name: "", firm: "", email: "",
    from: w.today, to: give ? "" : g?.toIso ?? "" });
  const [error, setError] = useState<string | null>(null);
  const say = w.say;
  const set = (k: string, x: string): void => {
    setV({ ...v, [k]: x });
    setError(null);
  };
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (give && v.name.trim() === "") return setError(say("e.name"));
    if (give && !/^\S+@\S+\.\S+$/.test(v.email.trim())) {
      return setError(say("e.email"));
    }
    const from = give ? v.from : g?.fromIso ?? v.from;
    const why = windowWhy(from, v.to, w.today, give ? null
      : g?.toIso ?? null);
    if (why !== null) return setError(say(`w.${why}`));
    if (give) {
      dispatch({ type: "acct-grant", grant: { name: v.name.trim(),
        firm: v.firm.trim(), email: v.email.trim(), fromIso: v.from,
        toIso: v.to, stamp: w.stamp() } });
      toast.show(say("g.done", { name: v.name.trim(),
        date: w.date(v.to) }), () => dispatch({ type: "acct-ungrant" }));
    } else if (g !== null) {
      const id = `acct-chg-${state.nextAcct}`;
      dispatch({ type: "acct-extend", toIso: v.to, stamp: w.stamp() });
      toast.show(say("g.extended", { date: w.date(v.to) }),
        () => dispatch({ type: "acct-extend-undo", toIso: g.toIso, id }));
    }
    p.onClose();
  };
  return (
    <Sheet open title={say(give ? "t.give" : "t.extend")}
      onClose={p.onClose}>
      <form className={s.form} onSubmit={submit} noValidate>
        {give && (
          <>
            <button type="button" className={`${b.btn} ${b.secondary} ${
              s.tap}`} onClick={() => setV({ ...SAMPLE, from: w.today,
              to: sampleEnd(w.today) })}>{say("fill")}</button>
            <label className={s.field}><span>{say("f.name")}</span>
              <input className={s.input} value={v.name} autoComplete="off"
                onChange={(e) => set("name", e.target.value)} /></label>
            <label className={s.field}><span>{say("f.firm")}</span>
              <input className={s.input} value={v.firm} autoComplete="off"
                onChange={(e) => set("firm", e.target.value)} /></label>
            <label className={s.field}><span>{say("f.email")}</span>
              <input className={s.input} type="email" value={v.email}
                autoComplete="off"
                onChange={(e) => set("email", e.target.value)} /></label>
            <label className={s.field}><span>{say("f.from")}</span>
              <input className={s.input} type="date" value={v.from}
                onChange={(e) => set("from", e.target.value)} /></label>
          </>
        )}
        <label className={s.field}>
          <span>{say(give ? "f.to" : "f.toNew")}</span>
          <input className={s.input} type="date" value={v.to}
            onChange={(e) => set("to", e.target.value)} />
          <small>{say("f.max")}</small></label>
        <p className={s.note}>{say("f.role")}</p>
        {error !== null && <p className={s.alert} role="alert">{error}</p>}
        <div className={s.acts}>
          <button type="submit" className={`${b.btn} ${b.primary} ${s.tap}`}>
            {say(give ? "give" : "save")}</button>
          <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
            onClick={p.onClose}>{say("cancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}
