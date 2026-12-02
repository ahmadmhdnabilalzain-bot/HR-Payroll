import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useId, useState } from "react";
import { DEFAULT_LAYOUT, LAYOUTS, layoutOf } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
import type { ViewProps } from "../kernel/ui";
import { batchOf, world } from "../payables/world";
import { stoppedBy } from "../payables/state";
import { closeCtx } from "../payrun/flow/close";
import {
  demoRefOf,
  demoSendFor,
  matchedResultLines,
  salaryChannel,
  SALARY_BATCH,
} from "../payrun/flow/demo";
import { rejectedOpen, type FileLine } from "../payrun/flow/model";
import { useRunFlow } from "../payrun/flow/useRunFlow";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import {
  batchSent,
  parseLines,
  runChannel,
  salarySent,
  sentBatch,
  type ChanRule,
  type NamedLine,
} from "./match";
import { mayUse, sendOf } from "./state";
import { BankChannelRefused } from "./Refused";
import { StatusPage } from "./status/StatusPage";
import { enabled, moduleTitle } from "../tenant/modules";
import { NotOn } from "../tenant/NotOn";
import { ResultSummary, StatusTable } from "./StatusTable";
import { useWords, type Say, type WordKey } from "./words";
import m from "./bankchan.module.css";
import { featureOn } from "../feature-switch/mirror";

/**
 * `#/bankchan/...`: the bank channel under Pay. The salary file (sent
 * as the pay run's own Demo channel send, so the Pay step and this page
 * read one story), supplier payment batches, and the demo layouts.
 */
const TABS: [WordKey, string[]][] = [["tab.salary", []],
  ["tab.supplier", ["supplier"]], ["tab.status", ["status"]],
  ["tab.layouts", ["layouts"]]];

/** The status tab belongs to the bank-status module: off means no tab. */
const STATUS_MODULE = "bank-status";
/** The status tab needs its module and the "bank-direct" Setup switch. */
const statusOn = (): boolean => enabled(STATUS_MODULE) &&
  featureOn("bank-direct");
const tabsOn = (k: string): boolean => k !== "tab.status" ||
  statusOn();

function Tabs(p: { at: string; say: Say }) {
  const shown = TABS.filter(([k]) => tabsOn(k));
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={m.tabs}>{shown.map(([k, rest]) => (
        <li key={k}><a href={hrefOf("bankchan", ...rest)}
          aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
          {p.say(k)}</a></li>))}
      </ul>
    </nav>
  );
}

function Badge(p: { say: Say }) {
  return (
    <Card variant="tinted" tone="info" pad="md" informational>
      <p className={m.notice} role="note"><strong>{p.say("badge")}
      </strong> {p.say("badgeSub")}</p>
    </Card>
  );
}

/** The layout and the demo's rule, then the send. */
function SendForm(p: { sent: readonly NamedLine[];
  onSend: (layout: string, rule: ChanRule) => void }) {
  const say = useWords();
  const [layout, setLayout] = useState(DEFAULT_LAYOUT);
  const [reject, setReject] = useState("");
  const [drop, setDrop] = useState("");
  const [extra, setExtra] = useState(false);
  const [short, setShort] = useState(false);
  return (
    <div className={m.form}>
      <label className={m.field}>{say("form.layout")}
        <select value={layout} onChange={(e) => setLayout(e.target.value)}>
          {LAYOUTS.map((l) => <option key={l.id} value={l.id}>{l.name}
          </option>)}</select></label>
      <label className={m.field}>{say("form.reject")}
        <input value={reject} dir="ltr" inputMode="numeric" maxLength={80}
          onChange={(e) => setReject(e.target.value)} /></label>
      <label className={m.field}>{say("form.drop")}
        <input value={drop} dir="ltr" inputMode="numeric" maxLength={80}
          onChange={(e) => setDrop(e.target.value)} /></label>
      <label className={m.check}><span><input type="checkbox"
        checked={extra} onChange={(e) => setExtra(e.target.checked)} />
      {" "}{say("form.extra")}</span></label>
      <label className={m.check}><span><input type="checkbox"
        checked={short} onChange={(e) => setShort(e.target.checked)} />
      {" "}{say("form.short")}</span></label>
      <div className={m.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => p.onSend(layout, { rejectLines: parseLines(reject,
            p.sent), dropLines: parseLines(drop, p.sent), extra,
          fundsShort: short })}>{say("form.send")}</button></div>
    </div>
  );
}

