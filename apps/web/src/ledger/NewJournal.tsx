import { fils, ledgerFils } from "@payroll/engine";
import { useId, useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { parseAmountInput } from "../i18n/amount-input";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { accountsFor } from "./accounts";
import { abs, Page, useAcct, WhyLine } from "./bits";
import { useLedger } from "./sources";
import { whyNotPrepare, type DraftLine } from "./state";
import type { Why } from "./periods";
import { useSay } from "./words";
import jp from "./journal-pages.module.css";
import s from "./ledger.module.css";

interface Row { account: string; debit: string; credit: string;
  note: string }

const BLANK: Row = { account: "", debit: "", credit: "", note: "" };

/** What a person typed, as fils; null when it is not an amount. */
function amount(text: string): bigint | null {
  if (text.trim() === "") return 0n;
  try {
    return parseAmountInput(text);
  } catch {
    return null;
  }
}

/** The manual journal form: a balance check that runs as you type, a
 * reason, and a second person to sign it off. Nothing posts here. */
export function NewJournal() {
  const api = useLedger();
  const say = useSay();
  const acct = useAcct();
  const toast = useToast();
  const linesId = useId();
  const [date, setDate] = useState(api.today);
  const [memo, setMemo] = useState("");
  const [reason, setReason] = useState("");
  const [rows, setRows] = useState<Row[]>([BLANK, BLANK]);
  const mayPrepare = api.s.role === "hr" && api.canAct;
  const parsed = rows.map((r) => [amount(r.debit), amount(r.credit)] as
    const);
  const bad = parsed.some(([d, c]) => d === null || c === null);
  const lines: DraftLine[] = bad ? [] : rows.map((r, i) => ({
    account: r.account, debit: ledgerFils(parsed[i]![0]!),
    credit: ledgerFils(parsed[i]![1]!), note: r.note }));
  const dr = lines.reduce((n, l) => n + l.debit, 0n);
  const cr = lines.reduce((n, l) => n + l.credit, 0n);
  const why: Why | null = bad ? "bad-amount" : memo.trim() === ""
    ? "need-reason" : whyNotPrepare(api.s.ledgerLog,
      { date, memo, reason, lines });
  const gm = api.d.employee(api.d.people.personas().gmId).name.en;
  const set = (i: number, k: keyof Row, v: string): void =>
    setRows(rows.map((r, j) => j === i ? { ...r, [k]: v } : r));
  return (
    <Page>
      <PageHead title={say("f.title")} lede={say("f.lede")}
        crumbs={[{ label: say("journals.title"),
          href: hrefOf("ledger", "journals") }]} />
      {!mayPrepare ? (
        <p className={s.note}>{api.canAct ? say("f.onlyHr")
          : say("f.readOnly")}</p>
      ) : (
        <form className={jp.form} onSubmit={(e) => {
          e.preventDefault();
          if (why !== null) return;
          api.log({ kind: "j-prepare", date, memo: memo.trim(),
            reason: reason.trim(), lines });
          toast.show(say("f.sent", { name: gm }));
          navigate("ledger", "journals");
        }}>
          <Card as="div" pad="md">
            <div className={jp.fields}>
              <div className={s.field}>
                <label htmlFor="j-date">{say("f.date")}</label>
                <input id="j-date" type="date" className={s.input}
                  value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className={s.field}>
                <label htmlFor="j-memo">{say("f.memo")}</label>
                <input id="j-memo" type="text" className={s.input}
                  value={memo} onChange={(e) => setMemo(e.target.value)} />
              </div>
              <div className={`${s.field} ${jp.wide}`}>
                <label htmlFor="j-reason">{say("f.reason")}</label>
                <textarea id="j-reason" className={s.area} value={reason}
                  onChange={(e) => setReason(e.target.value)} />
              </div>
            </div>
          </Card>
          <Card as="section" labelledBy={linesId} pad="md">
            <SectionHeader id={linesId} level={2} title={say("f.lines")} />
            <div className={jp.stack}>
              <div className={s.lines}>
                {rows.map((r, i) => (
                  <div key={i} className={s.lineRow}>
                    <div className={s.field}>
                      <label htmlFor={`j-acct-${i}`}>{say("f.account")}</label>
                      <select id={`j-acct-${i}`} className={s.select}
                        value={r.account}
                        onChange={(e) => set(i, "account", e.target.value)}>
                        <option value="">{say("f.pick")}</option>
                        {accountsFor(api.mode).map((a) => (
                          <option key={a.code} value={a.code}>
                            {acct(a.code)}</option>))}
                      </select>
                    </div>
                    <div className={s.field}>
                      <label htmlFor={`j-dr-${i}`}>{say("f.debit")}</label>
                      <input id={`j-dr-${i}`} inputMode="decimal"
                        className={`${s.input} ${s.num}`} value={r.debit}
                        onChange={(e) => set(i, "debit", e.target.value)} />
                    </div>
                    <div className={s.field}>
                      <label htmlFor={`j-cr-${i}`}>{say("f.credit")}</label>
                      <input id={`j-cr-${i}`} inputMode="decimal"
                        className={`${s.input} ${s.num}`} value={r.credit}
                        onChange={(e) => set(i, "credit", e.target.value)} />
                    </div>
                    <div className={s.field}>
                      <label htmlFor={`j-note-${i}`}>{say("f.note")}</label>
                      <input id={`j-note-${i}`} className={s.input}
                        value={r.note}
                        onChange={(e) => set(i, "note", e.target.value)} />
                    </div>
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      disabled={rows.length <= 2} onClick={() =>
                        setRows(rows.filter((_, j) => j !== i))}>
                      {say("f.remove", { n: i + 1 })}</button>
                  </div>
                ))}
                <div className={s.acts}>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => setRows([...rows, BLANK])}>
                    {say("f.add")}</button>
                </div>
              </div>
            </div>
          </Card>
          <Card as="div" pad="md">
            <div className={jp.stack}>
              <dl className={s.sums} aria-live="polite">
                <div><dt>{say("f.totalDr")}</dt>
                  <dd><Money value={fils(dr)} size="md" tween={false} /></dd>
                </div>
                <div><dt>{say("f.totalCr")}</dt>
                  <dd><Money value={fils(cr)} size="md" tween={false} /></dd>
                </div>
                <div><dt>{say("f.diff")}</dt>
                  <dd><Money value={fils(abs(dr - cr))} size="md"
                    tween={false} /></dd></div>
              </dl>
              <p className={s.note} role="status">
                {!bad && dr === cr && dr > 0n ? say("f.balanced")
                  : say("f.unbalanced")}</p>
              <WhyLine why={memo === "" && reason === "" ? null : why}
                say={say} />
              <div className={s.acts}>
                <button type="submit" className={`${b.btn} ${b.primary}`}
                  disabled={why !== null}>{say("f.send")}</button>
              </div>
            </div>
          </Card>
        </form>
      )}
      <PageFoot />
    </Page>
  );
}
