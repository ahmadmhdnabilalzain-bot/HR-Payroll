import { adjustEnvelope, fils, type PoolGroup, type PoolRule }
  from "@payroll/engine";
import { useState, type ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { buttonClass } from "../../ui/Button";
import { Money } from "../../ui/Money";
import { amountsHidden, MONEY_MASK } from "../../ui/mask";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { Empty } from "../../ui/templates";
import tpl from "../../ui/templates/templates.module.css";
import { addDaysIso, useDeskLite } from "../ctx";
import { WhyButton, WhyDrawer } from "../focus/Why";
import type { Line } from "../focus/model";
import { useDo } from "../ui";
import { BONUS_POOL } from "../data";
import s from "../desk.module.css";
import { basicOfCompany } from "./basic";
import { IDEA } from "./id";
import { signerOf } from "./model";
import { POOL_GROUPS, POOL_PERIODS, POOL_RULES, filsInput, handoffOf,
  poolAmount, poolDraftsOf, poolMayAdjust, poolMaySign, typedFils,
  type PoolDraft, type PoolEnvelope, type PoolLine } from "./pool";
import { STATE_TONE } from "./tone";
import { useWords, type Say } from "./words";
import m from "./Bonus.module.css";

const STATE_KEY = { draft: "p.stDraft", sent: "p.stSent",
  signed: "p.stSigned", declined: "p.stDeclined" } as const;
const RULE_KEY: Record<PoolRule, string> = { equal: "p.ruleEqual",
  rating: "p.ruleRating", salary: "p.ruleSalary" };
const BY_KEY: Record<PoolGroup, string> = { department: "p.byDept",
  grade: "p.byGrade" };
const RULE_WORD_KEY: Record<PoolRule, string> = { equal: "x.ruleEqual",
  rating: "x.ruleRating", salary: "x.ruleSalary" };

/**
 * The pool drafts section of the bonus screen, shown only when the
 * company setting is on. Office viewers only (the Bonus screen's own
 * rule). Amounts follow Hide amounts; a manager adjusts an envelope
 * only before the draft is sent, and only so its total stays the same.
 */
export function PoolSection() {
  const say = useWords();
  const c = useDeskLite();
  const { state } = useDemo();
  const drafts = poolDraftsOf(c, state, basicOfCompany);
  return (
    <Card as="section" container ariaLabel={say("p.head")}>
      <SectionHeader level={2} title={say("p.head")} />
      <p className={m.meta}>{say("p.lede")}</p>
      {!c.viewer.readOnly && <PoolForm />}
      {drafts.length === 0 ? (
        <Empty compact title={`${say("p.empty")}.`}
          why={say("p.emptyWhy")} />
      ) : (
        <ul className={m.stack}>
          {drafts.map((d) => <PoolCard key={d.ref} d={d} />)}
        </ul>)}
    </Card>
  );
}

function PoolForm() {
  const say = useWords();
  const c = useDeskLite();
  const { state } = useDemo();
  const act = useDo();
  const [name, setName] = useState("");
  const [period, setPeriod] = useState<string>(POOL_PERIODS[0]!);
  const [by, setBy] = useState<PoolGroup>("department");
  const [rule, setRule] = useState<PoolRule>("equal");
  const [pool, setPool] = useState(filsInput(BigInt(BONUS_POOL.amount)));
  const [tried, setTried] = useState(false);
  const hidden = amountsHidden(state);
  const amt = poolAmount(pool);
  const bad = name.trim() === "" ? "p.errName"
    : amt === null ? "p.errPool" : null;
  return (
    <form className={m.form} onSubmit={(e) => {
      e.preventDefault();
      setTried(true);
      if (bad !== null || hidden || amt === null) return;
      act.log({ idea: IDEA, kind: "bonus-pool",
        ref: `p${String(state.desk.next)}`, note: name.trim().slice(0, 40),
        data: { period, by, rule, pool: Number(amt) } },
      say("p.toastSaved"));
      setName("");
    }}>
      <div className={m.fields}>
        <label className={s.field}>{say("p.name")}
          <input className={s.input} value={name} maxLength={40}
            onChange={(e) => setName(e.target.value)} /></label>
        <label className={s.field}>{say("p.period")}
          <select className={s.input} value={period}
            onChange={(e) => setPeriod(e.target.value)}>
            {POOL_PERIODS.map((x) => (
              <option key={x} value={x}>{say(`period.${x}`)}</option>))}
          </select></label>
        <label className={s.field}>{say("p.by")}
          <select className={s.input} value={by}
            onChange={(e) => setBy(e.target.value as PoolGroup)}>
            {POOL_GROUPS.map((g) => (
              <option key={g} value={g}>{say(BY_KEY[g])}</option>))}
          </select></label>
        <label className={s.field}>{say("p.rule")}
          <select className={s.input} value={rule}
            onChange={(e) => setRule(e.target.value as PoolRule)}>
            {POOL_RULES.map((r) => (
              <option key={r} value={r}>{say(RULE_KEY[r])}</option>))}
          </select></label>
        <label className={s.field}>{say("p.pool")}
          <input className={s.input} min={1} dir="ltr" inputMode="decimal"
            value={hidden ? MONEY_MASK : pool} readOnly={hidden}
            onChange={(e) => setPool(e.target.value)} /></label>
      </div>
      {tried && bad !== null && <p className={m.meta}>{say(bad)}</p>}
      <div className={m.actions}>
        <button type="submit" className={buttonClass("primary")}
          disabled={c.viewer.readOnly || hidden}>
          {say("p.save")}</button>
      </div>
    </form>
  );
}

const shownOn = (iso: string): string => formatDate(iso, "en");

function PoolCard(p: { d: PoolDraft }) {
  const { d } = p;
  const say = useWords();
  const c = useDeskLite();
  const { state } = useDemo();
  const act = useDo();
  const [open, setOpen] = useState<{ fig: string;
    lines: readonly Line[] } | null>(null);
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const hidden = amountsHidden(state);
  const signer = signerOf(c, d.makerId);
  const mine = c.viewer.me === d.makerId;
  const labelOf = (g: string): string => d.by === "grade"
    ? say("p.group.grade", { n: g })
    : c.staff.find((x) => x.departmentId === g)?.department.en ?? g;
  const name = d.name === "" ? say("p.untitled") : d.name;
  const task = { title: say("task.title", { name }), assigneeId: signer,
    dueDate: addDaysIso(c.asOf, 7),
    note: say("task.note", { name: c.name(d.makerId), rule: say(RULE_KEY[
      d.rule]), by: say(BY_KEY[d.by]) }) };
  const decided = d.decidedOn !== null && d.deciderId !== null;
  const handed = handoffOf(d) !== null;
  return (
    <Card as="li" variant="flat" container>
      <div className={m.head}>
        <SectionHeader level={3} title={name} />
        <StatusChip tone={STATE_TONE[d.state]}>
          {say(STATE_KEY[d.state])}</StatusChip>
      </div>
      <p className={m.meta}>{[say("p.meta", { period: say(`period.${
        d.period}`), rule: say(RULE_KEY[d.rule]), by: say(BY_KEY[d.by]),
      day: shownOn(d.madeOn), name: c.name(d.makerId) }),
      decided ? say("p.metaDecided", { state: say(STATE_KEY[d.state]),
        day: shownOn(d.decidedOn!), name: c.name(d.deciderId!) }) : ""]
      .filter((z) => z !== "").join(" ")}</p>
      <p>{say("p.pool")}: <Money value={d.pool} size="md" />{" "}
        <WhyButton say={say} fig={say("p.pool")} onOpen={() => setOpen({
          fig: say("p.pool"), lines: poolWhy(d) })} /></p>
      <div className={tpl.tableScroll}>
        <table className={tpl.table} aria-label={say("p.envelopes")}>
          <thead><tr><th>{say("p.colEnvelope")}</th>
            <th>{say("p.colPeople")}</th>
            <th>{say("p.colAmount")}</th><th /></tr></thead>
          <tbody>
            {d.envelopes.map((e) => (
              <tr key={e.group}>
                <td>{labelOf(e.group)}
                  {e.adjusted && <span className={m.meta}>{" "}
                    {say("p.adjustedBy")}</span>}</td>
                <td data-end="true">{e.people}</td>
                <td data-end="true"><Money value={e.amount} size="sm" /></td>
                <td>
                  <WhyButton say={say} fig={labelOf(e.group)} onOpen={() =>
                    setOpen({ fig: labelOf(e.group),
                      lines: envelopeWhy(d, e, labelOf(e.group)) })} />
                  {poolMayAdjust(c, d) && !hidden && (
                    <button type="button" className={buttonClass("quiet")}
                      onClick={() => setAdjusting(adjusting === e.group
                        ? null : e.group)}>{say("p.adjust")}</button>)}
                </td>
              </tr>))}
          </tbody>
        </table>
      </div>
      {adjusting !== null && !hidden && (
        <AdjustForm d={d} group={adjusting} label={labelOf(adjusting)}
          onDone={() => setAdjusting(null)} />)}
      <div className={tpl.tableScroll}>
        <table className={tpl.table} aria-label={say("p.colPerson")}>
          <thead><tr><th>{say("p.colPerson")}</th>
            <th>{say("p.colEnvelope")}</th>
            <th>{say("p.colMeasure")}</th>
            <th>{say("p.colShare")}</th><th /></tr></thead>
          <tbody>
            {d.lines.map((x) => (
              <tr key={x.employeeId}>
                <td>{x.name}</td>
                <td>{labelOf(x.group)}</td>
                <td>{measureOf(d, x, say)}</td>
                <td data-end="true"><Money value={x.amount} size="sm" /></td>
                <td><WhyButton say={say} fig={x.name} onOpen={() => setOpen({
                  fig: x.name,
                  lines: personWhy(d, x, labelOf(x.group)) })} /></td>
              </tr>))}
          </tbody>
        </table>
      </div>
      {handed && <p className={m.meta}>{say("p.handed")}</p>}
      <div className={m.actions}>
        {d.state === "draft" && mine && (
          <>
            <button type="button" className={buttonClass("primary")}
              onClick={() => act.book(task, { idea: IDEA,
                kind: "bonus-pool-send", ref: d.ref },
              say("p.toastSent"))}>{say("p.send")}</button>
            <button type="button" className={buttonClass("quiet")}
              onClick={() => act.log({ idea: IDEA,
                kind: "bonus-pool-discard", ref: d.ref },
              say("p.toastDiscard"))}>{say("p.discard")}</button>
          </>)}
        {d.state === "sent" && poolMaySign(c, d) && (
          <>
            <button type="button" className={buttonClass("primary")}
              onClick={() => act.log({ idea: IDEA, kind: "bonus-pool-signoff",
                ref: d.ref }, say("p.toastSign"))}>{say("p.sign")}</button>
            <button type="button" className={buttonClass("secondary")}
              onClick={() => act.log({ idea: IDEA,
                kind: "bonus-pool-decline", ref: d.ref },
              say("p.toastDecline"))}>{say("p.decline")}</button>
          </>)}
        {d.state === "sent" && !poolMaySign(c, d) && (
          <span className={m.meta}>{say("p.waiting", { name: c.name(
            signer) })}</span>)}
      </div>
      <WhyDrawer say={say} open={open} onClose={() => setOpen(null)} />
    </Card>
  );
}

function measureOf(d: PoolDraft, x: PoolLine, say: Say): ReactNode {
  if (d.rule === "equal") return say("p.measureEqual");
  if (d.rule === "rating") return x.rating === null ? say("p.noRating")
    : say("p.measureRating", { n: x.rating });
  return x.basic === null ? say("p.noRating")
    : <Money value={fils(x.basic)} size="sm" />;
}

/** One envelope's amounts, typed in AED, checked by the engine before
 * they are logged: a change that breaks the envelope total is refused. */
function AdjustForm(p: { d: PoolDraft; group: string; label: string;
  onDone(): void }) {
  const { d } = p;
  const say = useWords();
  const c = useDeskLite();
  const act = useDo();
  const hidden = amountsHidden(useDemo().state);
  const env = d.envelopes.find((e) => e.group === p.group)!;
  const rows = d.lines.filter((x) => x.group === p.group);
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((x) => [x.employeeId,
      filsInput(BigInt(x.amount))])));
  const [err, setErr] = useState<string | null>(null);
  const save = (): void => {
    if (hidden) return;
    const changes: Record<string, bigint> = {};
    for (const x of rows) {
      const n = typedFils(vals[x.employeeId] ?? "");
      if (n === null) return setErr("p.errTotal");
      changes[x.employeeId] = n;
    }
    const current = Object.fromEntries(rows.map((x) => [x.employeeId,
      BigInt(x.amount)]));
    const r = adjustEnvelope({ envelope: BigInt(env.amount),
      members: rows.map((x) => x.employeeId), current, changes });
    if (!r.ok) return setErr(r.reason === "negative" ? "p.errNegative"
      : r.reason === "not-in-envelope" ? "p.errOutside" : "p.errTotal");
    act.log({ idea: IDEA, kind: "bonus-pool-adjust", ref: d.ref,
      note: p.group, data: { amounts: JSON.stringify(Object.fromEntries(
        Object.entries(r.amounts).map(([k, v]) => [k, Number(v)]))) } },
    say("p.toastAdjust"));
    p.onDone();
  };
  return (
    <form className={m.form} onSubmit={(e) => { e.preventDefault(); save(); }}
      aria-label={say("p.adjust")}>
      <p className={m.meta}>{p.label}. {say("p.adjustHint")}</p>
      <div className={m.fields}>
        {rows.map((x) => (
          <label key={x.employeeId} className={s.field}>{x.name}
            <input className={s.input} inputMode="decimal" dir="ltr"
              value={hidden ? MONEY_MASK : vals[x.employeeId] ?? ""}
              readOnly={hidden}
              onChange={(e) => setVals({ ...vals,
                [x.employeeId]: e.target.value })} /></label>))}
      </div>
      {err !== null && <p className={m.meta}>{say(err)}</p>}
      <div className={m.actions}>
        <button type="submit" className={buttonClass("primary")}
          disabled={c.viewer.readOnly || hidden}>{say("p.adjustSave")}</button>
        <button type="button" className={buttonClass("quiet")}
          onClick={p.onDone}>{say("p.adjustCancel")}</button>
      </div>
    </form>
  );
}