function Salary() {
  const say = useWords();
  const api = useRunFlow();
  const { v, act, state } = api;
  const toast = useToast();
  const file = useRunDetail().file;
  const f = v.flow;
  const sent = salarySent(file.records);
  const known: FileLine[] = file.records.map((r) => ({ line: r.line,
    name: r.name, fils: Number(r.total) }));
  const d = f.submit?.demo;
  const date = api.data.payCalendar().asOf;
  const report = salaryChannel(file.records, d, date);
  const hr = v.seat === "hr";
  const open = rejectedOpen(f, closeCtx(state, v.me).others);
  if (f.file === null) {
    return (
      <Card pad="md">
        <div className={m.stack}>
          <p className={m.note}>{say("sal.notIssued")}</p>
          <p><a href={hrefOf("pay-run", "pay")}>{say("sal.openPay")}</a></p>
        </div>
      </Card>
    );
  }
  return (
    <>
      <Card pad="md">
        <div className={m.stack}>
          <p className={m.muted}>{say("sal.file", { name: f.file.name,
            n: sent.length })}</p>
          {f.submit === null && (hr ? <SendForm sent={sent} onSend={(layout,
            rule) => {
            act({ type: "rf-submit", by: v.me, on: api.stamp(), via: "demo",
              ref: demoRefOf(f.file?.name ?? ""), demo: demoSendFor(known,
                { ...rule, layout }) });
            toast.show(say("toast.sent"));
          }} /> : <p className={m.muted}>{say("sal.hrSends")}</p>)}
          {f.submit !== null && f.submit.via !== "demo" && (
            <p className={m.note}>{say("sal.other", { via: api.say(
              `via.${f.submit.via}`) })} <a href={hrefOf("pay-run", "pay")}>
              {say("sal.openPay")}</a></p>)}
          {d !== undefined && d.layout === undefined && (
            <p className={m.note}>{say("sal.oldSend")} <a href={hrefOf(
              "pay-run", "pay")}>{say("sal.openPay")}</a></p>)}
          {d?.layout !== undefined && (
            <>
              <p>{say("sal.sent", { layout: layoutOf(d.layout)?.name ??
                d.layout, ref: f.submit?.ref ?? "" })}</p>
              {report === null && <p role="alert">{say("sum.failed")}</p>}
              {f.result === null && hr && report !== null && (
                <div className={m.actions}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => {
                      act({ type: "rf-result", by: v.me, on: api.stamp(),
                        lines: matchedResultLines(known, report),
                        source: "demo" });
                      toast.show(say("toast.read"));
                    }}>{say("form.read")}</button></div>)}
              <p className={m.muted}>{say("sal.readNote")}</p>
            </>)}
        </div>
      </Card>
      {d?.layout !== undefined && f.result !== null && report !== null && (
        <ResultSummary report={report} layout={d.layout}
          subject={SALARY_BATCH} />)}
      {d?.layout !== undefined && (
        <StatusTable report={f.result === null ? null : report}
          sent={sent} title="res.titleSal" />)}
      {d?.layout !== undefined && f.result !== null && open.length > 0 && (
        <Card pad="md">
          <p role="status">{say("rect.open", { n: open.length })}{" "}
            <a href={hrefOf("otherpay", "new")}>{say("rect.go")}</a></p>
        </Card>)}
    </>
  );
}

function SupplierList() {
  const say = useWords();
  const { state } = useDemo();
  const w = world(state.payables);
  const list = w.batches.filter((x) => x.state === "signed-off" ||
    sendOf(state.bankChan, x.id) !== undefined);
  return (
    <>
      <p className={m.muted}>{say("sup.intro")}</p>
      {list.length === 0 && <p className={m.muted}>{say("sup.none")}</p>}
      {list.length > 0 && (
        <Card pad="md">
          <ul className={m.rows}>{list.map((x) => {
            const sd = sendOf(state.bankChan, x.id);
            return (
              <li key={x.id} className={m.row}>
                <div className={m.rowMain}>
                  <a href={hrefOf("bankchan", "supplier", x.id)}>
                    <strong>{say("sup.batch", { ref: x.ref })}</strong></a>
                  <span className={m.muted}>{say("sup.count",
                    { n: x.billIds.length })}</span>
                </div>
                <StatusChip tone={sd === undefined ? "neutral"
                  : sd.read === null ? "info" : "positive"}>
                  {say(sd === undefined ? "sup.notSent"
                    : sd.read === null ? "sup.sentWait" : "sup.read")}
                </StatusChip>
              </li>);
          })}</ul>
        </Card>)}
    </>
  );
}

