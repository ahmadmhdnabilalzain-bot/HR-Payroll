import { useState } from "react";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import { Card, SectionHeader } from "../ui/kit";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { directoryOf } from "./asks-hook";
import { ruleLines, skipText, whoText } from "./describe";
import { resolve } from "./engine";
import type { RouteStep, StepDef } from "./types";
import { useWorkflow } from "./useWorkflow";
import { wiredType } from "./wired";
import w from "./workflow.module.css";

/** The sample amount in fils, or null when it does not read. */
function sampleFils(text: string): bigint | null {
  try { return BigInt(parseAmountInput(text)); } catch { return null; }
}

/**
 * Who signs off, in which order, for a sample request: a requester, an
 * amount and a department. Reads the draft, so a change shows before
 * it is saved. The rule in plain words sits under it.
 */
export function Preview(p: { type: string; steps: StepDef[] }) {
  const o = useWorkflow();
  const { say, words } = o;
  const hidden = amountsHidden(o.state);
  const [who, setWho] = useState(personFor(o.data, "employee"));
  const [amount, setAmount] = useState("2000");
  const [dept, setDept] = useState<string | null>(null);
  const wired = wiredType(p.type)!;
  const base = wired.requestOf(o.data, who, sampleFils(amount));
  const req = { ...base, departmentId: dept ?? base.departmentId };
  const r = resolve({ type: p.type, steps: p.steps, on: true, version: 0 },
    req, o.today, directoryOf(o.data, o.lang));
  const skipped = r.route.steps.filter((s) => s.skipped !== null);
  return (
    <Card as="section" labelledBy="wf-prev" pad="md" className={w.block}>
      <SectionHeader level={2} id="wf-prev" title={say("prev.title")} />
      <div className={w.pair}>
        <label className={w.field}><span>{say("prev.who")}</span>
          <select value={who} onChange={(e) => { setWho(e.target.value);
            setDept(null); }}>
            {o.people.map((x) => (
              <option key={x.id} value={x.id}>{x.name}</option>))}
          </select></label>
        {wired.hasAmount && (
          <label className={w.field}><span>{say("prev.amount")}</span>
            <input inputMode="decimal" dir="ltr" readOnly={hidden}
              value={hidden ? MONEY_MASK : amount}
              onChange={(e) => setAmount(e.target.value.trim())} />
          </label>)}
        <label className={w.field}><span>{say("prev.dept")}</span>
          <select value={req.departmentId}
            onChange={(e) => setDept(e.target.value)}>
            {o.departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name[o.lang]}</option>))}
          </select>
          <small>{say("prev.deptNote")}</small></label>
      </div>
      {r.groups.length === 0 ? <p className={w.quiet}>{say("prev.empty")}</p>
        : (
          <ol className={w.order} aria-label={say("prev.title")}>
            {r.groups.map((g, i) => <GroupRow key={i} n={i + 1} g={g} />)}
          </ol>)}
      {skipped.length > 0 && (
        <ul className={w.rule}>
          {skipped.map((s) => (
            <li key={s.key}>{say("prev.skipped", { n: s.index,
              who: whoText(s.who, words),
              reason: skipText(s.skipped!, words) })}</li>))}
        </ul>)}
      <h3 className={w.sub}>{say("explain.rule")}</h3>
      {p.steps.length === 0 ? <p className={w.quiet}>{say("steps.none")}</p>
        : (
          <ul className={w.rule}>
            {ruleLines(p.steps, words).map((l) => <li key={l}>{l}</li>)}
          </ul>)}
    </Card>
  );
}

function GroupRow(p: { n: number; g: RouteStep[] }) {
  const { say } = useWorkflow();
  return (
    <li>
      <span className={w.typeName}>{say("prev.group", { n: p.n,
        names: p.g.map((s) => s.name).join(say("prev.and")) })}</span>
      {p.g.length > 1 && <span className={w.quiet}>
        {" "}{say("prev.together")}</span>}
      {p.g.map((s) => (
        <span key={s.key} className={w.quiet}>
          {s.escalate !== null && s.escalate.toName !== "" && (
            <span className={w.line}>{say("prev.esc", {
              name: s.escalate.toName, days: s.escalate.days })}</span>)}
          {s.notify.length > 0 && (
            <span className={w.line}>{say("prev.notify", {
              names: s.notify.map((x) => x.name).join(", ") })}</span>)}
        </span>))}
    </li>
  );
}
