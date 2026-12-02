import { PageHead } from "../ui/templates";
import {
  fils,
  importRevisions,
  type ImportedRevision,
  type RevisionImport,
  type RevisionRowProblem,
} from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../components/explain";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
import { changeExplain } from "./explain";
import { beforeOf, revisionFacts, sampleHistory } from "./facts";
import { peopleWithHistory, type StoredRevision } from "./model";
import type { Hist } from "./useHist";
import b from "../ui/button.module.css";
import s from "./payhist.module.css";

export const Amt = (p: { n: number | bigint }) =>
  <Money value={fils(BigInt(p.n))} size="sm" />;

export function problemText(p: RevisionRowProblem, say: Hist["say"])
  : string {
  const what = say(`p.${p.code}`, { value: p.value });
  return p.line === 0 ? say("imp.file", { what })
    : say("imp.row", { line: p.line, column: p.column ?? "", what });
}

type Row = Pick<ImportedRevision, "employeeId" | "effective" | "basic" |
  "reason" | "line">;

/** Rows with the basic before each and the change, explained. */
export function HistoryTable(p: { o: Hist; rows: Row[] }) {
  const { o } = p;
  const before = beforeOf(o.state.payHist, p.rows);
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr>
          {["person", "effective"].map((k) =>
            <th key={k} scope="col">{o.say(`col.${k}`)}</th>)}
          {["before", "basic", "change"].map((k) => <th key={k}
            scope="col" className={s.num}>{o.say(`col.${k}`)}</th>)}
          <th scope="col">{o.say("col.reason")}</th>
        </tr></thead>
        <tbody>
          {p.rows.map((r, i) => {
            const was = before[i] ?? null;
            const ex = changeExplain({ ...r, before: was,
              name: o.name(r.employeeId), day: o.day(r.effective) },
            o.say);
            return (
              <tr key={`${r.employeeId}-${r.effective}`}>
                <td><a href={`#/payhist/person/${r.employeeId}`}>
                  {o.name(r.employeeId)}</a></td>
                <td>{o.day(r.effective)}</td>
                <td className={s.num}>{was === null ? "" :
                  <Amt n={was} />}</td>
                <td className={s.num}><Amt n={r.basic} /></td>
                <td className={s.num}><Explainable explanation={ex}>
                  {was === null ? o.say("col.first")
                    : <Amt n={r.basic - was} />}</Explainable></td>
                <td>{r.reason}</td>
              </tr>);
          })}
        </tbody>
      </table>
    </div>
  );
}

function Result(p: { o: Hist; r: RevisionImport; onStore: () => void }) {
  const { o, r } = p;
  const bad = new Set(r.problems.map((x) => x.line)).size;
  return (
    <>
      <p role="status" className={s.muted}>{o.say("imp.read", { n: r.read,
        ok: r.rows.length, bad })}</p>
      {r.problems.length > 0 && (
        <Card as="section" labelledBy="ph-problems" pad="md"
          variant="tinted" tone="critical" informational>
          <SectionHeader level={2} id="ph-problems"
            title={o.say("imp.problems")} />
          <ul className={s.problems} role="alert">
            {r.problems.map((x, i) =>
              <li key={i}>{problemText(x, o.say)}</li>)}
          </ul>
        </Card>)}
      {r.warnings.length > 0 && (
        <Card as="section" labelledBy="ph-warnings" pad="md"
          variant="tinted" tone="attention" informational>
          <SectionHeader level={2} id="ph-warnings"
            title={o.say("imp.warnings")} />
          <ul className={s.problems}>
            {r.warnings.map((w) => <li key={w.employeeId}>
              {o.say(`w.${w.code}`, { name: o.name(w.employeeId) })}{" "}
              <Amt n={w.last} /> / <Amt n={w.current} /></li>)}
          </ul>
        </Card>)}
      {r.rows.length > 0 && (
        <Card as="section" labelledBy="ph-preview" pad="md" container>
          <SectionHeader level={2} id="ph-preview"
            title={o.say("imp.preview")} />
          <HistoryTable o={o} rows={r.rows} />
        </Card>)}
      {o.hr ? (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={r.problems.length > 0 || r.rows.length === 0}
            onClick={p.onStore}>
            {o.say("imp.store", { n: r.rows.length })}</button>
          {r.problems.length > 0 &&
            <span className={s.muted}>{o.say("imp.storeFix")}</span>}
        </div>
      ) : <p className={s.muted}>{o.say("imp.hrOnly")}</p>}
    </>
  );
}