function SupplierBatch(p: { id: string }) {
  const say = useWords();
  const { state, data, dispatch } = useDemo();
  const api = useRunFlow();
  const toast = useToast();
  const head = useId();
  const w = world(state.payables);
  const batch = batchOf(w, p.id);
  const back = <p className={m.muted}><a href={hrefOf("bankchan",
    "supplier")}>{say("sup.back")}</a></p>;
  if (batch === undefined) return <>{back}<p>{say("sup.gone")}</p></>;
  const sd = sendOf(state.bankChan, batch.id);
  const sent = batchSent(w, batch);
  const report = sd === undefined ? null : runChannel(sent, sentBatch(
    "supplier", batch.ref, sd.layout, sent), data.payCalendar().asOf,
  sd.rule);
  const ready = batch.state === "signed-off" && stoppedBy(w, batch) ===
    null && sent.every((l) => l.account !== "");
  return (
    <>
      {back}
      <Card as="section" pad="md" labelledBy={head}>
        <div className={m.stack}>
          <SectionHeader level={2} id={head}
            title={say("sup.batch", { ref: batch.ref })} />
          {sd === undefined && (ready ? <SendForm sent={sent}
            onSend={(layout, rule) => {
              dispatch({ type: "bc-send", batch: batch.id, layout, rule,
                by: api.v.me, on: api.stamp() });
              toast.show(say("toast.sent"));
            }} /> : <p className={m.note}>{say("sup.notReady")}</p>)}
          {sd !== undefined && (
            <>
              <p>{say("sal.sent", { layout: layoutOf(sd.layout)?.name ??
                sd.layout, ref: sd.ref })}</p>
              {report === null && <p role="alert">{say("sum.failed")}</p>}
              {sd.read === null && report !== null && (
                <div className={m.actions}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => {
                      dispatch({ type: "bc-read", batch: batch.id,
                        by: api.v.me, on: api.stamp() });
                      toast.show(say("toast.read"));
                    }}>{say("form.read")}</button></div>)}
            </>)}
        </div>
      </Card>
      {sd !== undefined && sd.read !== null && report !== null && (
        <ResultSummary report={report} layout={sd.layout}
          subject={batch.ref} />)}
      <StatusTable report={sd?.read == null ? null : report} sent={sent}
        title="res.title" />
      {batch.state === "paid" ? <p className={m.muted}>{say(
        "sup.paidElse")}</p> : sd?.read != null && (
        <p><a href={hrefOf("payables", "payments", batch.id)}>{say(
          "sup.markPaid")}</a></p>)}
    </>
  );
}

function Layouts() {
  const say = useWords();
  return (
    <>
      <p className={m.muted}>{say("lay.intro")}</p>
      {LAYOUTS.map((l) => (
        <Card key={l.id} as="section" pad="md" labelledBy={`lay-${l.id}`}>
          <div className={m.stack}>
          <SectionHeader level={2} id={`lay-${l.id}`} title={l.name} />
          <ul className={m.where}>
            <li><strong>{say("lay.sep")}</strong>{l.separator === ""
              ? say("lay.fixed") : <code>{l.separator}</code>}</li>
            <li><strong>{say("lay.date")}</strong><code>{l.dateFormat}
            </code></li>
            <li><strong>{say("lay.amount")}</strong>{say(l.amountFormat ===
              "fils" ? "lay.fils" : "lay.decimal")}</li>
          </ul>
          <div className={m.scroll}>
            <table className={m.table}>
              <thead><tr><th>{say("lay.field")}</th>
                <th>{say("lay.header")}</th><th>{say("lay.payment")}</th>
                <th>{say("lay.result")}</th><th>{say("lay.footer")}</th>
              </tr></thead>
              <tbody>{[0, 1, 2, 3, 4, 5].map((i) => (
                <tr key={i}><td>{i + 1}</td>
                  {[l.header, l.payment, l.result, l.footer].map((fs, j) => (
                    <td key={j} dir="ltr">{fs[i] === undefined ? "" :
                      `${fs[i]!.key} (${fs[i]!.width})`}</td>))}
                </tr>))}
              </tbody>
            </table>
          </div>
          </div>
        </Card>))}
    </>
  );
}

export function BankChannelView(p: ViewProps) {
  const say = useWords();
  const { state } = useDemo();
  const [a, id] = p.rest;
  if (!mayUse(state)) return <BankChannelRefused />;
  if (a === "status" && !statusOn()) {
    return <NotOn title={moduleTitle(STATUS_MODULE)} />;
  }
  const at = a === "supplier" || a === "layouts" || a === "status" ? a
    : "";
  return (
    <div className={tpl.page}>
      <PageHead title={say("title")} />
      <Tabs at={at} say={say} />
      <p className={m.muted}>{say("intro")}</p>
      <Badge say={say} />
      {at === "" && <Salary />}
      {at === "supplier" && (id === undefined ? <SupplierList />
        : <SupplierBatch id={id} />)}
      {at === "layouts" && <Layouts />}
      {at === "status" && <StatusPage />}
      <p className={m.muted}><a href={hrefOf("reports", "audit")}>
        {say("audit.see")}</a></p>
    </div>
  );
}
