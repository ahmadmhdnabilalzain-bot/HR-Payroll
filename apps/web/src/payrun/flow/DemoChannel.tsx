import { useState } from "react";
import { DEFAULT_LAYOUT, fils, LAYOUTS } from "@payroll/engine";
import { StatusTable } from "../../bankchan/StatusTable";
import { salarySent } from "../../bankchan/match";
import { Card } from "../../ui/kit";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import {
  demoRefOf,
  demoResultLines,
  demoSendFor,
  matchedResultLines,
  parseRejectLines,
  salaryChannel,
} from "./demo";
import type { FileLine, ResultLine } from "./model";
import { useRunFlow } from "./useRunFlow";
import f from "./flow.module.css";
import s from "../PayRun.module.css";

/**
 * The Demo channel on the Pay step (LEDGER 24cb): a labelled stand-in
 * for the channel a real institution will provide later. It sends
 * nothing anywhere. Funds confirmation and the status of each payment
 * come from the engine's demo rules and are marked as the demo's.
 */

/** The label every demo screen carries. */
export function DemoBadge() {
  const { say } = useRunFlow();
  return <p className={s.blockSub} role="note"><strong>{say(
    "demo.badge")}</strong> {say("demo.sub")}</p>;
}

/** Funds confirmation: the demo's answer, or an honest "not known". */
export function FundsLine() {
  const { v, say } = useRunFlow();
  const sub = v.flow.submit;
  if (v.flow.file === null) return null;
  const key = sub === null ? "funds.none" : sub.demo === undefined
    ? "funds.unknown" : sub.demo.funds === "confirmed"
      ? "funds.confirmed" : "funds.insufficient";
  return <p role="status"><strong>{say("funds.title")}:</strong>{" "}
    {say(key)}</p>;
}

/** The rule the demo is told, then the send. */
export function DemoSendForm(p: { known: FileLine[] }) {
  const api = useRunFlow();
  const { v, say, act } = api;
  const toast = useToast();
  const [lines, setLines] = useState("");
  const [short, setShort] = useState(false);
  const [layout, setLayout] = useState(DEFAULT_LAYOUT);
  const name = v.flow.file?.name ?? "";
  return (
    <div className={s.lifeForm}>
      <DemoBadge />
      <label className={s.field}>{say("demo.layoutLabel")}
        <select value={layout} onChange={(e) => setLayout(e.target.value)}>
          {LAYOUTS.map((l) => <option key={l.id} value={l.id}>{l.name}
          </option>)}</select></label>
      <label className={s.field}>{say("demo.rejectLabel")}
        <input value={lines} dir="ltr" inputMode="numeric" maxLength={80}
          onChange={(e) => setLines(e.target.value)} /></label>
      <label className={s.field}>
        <input type="checkbox" checked={short}
          onChange={(e) => setShort(e.target.checked)} />
        {" "}{say("demo.shortLabel")}</label>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => {
          act({ type: "rf-submit", by: v.me, on: api.stamp(), via: "demo",
            ref: demoRefOf(name), demo: demoSendFor(p.known, {
              rejectLines: parseRejectLines(lines,
                Math.max(0, ...p.known.map((k) => k.line))),
              fundsShort: short, layout }) });
          toast.show(say("toast.demoSent"));
        }}>{say("demo.send")}</button>
    </div>
  );
}

const WORD = { paid: "line.paid", rejected: "line.returned" } as const;

/** Per-payment status: each line, its amount, its state, the reason. */
export function DemoLines(p: { lines: readonly ResultLine[] | null;
  known: FileLine[] }) {
  const { say } = useRunFlow();
  const rows = p.lines ?? p.known.map((k): ResultLine => ({ line: k.line,
    name: k.name, fils: k.fils, status: "paid", why: "" }));
  return (
    <Card variant="flat" pad="sm" className={f.tableWrap}>
    <table className={s.demoLines}>
      <caption>{say("status.title")}</caption>
      <thead><tr><th>{say("status.line")}</th><th>{say("status.name")}</th>
        <th>{say("status.amount")}</th><th>{say("status.state")}</th>
        <th>{say("status.reason")}</th></tr></thead>
      <tbody>{rows.map((l) => (
        <tr key={l.line}><td>{l.line}</td><td>{l.name}</td>
          <td><Money value={fils(BigInt(l.fils))} size="sm" /></td>
          <td>{p.lines === null ? say("line.waiting")
            : say(WORD[l.status])}</td><td>{l.why}</td></tr>))}
      </tbody>
    </table>
    </Card>
  );
}

/** The salary file's records, for the line-by-line match. */
export interface Rec { line: number; name: string; account: string;
  total: bigint }

/** After the demo send: read what the demo says of each payment. A
 * send in a file layout is read through the line-by-line match. */
export function DemoRead(p: { known: FileLine[]; records: Rec[] }) {
  const api = useRunFlow();
  const { v, say, act } = api;
  const toast = useToast();
  const d = v.flow.submit?.demo;
  if (d === undefined) return null;
  const report = salaryChannel(p.records, d, api.data.payCalendar().asOf);
  return (
    <div className={s.lifeForm}>
      <DemoBadge />
      <p>{say("demo.sent", { ref: v.flow.submit?.ref ?? "" })}</p>
      <DemoLines lines={null} known={p.known} />
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => {
          act({ type: "rf-result", by: v.me, on: api.stamp(),
            lines: report === null ? demoResultLines(p.known, d)
              : matchedResultLines(p.known, report), source: "demo" });
          toast.show(say("toast.demoRead"));
        }}>{say("demo.read")}</button>
    </div>
  );
}

/** Each employee's status from the matched result (a layout send). */
export function DemoMatched(p: { records: Rec[] }) {
  const { v, data } = useRunFlow();
  const d = v.flow.submit?.demo;
  const report = salaryChannel(p.records, d, data.payCalendar().asOf);
  if (report === null || v.flow.result === null) return null;
  return <StatusTable report={report} sent={salarySent(p.records)}
    title="res.titleSal" />;
}
