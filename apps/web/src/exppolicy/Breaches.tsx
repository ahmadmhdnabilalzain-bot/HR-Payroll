import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import tpl from "../ui/templates/templates.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { Guide, PageHead } from "../ui/templates";
import { breachExplanation } from "./explain";
import { foundOf, mayOffice, type Found } from "./model";
import { policyOf } from "./state";
import { useSay, type WordKey } from "./words";
import s from "./exppolicy.module.css";

/** One breach: the word, the working, and what was done about it. */
function Row(p: { f: Found; own: boolean }) {
  const say = useSay();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [need, setNeed] = useState(false);
  const { f } = p;
  const done = state.expExceptions[f.key];
  const word = say(`code.${f.breach.code}` as WordKey);
  const may = !p.own && mayOffice(state) && !state.readOnly;
  const decide = (decision: "signed-off" | "returned"): void => {
    dispatch({ type: "exp-policy-exception", key: f.key,
      claimId: f.claim.id, decision, reason,
      by: personFor(data, state.role), on: data.people.asOf,
      role: state.role });
    toast.show(say(decision === "signed-off" ? "br.done" : "br.back"));
    setAsking(false);
  };
  const who = (id: string): string => data.employee(id).name.en;
  return (
    <div className={s.breach}>
      <div className={s.head}>
        <Explainable explanation={breachExplanation(f,
          policyOf(state).version, say, word)}>
          <StatusChip tone="critical">{word}</StatusChip>
          {" "}{say("br.why")}
        </Explainable>
        {done === undefined && (f.breach.action === "block"
          ? <StatusChip tone="critical">{say("br.blocked")}</StatusChip>
          : <StatusChip tone="attention">{say("br.open")}</StatusChip>)}
      </div>
      {done?.decision === "signed-off" && <p className={s.muted}>
        {p.own ? say("br.signedMine", { on: done.on })
          : say("br.signed", { by: who(done.by), on: done.on,
            reason: done.reason })}</p>}
      {done?.decision === "returned" && <p className={s.muted}>
        {say("br.returned", { by: who(done.by), on: done.on })}</p>}
      {done === undefined && may && !asking && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setAsking(true)}>{say("br.signOff")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => decide("returned")}>{say("br.return")}</button>
        </div>)}
      {done === undefined && may && asking && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          if (reason.trim() === "") return setNeed(true);
          decide("signed-off");
        }}>
          <label className={s.field}>{say("br.reason")}
            <input value={reason} onChange={(e) => {
              setReason(e.target.value);
              setNeed(false);
            }} /></label>
          {need && <p role="alert" className={s.error}>
            {say("br.needReason")}</p>}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("br.confirm")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setAsking(false)}>{say("br.cancel")}</button>
          </div>
        </form>)}
    </div>
  );
}

/**
 * `#/exppolicy/breaches` (HR, General manager) and `#/exppolicy/mine`
 * (the employee, own claims only): the demo's expense claims checked
 * read-only against the policy in force. The only things written are
 * the exceptions, in this module's own slice.
 */
export function Breaches(p: { mine: boolean }) {
  const say = useSay();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const all = foundOf(data, state).filter((f) =>
    !p.mine || f.claim.employeeId === me);
  const claims = [...new Map(all.map((f) => [f.claim.id, f.claim]))
    .values()];
  return (
    <div className={tpl.page}>
      <PageHead title={say(p.mine ? "br.mineTitle" : "br.title")}
        lede={say(p.mine ? "br.mineLede" : "br.lede")} />
      {claims.length === 0 ? (
        <Guide title={say(p.mine ? "br.gMine" : "br.gTitle")}
          why={say("br.gWhy")}
          steps={[say("br.gS1"), say("br.gS2"), say("br.gS3")]} />) : (
        <ul className={s.list}>
          {claims.map((c) => {
            const mine = all.filter((f) => f.claim.id === c.id);
            return (
              <Card as="li" key={c.id} pad="md">
                <SectionHeader level={3} title={<a className={s.name}
                  href={c.href}>{say("br.claim", { who: c.name,
                    what: c.label.split(",")[0] ?? c.label,
                    date: c.date })}</a>}
                  count={say("br.count", { count: mine.length })}
                  sub={<Money value={c.amount} size="sm" />} />
                {mine.map((f) => <Row key={f.key} f={f} own={p.mine} />)}
              </Card>);
          })}
        </ul>)}
    </div>
  );
}
