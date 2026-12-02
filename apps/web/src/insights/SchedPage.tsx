import { useState } from "react";
import { useDemo } from "../demo/state";
import { formatDate, formatNumber } from "../i18n/format";
import { meOf } from "../payrun/flow/view";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { activeOf, DEMO_OWNER, type DataKind, type InsDraft }
  from "./model";
import { Cell } from "./parts";
import { CADENCES, DEMO_END, cadenceOf, dueOn, lastRunOf, nextDueOn, plannedRun,
  whyNot, type Cadence, type SchedDraft, type SchedEvent, type SchedWhy }
  from "./sched";
import { explainRows, explainThrough } from "./sched-explain";
import { sourceFor } from "./sources";
import { useInsights } from "./useInsights";
import type { WordKey } from "./words";
import c from "./sched.module.css";
import l from "../ledger/ledger.module.css";

const KINDS: readonly DataKind[] = ["website", "social"];

/** `#/insights/schedules`: a cadence per kind of data from the Demo
 * source, when a run is due, Run now, and the history. Nothing runs by
 * itself: the page only says what is due. */
export function SchedPage() {
  const api = useInsights();
  const { say, lang, today, canAct } = api;
  const { data: d, state: s, dispatch } = useDemo();
  const toast = useToast();
  const me = meOf(d, s);
  const [note, setNote] = useState<string | null>(null);
  const log = s.insSched;
  const kindWord = (k: DataKind): string => say(`i.kind.${k}` as WordKey);
  const whyWord = (w: SchedWhy): string =>
    say(`sc.why.${w}` as WordKey);
  const rowsOf = (k: DataKind): number =>
    (k === "website" ? api.web : api.soc)?.rows.length ?? 0;
  const info = (k: DataKind) => {
    const cadence = cadenceOf(log, k);
    const last = lastRunOf(log, k);
    const plan = plannedRun(api.log, k);
    const a = activeOf(api.log, k);
    const nextDue = nextDueOn(cadence, last?.on ?? null, today);
    const due = dueOn(cadence, last?.on ?? null, today) &&
      plan.why === null;
    return { cadence, last, plan, a, nextDue, due };
  };
  const setCadence = (k: DataKind, cadence: Cadence): void => {
    const e: SchedDraft = { kind: "set-cadence", data: k, cadence };
    if (!canAct || whyNot(log, e) !== null) return;
    dispatch({ type: "insights-sched", event: { ...e, by: me,
      on: today } });
    setNote(say("sc.cadenceSet", { kind: kindWord(k),
      cadence: say(`sc.cadence.${cadence}` as WordKey) }));
  };
  /** One run: the run event, then the import of the demo rows. Returns
   * the rows loaded, or the reason it was not done. */
  const runOne = (k: DataKind): { n: number } | { why: string } => {
    const plan = plannedRun(api.log, k);
    if (plan.why !== null) return { why: whyWord(plan.why) };
    const n = sourceFor(k).deliver(plan.through).length;
    const base = { kind: "import" as const, origin: "demo" as const,
      through: plan.through, owner: DEMO_OWNER,
      accountType: "company" as const, label: "demo", rows: [] };
    const imp = { ...base, data: k } as InsDraft;
    if (api.check(imp) !== null) {
      return { why: say(`why.${api.check(imp)}` as WordKey) };
    }
    const run: SchedDraft = { kind: "run", data: k, from: plan.from,
      through: plan.through, rows: n };
    if (whyNot(log, run) !== null) return { why: whyWord("SC_BAD_THROUGH") };
    const refused = api.add(imp);
    if (refused !== null) return { why: say(`why.${refused}` as WordKey) };
    dispatch({ type: "insights-sched", event: { ...run, by: me,
      on: today } });
    return { n };
  };
  const runNow = (k: DataKind): void => {
    if (!canAct) return;
    const r = runOne(k);
    const msg = "n" in r ? say("sc.ran", { kind: kindWord(k),
      date: formatDate(plannedRun(api.log, k).through, lang), n: r.n })
      : r.why;
    setNote(msg);
    toast.show(msg);
  };
  const dueKinds = KINDS.filter((k) => info(k).due);
  const runAll = (): void => {
    if (!canAct) return;
    let done = 0;
    for (const k of dueKinds) if ("n" in runOne(k)) done += 1;
    const msg = say("sc.ranAll", { n: done });
    setNote(msg);
    toast.show(msg);
  };
  const detail = (e: SchedEvent): string => e.kind === "set-cadence"
    ? say("sc.ev.detail.cadence", { kind: kindWord(e.data),
      cadence: say(`sc.cadence.${e.cadence}` as WordKey) })
    : say("sc.ev.detail.run", { kind: kindWord(e.data),
      through: formatDate(e.through, lang),
      n: formatNumber(e.rows, lang) });
  return (
    <div className={l["page"]}>
      <PageHead title={say("sc.title")} lede={say("sc.lede")} />
      <p className={l["note"]}>{say("r.rule")}</p>
      <p className={l["note"]}>{say("sc.noJob")}</p>
      <p className={l["note"]}>{say("sc.noNet")}</p>
      {!canAct && <p className={l["note"]}>{say("r.readOnly")}</p>}
      <Card as="section" ariaLabel={say("sc.table")}>
        <div className={c["scroll"]} role="region" tabIndex={0}
          aria-label={say("sc.table")}>
          <table className={l["table"]}>
            <thead><tr>
              {(["kind", "source", "cadence", "last", "through", "next",
                "status", "rows"] as const).map((k) => (
                <th key={k} scope="col">
                  {say(`sc.col.${k}` as WordKey)}</th>))}
              {canAct && <th scope="col">{say("sc.col.act")}</th>}
            </tr></thead>
            <tbody>{KINDS.map((k) => {
              const i = info(k);
              const rows = k === "website" ? api.web : api.soc;
              const through = i.a === null ? null
                : i.a.origin === "demo" ? plannedThrough(i.a.through)
                  : null;
              return (
                <tr key={k}>
                  <th scope="row">{kindWord(k)}</th>
                  <td>{say(sourceFor(k).label)}</td>
                  <td>{canAct ? (
                    <select className={c["select"]} value={i.cadence}
                      aria-label={say("sc.cadenceFor",
                        { kind: kindWord(k) })}
                      onChange={(e) => setCadence(k,
                        e.target.value as Cadence)}>
                      {CADENCES.map((x) => (
                        <option key={x} value={x}>
                          {say(`sc.cadence.${x}` as WordKey)}</option>))}
                    </select>) : say(`sc.cadence.${i.cadence}` as WordKey)}
                  </td>
                  <td>{i.last === null ? say("sc.never")
                    : formatDate(i.last.on, lang)}</td>
                  <td>{i.a === null ? say("sc.nothing")
                    : i.a.origin === "csv" ? say("sc.csv")
                      : (
                        <Cell why={explainThrough(k, log, through, lang)}>
                          {formatDate(through ?? "", lang)}</Cell>)}</td>
                  <td>{i.nextDue === null ? "-" : say(i.nextDue <= today
                    ? "sc.st.due" : "sc.st.ok")}</td>
                  <td><StatusChip tone={i.cadence === "off" ? "neutral"
                    : i.due ? "attention" : "positive"}>{say(i.cadence
                    === "off" ? "sc.st.off" : i.due ? "sc.st.due"
                      : "sc.st.ok")}</StatusChip></td>
                  <td>{rows === null || rows.rows.length === 0
                    ? say("sc.rowsN", { n: 0 }) : (
                      <Cell why={explainRows(k, rows.rows, through,
                        lang)}>
                        {say("sc.rowsN", { n: formatNumber(
                          rowsOf(k), lang) })}</Cell>)}</td>
                  {canAct && (
                    <td><div className={c["cell"]}>
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        disabled={i.plan.why !== null}
                        aria-label={say("sc.runKind",
                          { kind: kindWord(k) })}
                        onClick={() => runNow(k)}>{say("sc.run")}</button>
                      {i.plan.why !== null && (
                        <span className={c["small"]}>
                          {whyWord(i.plan.why)}</span>)}
                    </div></td>)}
                </tr>);
            })}</tbody>
          </table>
        </div>
        {canAct && (
          <div className={l["acts"]}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={dueKinds.length === 0} onClick={runAll}>
              {say("sc.runAll")}</button>
            {dueKinds.length === 0 && (
              <span className={l["note"]}>{say("sc.nonDue")}</span>)}
          </div>)}
        {note !== null && (
          <p className={l["note"]} role="status">{note}</p>)}
      </Card>
      <Card as="section" informational ariaLabel={say("sc.histH")}>
        <SectionHeader level={2} title={say("sc.histH")} />
        {log.length === 0 ? <Empty compact art="calendar"
          title={say("sc.histNone")} /> : (
          <div className={c["scroll"]} role="region" tabIndex={0}
            aria-label={say("sc.histH")}>
            <table className={l["table"]}>
              <thead><tr>
                {(["when", "by", "what", "detail"] as const).map((k) => (
                  <th key={k} scope="col">
                    {say(`sc.hist.${k}` as WordKey)}</th>))}
              </tr></thead>
              <tbody>{[...log].reverse().map((e) => (
                <tr key={e.seq}><td>{formatDate(e.on, lang)}</td>
                  <td><span className={c["person"]}>
                    <Avatar id={e.by} name={api.who(e.by)} size={24} />
                    {api.who(e.by)}</span></td>
                  <td>{say(`sc.ev.${e.kind}` as WordKey)}</td>
                  <td>{detail(e)}</td></tr>))}</tbody>
            </table>
          </div>)}
      </Card>
      <PageFoot />
    </div>
  );
}

/** The day a demo import is loaded through (the whole period when it
 * has no limit). */
function plannedThrough(through: string | undefined): string {
  return through ?? DEMO_END;
}
