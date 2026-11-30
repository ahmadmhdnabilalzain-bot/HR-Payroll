import { ExplainLink } from "../../components/explain";
import { Amt } from "../../payables/Bits";
import { TAX_CODE_NAMES, accountLabel } from "../../payables/chart";
import type { Finding } from "../../payables/bills";
import type { Pay } from "../../payables/usePay";
import s from "../../payables/payables.module.css";
import { tieExplanation } from "./explain";
import type { Plan, Read } from "./read";
import { hasWord, type Say, type WordKey } from "./words";

/** "line 2, net" in words; the engine's paths are never shown. */
export function place(path: string, say: Say): string {
  const m = /^lines\[(\d+)\]/.exec(path);
  if (m !== null) return say("where.line", { n: Number(m[1]) + 1 });
  const k = `where.${path}`;
  return hasWord(k) ? say(k) : "";
}

const wordOf = (code: string, say: Say): string => {
  const k = `f.${code}`;
  return hasWord(k) ? say(k) : code;
};

/** What was read from the file, the supplier, and the totals tie-out. */
export function ReadView(p: { r: Read; pay: Pay; say: Say;
  newSup: boolean; setNewSup(v: boolean): void }) {
  const { r, pay, say } = p;
  const none = say("read.none");
  const t = r.tie;
  const rows: [WordKey, bigint, bigint | null][] = [
    ["tie.net", t.linesNet, BigInt(r.stated.net)],
    ["tie.vat", t.linesVat, BigInt(r.stated.vat)],
    ["tie.total", t.linesTotal,
      r.stated.gross === null ? null : BigInt(r.stated.gross)]];
  return (
    <>
      <h2 className={s.h2}>{say("read.title")}</h2>
      <ul className={s.where}>
        <li><strong>{say("read.number")}</strong>
          <span dir="ltr">{r.number === "" ? none : r.number}</span></li>
        <li><strong>{say("read.issued")}</strong>
          {r.issueDate === "" ? none : pay.day(r.issueDate)}</li>
        <li><strong>{say("read.due")}</strong>
          {r.dueDate === "" ? none : pay.day(r.dueDate)}</li>
      </ul>
      <p className={s.honest}>{say("unverified")}</p>
      {r.absent.length > 0 && <p className={s.muted}>{say("absent",
        { names: r.absent.slice(0, 12).join(", ") })}</p>}
      <h2 className={s.h2}>{say("sup.title")}</h2>
      {r.supplier.name === "" && r.match === null
        ? <p className={s.muted}>{say("sup.noname")}</p>
        : r.match !== null
          ? <p>{say("sup.found", { name: r.match.name })}</p>
          : <p>{say("sup.new", { name: r.supplier.name })}</p>}
      {r.match === null && r.supplier.name !== "" && (r.newSupplier === null
        ? <p className={s.muted}>{say("sup.cannot")}</p>
        : <label className={s.muted}>
          <input type="checkbox" checked={p.newSup}
            onChange={(e) => p.setNewSup(e.target.checked)} />
          {" "}{say("sup.add")}</label>)}
      <h2 className={s.h2}>{say("tie.title")}</h2>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("tie.col.what")}</th>
            <th className={s.num}>{say("tie.col.lines")}</th>
            <th className={s.num}>{say("tie.col.file")}</th></tr></thead>
          <tbody>
            {rows.map(([k, a, b]) => <tr key={k}><td>{say(k)}</td>
              <td className={s.num}><Amt n={Number(a)} /></td>
              <td className={s.num}>{b === null ? say("tie.nototal")
                : <Amt n={Number(b)} />}</td></tr>)}
          </tbody>
        </table>
      </div>
      <p role="status" className={t.ties ? s.muted : s.note}>
        {say(t.ties ? "tie.ok" : "tie.bad")}</p>
      <p><ExplainLink explanation={tieExplanation(r, say)}>
        {say("tie.explain")}</ExplainLink></p>
    </>
  );
}

/** The lines with the chart's suggestions, then the checks. */
export function CheckView(p: { r: Read; plan: Plan; pay: Pay; say: Say;
  apply: boolean; setApply(v: boolean): void }) {
  const { r, plan, pay, say } = p;
  const lang = pay.lang;
  const label = (f: Finding): string => {
    const at = place(f.path, say);
    return wordOf(f.code, say) + (at === "" ? "" : ` (${at})`);
  };
  const numOf = (id: string): string =>
    pay.w.bills.find((b) => b.id === id)?.number || id;
  return (
    <>
      <h2 className={s.h2}>{say("lines.title")}</h2>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("col.desc")}</th>
            <th className={s.num}>{say("col.net")}</th>
            <th className={s.num}>{say("col.vat")}</th>
            <th>{say("col.account")}</th><th>{say("col.tax")}</th></tr>
          </thead>
          <tbody>
            {r.lines.map((l, i) => <tr key={i}><td>{l.description}</td>
              <td className={s.num}><Amt n={l.net} /></td>
              <td className={s.num}>{l.vat === null ? "–"
                : <Amt n={l.vat} />}</td>
              <td>{l.account === null ? say("sugg.none")
                : say("sugg.account", { word: l.accountWord ?? "",
                  account: accountLabel(l.account, lang) })}</td>
              <td>{l.taxCode === null ? say("sugg.none")
                : `${l.taxCode} ${TAX_CODE_NAMES[l.taxCode][lang]}`}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <label className={s.muted}>
        <input type="checkbox" checked={p.apply}
          onChange={(e) => p.setApply(e.target.checked)} />
        {" "}{say("sugg.apply")}</label>
      <p className={s.muted}>{say("sugg.note")}</p>
      <h2 className={s.h2}>{say("find.title")}</h2>
      <p className={s.muted}>{say("find.note")}</p>
      {plan.count === 0 ? <p>{say("find.none")}</p> : (
        <ul className={s.checks}>
          {plan.findings.map((f) => <li key={`${f.code}${f.path}`}>
            <strong>{say(f.severity === "error" ? "sev.error"
              : "sev.warning")}</strong>: {label(f)}</li>)}
          {plan.dups.map((d) => <li key={`${d.kind}${d.of}`}>
            <strong>{say("sev.error")}</strong>: {say(`dup.${d.kind}`,
              { bill: numOf(d.of) })}</li>)}
        </ul>)}
    </>
  );
}
