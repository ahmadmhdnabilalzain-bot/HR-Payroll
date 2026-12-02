import { useId } from "react";
import { fils, layoutOf, MATCH_STATES } from "@payroll/engine";
import { maskIbanTail } from "../demo/data/governance";
import { ExplainLink } from "../components/explain";
import type { Explanation } from "../components/explain";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { nameOf, type ChanReport, type NamedLine } from "./match";
import { lineTone } from "./tones";
import { useWords, type Say, type WordKey } from "./words";
import m from "./bankchan.module.css";

/**
 * Each line of a sent file with its status from the matched result:
 * matched, rejected (with the code), missing from the result, or an
 * unexpected line the result holds. Before the result is read every
 * line says it was sent and waits. Amounts go through <Money/> (Hide
 * amounts masks them); an account shows its last four only.
 */
const acct = (a: string): string => a === "" ? "" : maskIbanTail(a);

export function StatusTable(p: { report: ChanReport | null;
  sent: readonly NamedLine[]; title: WordKey }) {
  const say = useWords();
  const head = useId();
  const rows = p.report === null
    ? p.sent.map((l) => ({ key: `s${l.line}`, line: String(l.line),
      name: l.name, account: l.account, fils: l.fils, state: "waiting",
      word: say("st.waiting"), detail: "" }))
    : p.report.report.lines.map((m, i) => ({ key: `m${i}`,
      line: m.sent === null ? "" : String(m.sent.line),
      name: m.sent === null ? say("res.notSent") : nameOf(p.report!, m),
      account: (m.sent ?? m.got)!.account, fils: (m.sent ?? m.got)!.fils,
      state: m.state, word: say(`st.${m.state}`), detail: [m.code === ""
        ? "" : say("note.code", { code: m.code }), m.note === "" ? ""
        : say(`note.${m.note}`)].filter((x) => x !== "").join(". ") }));
  return (
    <Card as="section" pad="md" labelledBy={head}>
      <div className={m.stack}>
        <SectionHeader level={2} id={head} title={say(p.title)} />
        <div className={m.scroll}>
          <table className={m.table} aria-labelledby={head}>
            <thead><tr><th>{say("res.line")}</th><th>{say("res.name")}</th>
              <th>{say("res.account")}</th><th className={m.num}>
                {say("res.amount")}</th><th>{say("res.state")}</th>
              <th>{say("res.detail")}</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.key} data-state={r.state}><td>{r.line}</td>
                <td>{r.name}</td><td dir="ltr">{acct(r.account)}</td>
                <td className={m.num}><Money value={r.fils} size="sm" /></td>
                <td><StatusChip tone={lineTone(r.state)} quiet>{r.word}
                </StatusChip></td>
                <td>{r.detail}</td></tr>))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}

/** The matched result as a working: what was matched, rejected and
 * missing adds up to the file total; unexpected lines stand apart. */
export function explainMatch(r: ChanReport, say: Say, subject: string)
  : Explanation {
  const money = (f: bigint) => ({ kind: "money" as const, fils: fils(f) });
  const total = r.report.sums.matched + r.report.sums.rejected +
    r.report.sums.missing;
  const sent = r.report.lines.filter((l) => l.sent !== null).length;
  const got = r.report.lines.filter((l) => l.got !== null).length;
  return { id: `bankchan:${subject}`, title: say("ex.title"), subject,
    summary: say("ex.summary"),
    result: { label: say("ex.total"), value: money(total) },
    inputs: [
      { label: say("ex.sent"), value: { kind: "count", n: sent,
        text: String(sent) }, from: say("ex.from") },
      { label: say("ex.got"), value: { kind: "count", n: got,
        text: String(got) }, from: say("ex.from") }],
    rules: [{ text: say("ex.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: say("ex.matched"), value: money(r.report.sums.matched),
        op: "add" },
      { text: say("ex.rejected"), value: money(r.report.sums.rejected),
        op: "add" },
      { text: say("ex.missing"), value: money(r.report.sums.missing),
        op: "add" },
      { text: say("ex.total"), value: money(total), op: "total" }],
    notComputed: [say("ex.unexpected")], scope: say("ex.scope") };
}

/** The counts, the files' rows, and whether anything is left open. */
export function ResultSummary(p: { report: ChanReport; layout: string;
  subject: string }) {
  const say = useWords();
  const r = p.report.report;
  const counts = Object.fromEntries(MATCH_STATES.map((k) =>
    [k, r.counts[k]]));
  return (
    <Card as="section" ariaLabel={say("sum.title")} pad="md">
      <div className={m.stack}>
        <SectionHeader level={2} title={say("sum.title")} />
        <p role="status">{say("sum.counts", counts)}</p>
        <p className={m.muted}>{say("sum.files", { file: p.report.fileRows,
          result: p.report.resultRows, layout: layoutOf(p.layout)?.name ??
            p.layout })}</p>
        <p className={m.note}>{say(r.complete ? "sum.complete"
          : "sum.open")}</p>
        <p><ExplainLink explanation={explainMatch(p.report, say,
          p.subject)}>{say("sum.explain")}</ExplainLink></p>
      </div>
    </Card>
  );
}
