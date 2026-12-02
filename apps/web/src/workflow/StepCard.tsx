import { useState } from "react";
import { parseAmountInput } from "../i18n/amount-input";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import type { Condition, StepDef } from "./types";
import { useWorkflow } from "./useWorkflow";
import { NotifyList } from "./NotifyList";
import { WhoPick } from "./WhoPick";
import w from "./workflow.module.css";

type CondKind = "always" | "ge" | "lt" | "dept";

const kindOf = (c: Condition | null): CondKind => c === null ? "always"
  : c.kind === "department" ? "dept" : c.op === ">=" ? "ge" : "lt";

/** Typed AED as whole fils, or 0 when it does not read (the save
 * check then names the step). */
function filsOf(text: string): number {
  try { return Number(parseAmountInput(text)); } catch { return 0; }
}

/** One step of the draft: who, when, together or after, escalation,
 * who is told, and the buttons that move or remove it. */
export function StepCard(p: { step: StepDef; n: number; last: boolean;
  onChange(patch: Partial<StepDef>): void; onMove(by: -1 | 1): void;
  onRemove(): void }) {
  const { say } = useWorkflow();
  const s = p.step;
  const c = s.condition;
  const [amount, setAmount] = useState(c?.kind === "amount"
    ? (c.fils / 100).toFixed(2) : "");
  const base = `wf-${s.id}`;
  const setCond = (k: CondKind, text = amount): void => p.onChange({
    condition: k === "always" ? null : k === "dept"
      ? { kind: "department", departmentId: c?.kind === "department"
        ? c.departmentId : "" }
      : { kind: "amount", op: k === "ge" ? ">=" : "<", fils: filsOf(text) } });
  return (
    <Card as="li" pad="md" labelledBy={`${base}-head`} className={w.block}>
      <SectionHeader level={3} id={`${base}-head`}
        title={say("step.head", { n: p.n })} />
      <WhoPick value={s.who} idBase={base} label={say("step.who")}
        onChange={(who) => p.onChange({ who })} />
      <CondFields step={s} base={base} amount={amount}
        onAmount={(t) => { setAmount(t); setCond(kindOf(c), t); }}
        onKind={(k) => setCond(k)}
        onDept={(id) => p.onChange({ condition: { kind: "department",
          departmentId: id } })} />
      {p.n > 1 && (
        <label className={w.check}>
          <input type="checkbox" checked={s.together}
            onChange={(e) => p.onChange({ together: e.target.checked })} />
          <span>{say("step.together")}</span>
        </label>)}
      <EscalateFields step={s} base={base} onChange={p.onChange} />
      <NotifyList step={s} base={base} onChange={p.onChange} />
      <div className={w.actions}>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={p.n === 1} onClick={() => p.onMove(-1)}>
          {say("btn.up", { n: p.n })}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={p.last} onClick={() => p.onMove(1)}>
          {say("btn.down", { n: p.n })}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onRemove}>{say("btn.remove", { n: p.n })}</button>
      </div>
    </Card>
  );
}

function CondFields(p: { step: StepDef; base: string; amount: string;
  onAmount(t: string): void; onKind(k: CondKind): void;
  onDept(id: string): void }) {
  const o = useWorkflow();
  const { say } = o;
  const hidden = amountsHidden(o.state);
  const c = p.step.condition;
  const k = kindOf(c);
  return (
    <div className={w.pair}>
      <label className={w.field}>
        <span>{say("step.cond")}</span>
        <select value={k} onChange={(e) =>
          p.onKind(e.target.value as CondKind)}>
          <option value="always">{say("cond.always")}</option>
          <option value="ge">{say("cond.ge")}</option>
          <option value="lt">{say("cond.lt")}</option>
          <option value="dept">{say("cond.dept")}</option>
        </select>
      </label>
      {(k === "ge" || k === "lt") && (
        <label className={w.field}>
          <span>{say("cond.amount")}</span>
          <input inputMode="decimal" dir="ltr" readOnly={hidden}
            value={hidden ? MONEY_MASK : p.amount}
            onChange={(e) => p.onAmount(e.target.value)} />
        </label>)}
      {k === "dept" && (
        <label className={w.field}>
          <span>{say("cond.deptPick")}</span>
          <select value={c?.kind === "department" ? c.departmentId : ""}
            onChange={(e) => p.onDept(e.target.value)}>
            <option value="">{say("who.choose")}</option>
            {o.departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name[o.lang]}</option>))}
          </select>
        </label>)}
    </div>
  );
}

function EscalateFields(p: { step: StepDef; base: string;
  onChange(patch: Partial<StepDef>): void }) {
  const { say } = useWorkflow();
  const e = p.step.escalate;
  return (
    <div className={w.pair}>
      <label className={w.field}>
        <span>{say("step.escDays")}</span>
        <input inputMode="numeric" value={e === null ? "" : String(e.days)}
          onChange={(ev) => {
            const t = ev.target.value.trim();
            p.onChange({ escalate: t === "" ? null : { days: Number(t)
              || 0, to: e?.to ?? { kind: "role", id: "" } } });
          }} />
        <small>{say("step.escHelp")}</small>
      </label>
      {e !== null && (
        <WhoPick value={e.to} idBase={`${p.base}-esc`}
          label={say("step.escTo")}
          onChange={(to) => p.onChange({ escalate: { ...e, to } })} />)}
    </div>
  );
}
