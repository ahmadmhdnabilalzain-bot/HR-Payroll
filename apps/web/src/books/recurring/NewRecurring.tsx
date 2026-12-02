import {
  fils,
  ledgerFils,
  recurAddMonths,
  recurProblem,
  type RecurDayRule,
  type RecurFrequency,
  type RecurTemplate,
} from "@payroll/engine";
import { useState } from "react";
import { hrefOf, navigate } from "../../demo/route";
import { parseAmountInput } from "../../i18n/amount-input";
import { accountsFor } from "../../ledger/accounts";
import { abs, useAcct } from "../../ledger/bits";
import { whyUnbalanced, type DraftLine } from "../../ledger/state";
import { useSay as useLedgerSay, whyWord } from "../../ledger/words";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { PageFoot, PageHead } from "../../ui/templates";
import tpl from "../../ui/templates/templates.module.css";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { useBooks } from "../api";
import { recurStates, whyNotRecurring } from "./rules";
import { useSay, whyKey } from "./words";
import css from "./recurring-page.module.css";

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

/** The form for a recurring journal: the ledger's line editor, a balance
 * check as you type, and when the lines repeat. */
export function NewRecurring() {
  const books = useBooks();
  const { api } = books;
  const say = useSay();
  const lsay = useLedgerSay();
  const acct = useAcct();
  const toast = useToast();
  const [name, setName] = useState("");
  const [memo, setMemo] = useState("");
  const [reason, setReason] = useState("");
  const [frequency, setFrequency] = useState<RecurFrequency>("monthly");
  const [start, setStart] = useState(api.today.slice(0, 7));
  const [end, setEnd] = useState("");
  const [last, setLast] = useState(true);
  const [day, setDay] = useState("1");
  const [rows, setRows] = useState<Row[]>([BLANK, BLANK]);
  const parsed = rows.map((r) => [amount(r.debit), amount(r.credit)] as
    const);
  const bad = parsed.some(([d, c]) => d === null || c === null);
  const lines: DraftLine[] = bad ? [] : rows.map((r, i) => ({
    account: r.account, debit: ledgerFils(parsed[i]![0]!),
    credit: ledgerFils(parsed[i]![1]!), note: r.note }));
  const dr = lines.reduce((n, l) => n + l.debit, 0n);
  const cr = lines.reduce((n, l) => n + l.credit, 0n);
  const n = recurStates(books.log).length + 1;
  const template: RecurTemplate = { id: `rt-${n}`, name: name.trim(),
    lines, memo: memo.trim(), reason: reason.trim(), frequency, start,
    end: end === "" ? null : end,
    dayRule: (last ? "last" : Number(day)) as RecurDayRule };
  const mayAct = api.canAct;
  const code: string | null = !mayAct ? "rec-no-seat" : bad
    ? "bad-amount" : whyNotRecurring(books.log, { kind: "recurring-save",
      template, by: api.me, on: api.today });
  const ledgerWhy = bad || recurProblem(template) !== "unbalanced" ? null
    : whyUnbalanced(lines);
  const shown = code === null ? null : ledgerWhy !== null
    ? lsay(whyWord(ledgerWhy)) : code === "bad-amount"
      ? lsay(whyWord("bad-amount")) : code === "rec-no-seat" ? say("onlySeat")
        : whyKey(code) === null ? code : say(whyKey(code)!);
  const set = (i: number, k: keyof Row, v: string): void =>
    setRows(rows.map((r, j) => j === i ? { ...r, [k]: v } : r));
  const dirty = name !== "" || memo !== "" || reason !== "";
  return (
    <div className={tpl.page}>
      <PageHead title={say("f.title")} lede={say("f.lede")}
        crumbs={[{ label: say("crumb"),
          href: hrefOf("books", "recurring") }]} />
      <Card pad="md" container>
        <form className={css.form} onSubmit={(e) => {
          e.preventDefault();
          if (code !== null) return;
          books.add({ kind: "recurring-save", template });
          toast.show(say("saved"));
          navigate("books", "recurring");
        }}>
          <div className={css.field}>
            <label htmlFor="r-name">{say("f.name")}</label>
            <input id="r-name" type="text" className={css.input} value={name}
              onChange={(e) => setName(e.target.value)} />
          </div>
          <div className={css.field}>
            <label htmlFor="r-memo">{say("f.memo")}</label>
            <input id="r-memo" type="text" className={css.input} value={memo}
              onChange={(e) => setMemo(e.target.value)} />
          </div>
          <div className={css.field}>
            <label htmlFor="r-reason">{say("f.reason")}</label>
            <textarea id="r-reason" className={css.area} value={reason}
              onChange={(e) => setReason(e.target.value)} />
          </div>
          <div className={css.field}>
            <label htmlFor="r-freq">{say("f.frequency")}</label>
            <select id="r-freq" className={css.select} value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurFrequency)}>
              {(["monthly", "quarterly", "yearly"] as const).map((f) => (
                <option key={f} value={f}>{say(`freq.${f}`)}</option>))}
            </select>
          </div>
          <div className={css.field}>
            <label htmlFor="r-start">{say("f.start")}</label>
            <input id="r-start" type="month" className={css.input} value={start}
              onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className={css.field}>
            <label htmlFor="r-end">{say("f.end")}</label>
            <input id="r-end" type="month" className={css.input} value={end}
              min={recurAddMonths(start === "" ? api.today.slice(0, 7) : start,
                0)}
              onChange={(e) => setEnd(e.target.value)} />
          </div>
          <div className={css.field}>
            <label htmlFor="r-rule">{say("f.dayRule")}</label>
            <select id="r-rule" className={css.select}
              value={last ? "last" : "day"}
              onChange={(e) => setLast(e.target.value === "last")}>
              <option value="last">{say("f.dayLast")}</option>
              <option value="day">{say("f.dayN")}</option>
            </select>
          </div>
          {!last && (
            <div className={css.field}>
              <label htmlFor="r-day">{say("f.dayNum")}</label>
              <input id="r-day" inputMode="numeric"
                className={`${css.input} ${css.num}`} value={day}
                onChange={(e) => setDay(e.target.value)} />
            </div>)}
          <h2 className={css.h2}>{say("f.lines")}</h2>
          <div className={css.lines}>
            {rows.map((r, i) => (
              <div key={i} className={css.lineRow}>
                <div className={css.field}>
                  <label htmlFor={`r-acct-${i}`}>{say("f.account")}</label>
                  <select id={`r-acct-${i}`} className={css.select}
                    value={r.account}
                    onChange={(e) => set(i, "account", e.target.value)}>
                    <option value="">{say("f.pick")}</option>
                    {accountsFor(api.mode).map((a) => (
                      <option key={a.code} value={a.code}>
                        {acct(a.code)}</option>))}
                  </select>
                </div>
                <div className={css.field}>
                  <label htmlFor={`r-dr-${i}`}>{say("f.debit")}</label>
                  <input id={`r-dr-${i}`} inputMode="decimal"
                    className={`${css.input} ${css.num}`} value={r.debit}
                    onChange={(e) => set(i, "debit", e.target.value)} />
                </div>
                <div className={css.field}>
                  <label htmlFor={`r-cr-${i}`}>{say("f.credit")}</label>
                  <input id={`r-cr-${i}`} inputMode="decimal"
                    className={`${css.input} ${css.num}`} value={r.credit}
                    onChange={(e) => set(i, "credit", e.target.value)} />
                </div>
                <div className={css.field}>
                  <label htmlFor={`r-note-${i}`}>{say("f.note")}</label>
                  <input id={`r-note-${i}`} className={css.input}
                    value={r.note}
                    onChange={(e) => set(i, "note", e.target.value)} />
                </div>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  disabled={rows.length <= 2} onClick={() =>
                    setRows(rows.filter((_, j) => j !== i))}>
                  {say("f.remove", { n: i + 1 })}</button>
              </div>
            ))}
            <div className={css.acts}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setRows([...rows, BLANK])}>
                {say("f.add")}</button>
            </div>
          </div>
          <dl className={css.sums} aria-live="polite">
            <div><dt>{say("f.totalDr")}</dt>
              <dd><Money value={fils(dr)} size="md" tween={false} /></dd></div>
            <div><dt>{say("f.totalCr")}</dt>
              <dd><Money value={fils(cr)} size="md" tween={false} /></dd></div>
            <div><dt>{say("f.diff")}</dt>
              <dd><Money value={fils(abs(dr - cr))} size="md"
                tween={false} /></dd></div>
          </dl>
          <p className={css.note} role="status">
            {!bad && dr === cr && dr > 0n ? say("f.balanced")
              : say("f.unbalanced")}</p>
          {dirty && shown !== null && (
            <p className={css.alert} role="alert">{shown}</p>)}
          <div className={css.acts}>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("books", "recurring")}>{say("f.cancel")}</a>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={code !== null}>{say("f.save")}</button>
          </div>
        </form>
      </Card>
      <PageFoot />
    </div>
  );
}
