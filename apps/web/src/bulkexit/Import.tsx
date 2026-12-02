import {
  EXIT_ROUTES,
  GRATUITY_PACKS,
  importSettlements,
  type RowProblem,
  type SettleImport,
  type SettleRow,
} from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../components/explain";
import { useToast } from "../ui/Toast";
import { Card, SectionHeader } from "../ui/kit";
import { Amt, Page, Status } from "./bits";
import { rowExplain } from "./explain";
import { factsFor } from "./facts";
import type { BookedRow } from "./model";
import { sampleFile } from "./sample";
import type { Bulk } from "./useBulk";
import b from "../ui/button.module.css";
import s from "./bulk.module.css";

/** One problem in plain words, with its row and column. */
export function problemText(p: RowProblem, say: Bulk["say"]): string {
  const what = say(`p.${p.code}`, { value: p.value });
  return p.line === 0 ? say("imp.file", { what })
    : say("imp.row", { line: p.line, column: p.column ?? "", what });
}

export const booked = (r: SettleRow): BookedRow => ({
  employeeId: r.input.employeeId, lastDay: r.input.lastDay,
  reason: r.input.reason, unpaidLeaveDays: r.input.unpaidLeaveDays,
  unusedLeaveHundredths: r.input.unusedLeaveHundredths,
  gratuity: Number(r.result.gratuity), leavePay: Number(r.result.leavePay),
  total: Number(r.result.total) });

/** The preview: each row's figures, the total explained. */
export function RowsTable(p: { o: Bulk; rows: SettleRow[] }) {
  const { o } = p;
  const who = (id: string) => {
    const e = o.company.employees.find((x) => x.id === id);
    return { name: o.name(id), joined: e?.joiningDate ?? "",
      basic: e?.basicMonthly ?? 0n };
  };
  const sum = p.rows.reduce((n, r) => n + r.result.total, 0n);
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr>
          {["person", "lastDay", "reason", "unpaid", "unused"].map((k) =>
            <th key={k} scope="col">{o.say(`col.${k}`)}</th>)}
          {["gratuity", "leavePay", "total"].map((k) =>
            <th key={k} scope="col" className={s.num}>
              {o.say(`col.${k}`)}</th>)}
        </tr></thead>
        <tbody>
          {p.rows.map((r) => (
            <tr key={`${r.line}-${r.input.employeeId}`}>
              <td>{o.name(r.input.employeeId)}
                {r.result.outcome !== "paid" && (
                  <span className={s.muted}> {o.say(
                    `outcome.${r.result.outcome}`)}</span>)}</td>
              <td>{o.day(r.input.lastDay)}</td>
              <td>{o.say(`route.${r.input.reason}`)}</td>
              <td>{r.input.unpaidLeaveDays}</td>
              <td>{(r.input.unusedLeaveHundredths / 100).toFixed(2)}</td>
              <td className={s.num}><Amt n={r.result.gratuity} /></td>
              <td className={s.num}><Amt n={r.result.leavePay} /></td>
              <td className={s.num}>
                <Explainable explanation={rowExplain(r,
                  who(r.input.employeeId), o.say, o.day)}>
                  <Amt n={r.result.total} />
                </Explainable></td>
            </tr>))}
        </tbody>
        <tfoot><tr>
          <th scope="row" colSpan={7}>{o.say("col.batchTotal")}</th>
          <td className={s.num}><Amt n={sum} /></td>
        </tr></tfoot>
      </table>
    </div>
  );
}