function Files(p: { o: Hist }) {
  const { o } = p;
  const toast = useToast();
  const files = [...o.state.payHist.files].reverse();
  const people = peopleWithHistory(o.state.payHist);
  return (
    <>
      <Card as="section" labelledBy="ph-files" pad="md" container>
      <SectionHeader level={2} id="ph-files" title={o.say("imp.imports")} />
      {files.length === 0 ? <p className={s.muted}>
        {o.say("imp.noImports")}</p> : (
        <ul className={s.rows}>
          {files.map((f) => (
            <li key={f.id} className={s.row}>
              <span className={s.rowMain}>
                <strong>{f.id}</strong>
                <span className={s.muted}>{o.say("imp.importLine", {
                  n: f.rows.length, who: o.name(f.stored.by),
                  date: o.day(f.stored.on) })}</span>
              </span>
              <span className={s.rowSide}>
                {f.undone !== null ? <StatusChip tone="neutral">
                  {o.say("toast.undone")}</StatusChip>
                  : o.hr && f.stored.by === o.me && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      o.act({ type: "ph-unstore", id: f.id, by: o.me,
                        on: o.stamp() });
                      toast.show(o.say("toast.undone"));
                    }}>{o.say("imp.undo")}</button>)}
              </span>
            </li>))}
        </ul>)}
      {people.length > 0 && (
        <>
          <SectionHeader level={2} id="ph-people"
            title={o.say("imp.people")} />
          <ul className={`${s.tabs} ${s.gap}`}>
            {people.map((id) => <li key={id}>
              <a href={`#/payhist/person/${id}`}>
                <Avatar id={id} name={o.name(id)} size={24} />
                {o.name(id)}</a></li>)}
          </ul>
        </>)}
      </Card>
    </>
  );
}

const stored = (r: ImportedRevision): StoredRevision => ({
  employeeId: r.employeeId, effective: r.effective, basic: r.basic,
  reason: r.reason, line: r.line });

/** `#/payhist`: paste or choose a file of past revisions, check, store. */
export function ImportPage(p: { o: Hist }) {
  const { o } = p;
  const toast = useToast();
  const [text, setText] = useState("");
  const [res, setRes] = useState<RevisionImport | null>(null);
  const run = (t: string): RevisionImport => importRevisions(t,
    revisionFacts(o.company, o.state.payHist), o.today);
  const save = (): void => {
    const fresh = run(text);
    setRes(fresh);
    if (fresh.problems.length > 0 || fresh.rows.length === 0) return;
    o.act({ type: "ph-store", rows: fresh.rows.map(stored), by: o.me,
      on: o.stamp() });
    toast.show(o.say("toast.stored"));
    setText("");
    setRes(null);
  };
  const set = (t: string): void => { setText(t); setRes(null); };
  return (
    <div className={s.wrap}>
      <PageHead title={o.say("imp.title")} />
      <Card pad="md" informational>
        <div className={s.stack}>
          <p className={s.honest}>{o.say("imp.honest")}</p>
          <p className={s.muted}>{o.say("imp.cols")}</p>
        </div>
      </Card>
      {o.hidden ? (
        <Card informational pad="md">
          <p className={s.note}>{o.say("imp.hidden")}</p>
        </Card>
      ) : (
        <Card pad="md" container>
        <div className={s.form}>
          <label className={s.field}>{o.say("imp.text")}
            <textarea className={s.textarea} value={text} dir="ltr"
              spellCheck={false}
              onChange={(e) => set(e.target.value)} /></label>
          <label className={s.field}>{o.say("imp.choose")}
            <input type="file" accept=".csv,text/csv,text/plain"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f !== undefined) void f.text().then(set);
              }} /></label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={text.trim() === ""}
              onClick={() => setRes(run(text))}>
              {o.say("imp.check")}</button>
            {o.hr && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => set(sampleHistory(o.company,
                  o.state.payHist, o.today))}>
                {o.say("imp.sample")}</button>)}
            {text !== "" && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => set("")}>{o.say("imp.clear")}</button>)}
          </div>
        </div>
        </Card>)}
      {res !== null && !o.hidden &&
        <Result o={o} r={res} onStore={save} />}
      <Files o={o} />
      <p className={`${s.actions} ${s.gap}`}>
        <a href="#/pay-run/more/prior">{o.say("imp.prior")}</a>
        <a href="#/payhist/banks">{o.say("bank.title")}</a>
      </p>
    </div>
  );
}
