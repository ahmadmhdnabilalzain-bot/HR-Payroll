import { useMemo, useState, type ReactNode } from "react";
import type { Fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { meOf } from "../payrun/flow/view";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { evaluateAll, explainAlert, isCurrent, thresholdIsMoney,
  valueText, watchText, type Evaluation, type Fired } from "./alerts-calc";
import { Cell } from "./parts";
import { COMPARES, METRICS_OF, rulesOf, SEATS, thresholdRange, whyNot,
  type Compare, type Metric, type Rule, type RuleDraft, type RuleFields,
  type Seat } from "./rules";
import type { DataKind } from "./model";
import { useInsights } from "./useInsights";
import { seedNameOf } from "./seed-names";
import type { WordKey } from "./words";
import a from "./alerts.module.css";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

const DATAS: readonly DataKind[] = ["website", "social"];
const BLANK: RuleFields = { name: "", data: "website", metric: "visits",
  compare: "fallsByPct", threshold: 20, window: "week", notify: ["hr"] };

/** The three example rules, clearly labelled as examples. */
const EXAMPLES: readonly { key: WordKey; f: Omit<RuleFields, "name"> }[] = [
  { key: "al.ex.1", f: { data: "website", metric: "visits",
    compare: "fallsByPct", threshold: 20, window: "week",
    notify: ["hr", "gm"] } },
  { key: "al.ex.2", f: { data: "social", metric: "rate",
    compare: "below", threshold: 200, window: "week",
    notify: ["hr", "gm"] } },
  { key: "al.ex.3", f: { data: "social", metric: "reach",
    compare: "below", threshold: 8000, window: "week",
    notify: ["hr", "gm"] } },
];

const same = (r: Rule, f: Omit<RuleFields, "name">): boolean =>
  r.data === f.data && r.metric === f.metric && r.compare === f.compare &&
  r.threshold === f.threshold;

/** `#/insights/alerts`: the rules, what crosses now, and the history. */
export function AlertsPage() {
  const api = useInsights();
  const { say, lang, web, soc } = api;
  const nm = (n: string): string => seedNameOf(n, say);
  const { data: d, state, dispatch } = useDemo();
  const toast = useToast();
  const rules = useMemo(() => rulesOf(state.insRules), [state.insRules]);
  const webRows = web?.rows;
  const socRows = soc?.rows;
  const ev: Evaluation = useMemo(() => evaluateAll(rules, webRows ?? [],
    socRows ?? []), [rules, webRows, socRows]);
  const [form, setForm] = useState<RuleFields>(BLANK);
  const [editing, setEditing] = useState<number | null>(null);
  const [text, setText] = useState(String(BLANK.threshold));
  const [refused, setRefused] = useState<string | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const canEdit = api.can("alerts") && !state.readOnly;
  const me = meOf(d, state);
  const run = (e: RuleDraft): string | null => {
    const why = whyNot(state.insRules, e, state);
    if (why !== null) return say(`al.why.${why}` as WordKey);
    dispatch({ type: "insights-rules", event: { ...e, by: me,
      on: api.today } });
    return null;
  };
  const fail = (m: string | null): boolean => {
    setRefused(m);
    return m !== null;
  };
  const patch = (p: Partial<RuleFields>): void => {
    setForm({ ...form, ...p });
    setRefused(null);
  };
  const setData = (data: DataKind): void => patch({ data,
    metric: METRICS_OF(data)[0] ?? "visits" });
  const reset = (): void => {
    setForm(BLANK);
    setText(String(BLANK.threshold));
    setEditing(null);
  };
  const save = (): void => {
    const t = text.trim();
    if (!/^\d{1,13}$/.test(t)) {
      setRefused(say("al.why.INS_RULE_THRESHOLD"));
      return;
    }
    const f = { ...form, threshold: Number(t) };
    if (fail(run(editing === null ? { kind: "add", ...f }
      : { kind: "edit", rule: editing, ...f }))) return;
    toast.show(say(editing === null ? "al.t.added" : "al.t.saved",
      { name: f.name.trim() }));
    reset();
  };
  const edit = (r: Rule): void => {
    setForm({ name: r.name, data: r.data, metric: r.metric,
      compare: r.compare, threshold: r.threshold, window: "week",
      notify: r.notify });
    setText(String(r.threshold));
    setEditing(r.seq);
    setRefused(null);
  };
  const toggle = (r: Rule): void => {
    if (fail(run({ kind: "toggle", rule: r.seq, enabled: !r.enabled }))) {
      return;
    }
    toast.show(say(r.enabled ? "al.t.off" : "al.t.on", { name: nm(r.name) }));
  };
  const remove = (r: Rule): void => {
    setAsking(null);
    if (fail(run({ kind: "delete", rule: r.seq }))) return;
    toast.show(say("al.t.deleted", { name: nm(r.name) }));
    if (editing === r.seq) reset();
  };
  const examples = (): void => {
    let n = 0;
    for (const x of EXAMPLES) {
      if (rules.some((r) => same(r, x.f))) continue;
      const why = whyNot(state.insRules, { kind: "add", ...x.f,
        name: say(x.key) }, state);
      if (why !== null) { setRefused(say(`al.why.${why}` as WordKey)); break; }
      dispatch({ type: "insights-rules", event: { kind: "add", ...x.f,
        name: say(x.key), by: me, on: api.today } });
      n += 1;
    }
    if (n > 0) toast.show(say("al.t.examples", { n }));
  };
  const allExamples = EXAMPLES.every((x) => rules.some((r) => same(r, x.f)));
  const spendOk = api.can("spend");
  const visible = (r: Rule): boolean => api.can(r.data) &&
    (r.metric !== "spend" || spendOk);
  const sourceText = (k: DataKind): string => {
    const x = k === "website" ? web : soc;
    return x === null ? "" : x.origin === "demo" ? say("r.src.demo")
      : say("r.src.csv", { label: x.label });
  };
  const rowsOf = { web: webRows ?? [], soc: socRows ?? [] };
  const valueNode = (r: Rule, v: number): ReactNode => r.metric === "spend"
    ? <Money value={BigInt(Math.round(v)) as Fils} />
    : valueText(r.metric, v, lang);
  const watch = (r: Rule): ReactNode => (
    <>{watchText(r, lang, true)}{thresholdIsMoney(r) && (<>{" "}
      <Money value={BigInt(r.threshold) as Fils} /></>)}</>);
  const named = (seq: number): Rule | undefined =>
    rules.find((r) => r.seq === seq);
  const crossings = (list: Fired[]) => (
    <div className={s["scroll"]} role="region" tabIndex={0}
      aria-label={say("al.col.rule")}>
      <table className={l["table"]}>
        <thead><tr>
          {(["rule", "week", "value", "before"] as const).map((k) => (
            <th key={k} scope="col">{say(`al.col.${k}` as WordKey)}</th>))}
        </tr></thead>
        <tbody>{list.map((f) => {
          const r = named(f.ruleSeq);
          if (r === undefined) return null;
          const ok = visible(r);
          const why = ok ? explainAlert(r, f, rowsOf, { lang,
            source: sourceText(r.data) }) : undefined;
          return (
            <tr key={`${f.ruleSeq}-${f.weekStart}`}>
              <td>{nm(r.name)}<br /><span className={l["note"]}>
                {ok ? watch(r) : say("al.noSeeing")}</span></td>
              <td>{formatDate(f.weekStart, lang)}</td>
              <td>{ok ? <Cell why={why}>{valueNode(r, f.value)}</Cell>
                : "—"}</td>
              <td>{ok && f.compared !== null ? valueNode(r, f.compared)
                : "—"}</td></tr>);
        })}</tbody>
      </table>
    </div>);
  const now = ev.fired.filter((f) => {
    const r = named(f.ruleSeq);
    return r !== undefined && isCurrent(f, r, ev);
  });
  const history = ev.fired.filter((f) => !now.includes(f)).reverse();
  const skipped = ev.notComputed.filter((x) => {
    const r = named(x.ruleSeq);
    return r !== undefined && visible(r) &&
      ev.lastWeek[r.data] === x.weekStart;
  }).map((x) => nm(named(x.ruleSeq)?.name ?? ""));
  const range = thresholdRange(form.metric, form.compare);
  const unit = form.compare === "fallsByPct" || form.compare ===
    "risesByPct" ? "pct" : form.metric === "rate" ? "bp"
    : form.metric === "spend" ? "fils" : "count";
  const metrics = METRICS_OF(form.data).filter((m) => m !== "spend" ||
    spendOk);
  const toggleSeat = (x: Seat): void => patch({ notify:
    SEATS.filter((y) => y === x ? !form.notify.includes(x)
      : form.notify.includes(y)) });
  return (
    <div className={l["page"]}>
      <PageHead title={say("al.t")} lede={say("al.lede")} />
      <p className={l["note"]}>{say("al.inbox")}</p>
      {!canEdit && <p className={l["note"]}>{say("al.readOnly")}</p>}
      <Card as="section" ariaLabel={say("al.rules")}>
        <SectionHeader level={2} title={say("al.rules")} />
        {rules.length === 0 ? <Empty compact art="documents"
          title={say("al.none")} /> : (
          <div className={s["scroll"]} role="region" tabIndex={0}
            aria-label={say("al.rules")}>
            <table className={l["table"]}>
              <thead><tr>
                {(["name", "watches", "told", "state"] as const).map((k) => (
                  <th key={k} scope="col">
                    {say(`al.col.${k}` as WordKey)}</th>))}
                {canEdit && <th scope="col">{say("al.col.actions")}</th>}
              </tr></thead>
              <tbody>{rules.map((r) => {
                const ok = visible(r);
                return (
                  <tr key={r.seq}>
                    <td>{nm(r.name)}</td>
                    <td>{ok ? watch(r) : say("al.noSeeing")}</td>
                    <td>{r.notify.map((x) =>
                      say(`al.seat.${x}` as WordKey)).join(", ")}</td>
                    <td><StatusChip tone={r.enabled ? "positive"
                      : "neutral"}>{say(r.enabled ? "al.on" : "al.off")}
                    </StatusChip></td>
                    {canEdit && (
                      <td>{asking === r.seq ? (
                        <span className={a["sure"]} role="group"
                          aria-label={say("al.sure", { name: nm(r.name) })}>
                          {say("al.sure", { name: nm(r.name) })}
                          <button type="button" disabled={!ok}
                            className={`${b.btn} ${b.danger}`}
                            onClick={() => remove(r)}>
                            {say("al.yesDelete")}</button>
                          <button type="button"
                            className={`${b.btn} ${b.secondary}`}
                            onClick={() => setAsking(null)}>
                            {say("al.keep")}</button>
                        </span>) : (
                        <span className={a["rowActs"]}>
                          <button type="button" disabled={!ok}
                            className={`${b.btn} ${b.secondary}`}
                            aria-label={`${say(r.enabled ? "al.turnOff"
                              : "al.turnOn")}: ${nm(r.name)}`}
                            onClick={() => toggle(r)}>
                            {say(r.enabled ? "al.turnOff" : "al.turnOn")}
                          </button>
                          <button type="button" disabled={!ok}
                            className={`${b.btn} ${b.secondary}`}
                            aria-label={`${say("al.edit")}: ${nm(r.name)}`}
                            onClick={() => edit(r)}>{say("al.edit")}
                          </button>
                          <button type="button" disabled={!ok}
                            className={`${b.btn} ${b.quiet}`}
                            aria-label={`${say("al.delete")}: ${nm(r.name)}`}
                            onClick={() => setAsking(r.seq)}>
                            {say("al.delete")}</button>
                        </span>)}</td>)}
                  </tr>);
              })}</tbody>
            </table>
          </div>)}
        {canEdit && (
          <div className={l["acts"]}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={allExamples} onClick={examples}>
              {say("al.ex")}</button>
            <span className={l["note"]}>{say("al.exHelp")}</span>
          </div>)}
      </Card>
      {canEdit && (
        <Card as="section" ariaLabel={say(editing === null
          ? "al.form.add" : "al.form.edit")}>
        <SectionHeader level={2} title={say(editing === null ? "al.form.add"
            : "al.form.edit")} />
          <div className={a["form"]}>
            <div className={l["field"]}>
              <label htmlFor="al-name">{say("al.f.name")}</label>
              <input id="al-name" className={l["input"]} maxLength={80}
                value={form.name}
                onChange={(e) => patch({ name: e.target.value })} />
            </div>
            <div className={l["field"]}>
              <label htmlFor="al-data">{say("al.f.data")}</label>
              <select id="al-data" className={l["select"]}
                value={form.data}
                onChange={(e) => setData(e.target.value as DataKind)}>
                {DATAS.filter((k) => api.can(k)).map((k) => (
                  <option key={k} value={k}>
                    {say(`al.data.${k}` as WordKey)}</option>))}
              </select>
            </div>
            <div className={l["field"]}>
              <label htmlFor="al-metric">{say("al.f.metric")}</label>
              <select id="al-metric" className={l["select"]}
                value={form.metric}
                onChange={(e) => patch({ metric: e.target.value as Metric })}>
                {metrics.map((m) => (
                  <option key={m} value={m}>
                    {say(`al.m.${m}` as WordKey)}</option>))}
              </select>
            </div>
            <div className={l["field"]}>
              <label htmlFor="al-compare">{say("al.f.compare")}</label>
              <select id="al-compare" className={l["select"]}
                value={form.compare}
                onChange={(e) => patch({
                  compare: e.target.value as Compare })}>
                {COMPARES.map((c) => (
                  <option key={c} value={c}>
                    {say(`al.c.${c}` as WordKey)}</option>))}
              </select>
            </div>
            <div className={l["field"]}>
              <label htmlFor="al-threshold">{say("al.f.threshold")}</label>
              <input id="al-threshold" className={l["input"]}
                inputMode="numeric" value={text}
                aria-describedby="al-threshold-help"
                onChange={(e) => { setText(e.target.value);
                  setRefused(null); }} />
              <span id="al-threshold-help" className={l["note"]}>
                {say(`al.u.${unit}` as WordKey)}{" "}
                {say("al.range", { lo: range[0], hi: range[1] })}</span>
            </div>
            <fieldset className={`${a["seats"]} ${a["wide"]}`}>
              <legend className={l["label"]}>{say("al.f.notify")}</legend>
              {SEATS.map((x) => (
                <label key={x} className={a["seat"]}>
                  <input type="checkbox" checked={form.notify.includes(x)}
                    onChange={() => toggleSeat(x)} />
                  <span>{say(`al.seat.${x}` as WordKey)}</span></label>))}
            </fieldset>
            <p className={`${l["note"]} ${a["wide"]}`}>{say("al.window")}</p>
          </div>
          <div className={l["acts"]}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={save}>{say(editing === null ? "al.add" : "al.save")}
            </button>
            {editing !== null && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={reset}>{say("al.cancel")}</button>)}
          </div>
          {refused !== null && (
            <p className={l["alert"]} role="alert">{refused}</p>)}
        </Card>)}
      {canEdit === false && refused !== null && (
        <p className={l["alert"]} role="alert">{refused}</p>)}
      <Card as="section" informational ariaLabel={say("al.now.h")}>
        <SectionHeader level={2} title={say("al.now.h")} />
        {now.length === 0 ? (
          <Empty compact art="done" title={say("al.now.none")}
            why={say("al.now.why")} action={
              <a className={`${b.btn} ${b.secondary}`}
                href={hrefOf("insights", "website")}>
                {say("al.now.go")}</a>} />)
          : crossings(now)}
        {skipped.length > 0 && <p className={l["note"]}>
          {say("al.notComputed", { names: skipped.join(", ") })}</p>}
      </Card>
      <Card as="section" informational ariaLabel={say("al.hist.h")}>
        <SectionHeader level={2} title={say("al.hist.h")} />
        {history.length === 0 ? <Empty compact art="calendar"
          title={say("al.hist.none")} />
          : crossings(history)}
      </Card>
      <PageFoot />
    </div>
  );
}
