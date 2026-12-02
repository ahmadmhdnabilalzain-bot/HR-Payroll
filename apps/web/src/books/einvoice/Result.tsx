import { useId, type ReactNode } from "react";
import { ExplainLink } from "../../components/explain";
import { Amt } from "../../payables/Bits";
import { TAX_CODE_NAMES, accountLabel } from "../../payables/chart";
import type { Finding } from "../../payables/bills";
import type { Pay } from "../../payables/usePay";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import c from "./einvoice-page.module.css";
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

/** A titled block: a kit card whose header names it. */
export function EinBlock(p: { title: string; children: ReactNode;
  informational?: boolean }) {
  const id = useId();
  return (
    <Card as="section" labelledBy={id} pad="md"
      informational={p.informational === true} container>
      <SectionHeader id={id} title={p.title} />
      <div className={c.body}>{p.children}</div>
    </Card>
  );
}

/** A block with no title: a kit card around its fields or its result. */
export function EinPanel(p: { children: ReactNode }) {
  return (
    <Card pad="md" container>
      <div className={c.body}>{p.children}</div>
    </Card>
  );
}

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
      <EinBlock title={say("read.title")} informational>
        <ul className={c.where}>
          <li><strong>{say("read.number")}</strong>
            <span dir="ltr">{r.number === "" ? none : r.number}</span></li>
          <li><strong>{say("read.issued")}</strong>
            {r.issueDate === "" ? none : pay.day(r.issueDate)}</li>
          <li><strong>{say("read.due")}</strong>
            {r.dueDate === "" ? none : pay.day(r.dueDate)}</li>
        </ul>
        <p className={c.honest}>{say("unverified")}</p>
        {r.absent.length > 0 && <p className={c.muted}>{say("absent",
          { names: r.absent.slice(0, 12).join(", ") })}</p>}
      </EinBlock>
      <EinBlock title={say("sup.title")}>
        {r.supplier.name === "" && r.match === null
          ? <p className={c.muted}>{say("sup.noname")}</p>
          : r.match !== null
            ? <p>{say("sup.found", { name: r.match.name })}</p>
            : <p>{say("sup.new", { name: r.supplier.name })}</p>}
        {r.match === null && r.supplier.name !== "" && (r.newSupplier === null
          ? <p className={c.muted}>{say("sup.cannot")}</p>
          : <label className={c.muted}>
            <input type="checkbox" checked={p.newSup}
              onChange={(e) => p.setNewSup(e.target.checked)} />
            {" "}{say("sup.add")}</label>)}
      </EinBlock>
      <EinBlock title={say("tie.title")}>
        <div className={c.scroll}>
          <table className={c.table}>
            <thead><tr><th>{say("tie.col.what")}</th>
              <th className={c.num}>{say("tie.col.lines")}</th>
              <th className={c.num}>{say("tie.col.file")}</th></tr></thead>
            <tbody>
              {rows.map(([k, a, b]) => <tr key={k}><td>{say(k)}</td>
                <td className={c.num}><Amt n={Number(a)} /></td>
                <td className={c.num}>{b === null ? say("tie.nototal")
                  : <Amt n={Number(b)} />}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p role="status" className={c.muted}>
          <StatusChip tone={t.ties ? "positive" : "attention"}>
            {say(t.ties ? "tie.ok" : "tie.bad")}</StatusChip></p>
        <p><ExplainLink explanation={tieExplanation(r, say)}>
          {say("tie.explain")}</ExplainLink></p>
      </EinBlock>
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
      <EinBlock title={say("lines.title")}>
        <div className={c.scroll}>
          <table className={c.table}>
            <thead><tr><th>{say("col.desc")}</th>
              <th className={c.num}>{say("col.net")}</th>
              <th className={c.num}>{say("col.vat")}</th>
              <th>{say("col.account")}</th><th>{say("col.tax")}</th></tr>
            </thead>
            <tbody>
              {r.lines.map((l, i) => <tr key={i}><td>{l.description}</td>
                <td className={c.num}><Amt n={l.net} /></td>
                <td className={c.num}>{l.vat === null ? "–"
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
        <label className={c.muted}>
          <input type="checkbox" checked={p.apply}
            onChange={(e) => p.setApply(e.target.checked)} />
          {" "}{say("sugg.apply")}</label>
        <p className={c.muted}>{say("sugg.note")}</p>
      </EinBlock>
      <EinBlock title={say("find.title")} informational>
        <p className={c.muted}>{say("find.note")}</p>
        {plan.count === 0 ? <p>{say("find.none")}</p> : (
          <ul className={c.checks}>
            {plan.findings.map((f) => <li key={`${f.code}${f.path}`}>
              <StatusChip tone={f.severity === "error" ? "critical"
                : "attention"}>{say(f.severity === "error" ? "sev.error"
                : "sev.warning")}</StatusChip>: {label(f)}</li>)}
            {plan.dups.map((d) => <li key={`${d.kind}${d.of}`}>
              <StatusChip tone="critical">{say("sev.error")}</StatusChip>
              : {say(`dup.${d.kind}`, { bill: numOf(d.of) })}</li>)}
          </ul>)}
      </EinBlock>
    </>
  );
}