function Result(p: { o: Bulk; r: SettleImport; onBook: () => void }) {
  const { o, r } = p;
  const bad = new Set(r.problems.map((x) => x.line)).size;
  return (
    <>
      <p role="status">{o.say("imp.read", { n: r.read,
        ok: r.rows.length, bad })}</p>
      {r.problems.length > 0 && (
        <Card as="section" labelledBy="imp-problems" pad="md">
          <SectionHeader level={2} id="imp-problems"
            title={o.say("imp.problems")} />
          <ul className={s.problems} role="alert">
            {r.problems.map((x, i) =>
              <li key={i}>{problemText(x, o.say)}</li>)}
          </ul>
        </Card>)}
      {r.rows.length > 0 && (
        <Card as="section" labelledBy="imp-preview" pad="md">
          <SectionHeader level={2} id="imp-preview"
            title={o.say("imp.preview")} />
          <RowsTable o={o} rows={r.rows} />
        </Card>)}
      {o.hr ? (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={r.problems.length > 0 || r.rows.length === 0}
            onClick={p.onBook}>
            {o.say("imp.book", { n: r.rows.length })}</button>
          {r.problems.length > 0 &&
            <span className={s.muted}>{o.say("imp.bookFix")}</span>}
        </div>
      ) : <p className={s.muted}>{o.say("imp.hrOnly")}</p>}
    </>
  );
}

function Batches(p: { o: Bulk }) {
  const { o } = p;
  const list = [...o.state.bulkExit.batches].reverse();
  return (
    <Card as="section" labelledBy="imp-batches" pad="md">
      <SectionHeader level={2} id="imp-batches"
        title={o.say("imp.batches")} />
      {list.length === 0 ? <p className={s.muted}>
        {o.say("imp.noBatches")}</p> : (
        <Card container pad="none" variant="flat">
        <ul className={s.rows}>
          {list.map((x) => (
            <li key={x.id} className={s.row}>
              <span className={s.rowMain}>
                <a href={`#/bulkexit/${x.id}`}>{x.id}</a>
                <span className={s.muted}>{o.say("imp.batchLine", {
                  n: x.rows.length, who: o.name(x.booked.by),
                  date: o.day(x.booked.on) })}</span>
              </span>
              <span className={s.rowSide}>
                <Amt n={x.rows.reduce((n, y) => n + y.total, 0)} />
                <Status state={x.undone === null ? "booked" : "undone"}
                  say={o.say} />
              </span>
            </li>))}
        </ul>
        </Card>)}
    </Card>
  );
}

/** `#/bulkexit`: paste or choose a file, check it, preview, book. */
export function ImportPage(p: { o: Bulk }) {
  const { o } = p;
  const toast = useToast();
  const [text, setText] = useState("");
  const [res, setRes] = useState<SettleImport | null>(null);
  const run = (t: string): SettleImport => importSettlements(t,
    factsFor(o.company, o.state), GRATUITY_PACKS);
  const book = (): void => {
    const fresh = run(text);
    setRes(fresh);
    if (fresh.problems.length > 0 || fresh.rows.length === 0) return;
    o.act({ type: "bx-book", rows: fresh.rows.map(booked), by: o.me,
      on: o.stamp() });
    toast.show(o.say("toast.booked"));
    setText("");
    setRes(null);
  };
  return (
    <Page title={o.say("imp.title")}>
      <Card informational pad="md">
        <p className={s.note}>{o.say("imp.honest")}</p>
      </Card>
      <p className={s.muted}>{o.say("imp.cols", {
        routes: EXIT_ROUTES.join(", ") })}</p>
      <Card pad="md">
      <div className={s.form}>
        <label className={s.field}>{o.say("imp.text")}
          <textarea className={s.textarea} value={text} dir="ltr"
            spellCheck={false} onChange={(e) => {
              setText(e.target.value);
              setRes(null);
            }} /></label>
        <label className={s.field}>{o.say("imp.choose")}
          <input type="file" accept=".csv,text/csv,text/plain"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f !== undefined) {
                void f.text().then((t) => { setText(t); setRes(null); });
              }
            }} /></label>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={text.trim() === ""}
            onClick={() => setRes(run(text))}>{o.say("imp.check")}</button>
          {o.hr && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                setText(sampleFile(o.company, factsFor(o.company,
                  o.state), o.today));
                setRes(null);
              }}>{o.say("imp.sample")}</button>)}
          {text !== "" && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => { setText(""); setRes(null); }}>
              {o.say("imp.clear")}</button>)}
        </div>
      </div>
      </Card>
      {res !== null && <Result o={o} r={res} onBook={book} />}
      <Batches o={o} />
      <p><a href="#/bulkexit/resettle">{o.say("imp.toResettle")}</a></p>
    </Page>
  );
}