/** A line's words for the number and the money in it. A salary weight is
 * money, so it is drawn as a masked figure like any other amount. */
function numLine(rule: PoolRule, k: string, v: bigint)
  : Pick<Line, "vars" | "fils"> {
  return rule === "salary" ? { fils: { [k]: fils(v) } }
    : { vars: { [k]: String(v) } };
}

/** The arithmetic behind a figure, line by line. Money goes in `fils`. */
function poolWhy(d: PoolDraft): Line[] {
  return [{ key: "x.pool", fils: { pool: d.pool } },
    { key: RULE_WORD_KEY[d.rule] }, { key: "x.odd" }, { key: "x.sum" }];
}

function envelopeWhy(d: PoolDraft, e: PoolEnvelope, label: string): Line[] {
  const w = numLine(d.rule, "w", e.weight);
  const t = numLine(d.rule, "total", e.totalWeight);
  return [{ key: RULE_WORD_KEY[d.rule] },
    { key: "x.env", vars: { group: label, ...(w.vars ?? {}),
      ...(t.vars ?? {}) }, fils: { amount: e.amount, ...(w.fils ?? {}),
      ...(t.fils ?? {}) } },
    { key: "x.odd" },
    ...(e.adjusted ? [{ key: "x.adjusted" }] : [])];
}

function personWhy(d: PoolDraft, x: PoolLine, label: string): Line[] {
  const head: Line = { key: RULE_WORD_KEY[d.rule] };
  if (x.weight === 0n) return [head, { key: "x.none" }];
  const total = d.envelopes.find((e) => e.group === x.group)?.weight ?? 0n;
  const w = numLine(d.rule, "w", x.weight);
  const t = numLine(d.rule, "total", total);
  return [head, { key: "x.person", vars: { name: x.name, group: label,
    ...(w.vars ?? {}), ...(t.vars ?? {}) },
  fils: { amount: x.amount, ...(w.fils ?? {}), ...(t.fils ?? {}) } }];
}
