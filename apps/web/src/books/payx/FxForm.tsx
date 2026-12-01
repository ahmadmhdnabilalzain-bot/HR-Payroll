import {
  payxConvertLines,
  payxFormatRate,
  payxParseRate,
} from "@payroll/engine";
import { useId, useState } from "react";
import { ACCOUNTS } from "../../ledger/accounts";
import { useAcct } from "../../ledger/bits";
import { tryAmt } from "../../payables/util";
import { world } from "../../payables/world";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { useBooks } from "../api";
import { Alert, useSend, Working } from "./Bits";
import { parseMinor } from "./fmt";
import { payxWorld } from "./model";
import { whyNotPayx } from "./rules";
import { useSay } from "./words";
import styles from "./payx-pages.module.css";
import s from "../../ledger/ledger.module.css";

/** The currencies offered (the client's own table; rates are typed). */
export const CURRENCIES = ["USD", "EUR", "GBP", "SAR", "INR", "PKR",
  "PHP"] as const;

interface Row { description: string; foreign: string; vat: string;
  account: string }
const BLANK: Row = { description: "", foreign: "", vat: "0.00",
  account: "" };
const EXPENSES = ACCOUNTS.filter((a) => a.type === "expense" &&
  a.profile === undefined);

/** Entry of a foreign bill, with the working shown as you type. */
export function FxForm() {
  const { api, log } = useBooks();
  const say = useSay();
  const acct = useAcct();
  const send = useSend();
  const id = useId();
  const sup = world(api.s.payables).suppliers;
  const [supplier, setSupplier] = useState("");
  const [number, setNumber] = useState("");
  const [issue, setIssue] = useState(api.today);
  const [due, setDue] = useState("");
  const [cur, setCur] = useState<string>("USD");
  const [rate, setRate] = useState("");
  const [source, setSource] = useState("");
  const [rateDate, setRateDate] = useState(api.today);
  const [rows, setRows] = useState<Row[]>([BLANK]);
  const [tried, setTried] = useState<string | null>(null);
  const r = payxParseRate(rate);
  const parsed = rows.map((x) => ({ foreign: parseMinor(x.foreign),
    vat: tryAmt(x.vat) }));
  const ok = parsed.every((x) => x.foreign !== null && x.vat !== null) &&
    r.ok;
  const conv = ok && r.ok ? payxConvertLines(rows.map((_, i) => ({
    id: `l${i}`, foreign: parsed[i]?.foreign ?? 0n })), r.rate) : null;
  const vat = parsed.reduce((a, x) => a + BigInt(x.vat ?? 0), 0n);
  const set = (i: number, k: keyof Row, v: string): void =>
    setRows(rows.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const step = (): Parameters<typeof send>[0] => ({ kind: "payx-fx-bill",
    id: `fx-${payxWorld(log).fx.length + 1}`, supplierId: supplier,
    supplierName: sup.find((x) => x.id === supplier)?.name ?? "",
    number: number.trim(), issueDate: issue, dueDate: due, currency: cur,
    rate: r.ok ? Number(r.rate) : 0, rateSource: source.trim(), rateDate,
    lines: rows.map((x, i) => ({ id: `l${i + 1}`,
      description: x.description.trim(),
      foreign: Number(parsed[i]?.foreign ?? 0n),
      vat: parsed[i]?.vat ?? 0, account: x.account })) });
  const why = ok ? whyNotPayx(log, { ...step(), by: api.me,
    on: api.today } as never) : "bad-amount";
  return (
    <Card as="section" labelledBy={id} pad="md">
      <form className={styles.form} onSubmit={(e) => {
        e.preventDefault();
        setTried(why);
        if (why === null && send(step()) === null) {
          setNumber("");
          setRows([BLANK]);
        }
      }}>
        <SectionHeader id={id} title={say("form.title")} />
        <p className={s.note}>{say("form.rateNote")}</p>
        <div className={styles.fields}>
          <div className={s.field}>
            <label htmlFor="fx-sup">{say("form.supplier")}</label>
            <select id="fx-sup" className={s.select} value={supplier}
              onChange={(e) => setSupplier(e.target.value)}>
              <option value="">{say("form.pick")}</option>
              {sup.map((x) => <option key={x.id} value={x.id}>
                {x.name}</option>)}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="fx-no">{say("form.number")}</label>
            <input id="fx-no" className={s.input} value={number}
              onChange={(e) => setNumber(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="fx-issue">{say("form.issue")}</label>
            <input id="fx-issue" type="date" className={s.input} value={issue}
              onChange={(e) => setIssue(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="fx-due">{say("form.due")}</label>
            <input id="fx-due" type="date" className={s.input} value={due}
              onChange={(e) => setDue(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="fx-cur">{say("form.currency")}</label>
            <select id="fx-cur" className={s.select} value={cur}
              onChange={(e) => setCur(e.target.value)}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="fx-rate">{say("form.rate", { cur })}</label>
            <input id="fx-rate" inputMode="decimal" dir="ltr"
              className={`${s.input} ${s.num}`} value={rate}
              onChange={(e) => setRate(e.target.value)} />
            {rate !== "" && !r.ok && (
              <span className={s.note} role="alert">{say(`why.${r.code}` as
                "why.bad-rate")}</span>)}
          </div>
          <div className={s.field}>
            <label htmlFor="fx-src">{say("form.source")}</label>
            <input id="fx-src" className={s.input} value={source}
              onChange={(e) => setSource(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="fx-rd">{say("form.rateDate")}</label>
            <input id="fx-rd" type="date" className={s.input}
              value={rateDate} onChange={(e) => setRateDate(e.target.value)} />
          </div>
        </div>
        <SectionHeader level={3} title={say("form.lines")} />
        <div className={styles.lines}>
          {rows.map((x, i) => (
            <Card key={i} variant="flat" pad="md">
              <div className={styles.fields}>
                <div className={s.field}>
                  <label htmlFor={`fx-d${i}`}>{say("form.desc")}</label>
                  <input id={`fx-d${i}`} className={s.input}
                    value={x.description}
                    onChange={(e) => set(i, "description", e.target.value)} />
                </div>
                <div className={s.field}>
                  <label htmlFor={`fx-f${i}`}>{say("form.foreign",
                    { cur })}</label>
                  <input id={`fx-f${i}`} inputMode="decimal" dir="ltr"
                    className={`${s.input} ${s.num}`} value={x.foreign}
                    onChange={(e) => set(i, "foreign", e.target.value)} />
                </div>
                <div className={s.field}>
                  <label htmlFor={`fx-v${i}`}>{say("form.vat")}</label>
                  <input id={`fx-v${i}`} inputMode="decimal" dir="ltr"
                    className={`${s.input} ${s.num}`} value={x.vat}
                    onChange={(e) => set(i, "vat", e.target.value)} />
                </div>
                <div className={s.field}>
                  <label htmlFor={`fx-a${i}`}>{say("form.account")}</label>
                  <select id={`fx-a${i}`} className={s.select}
                    value={x.account}
                    onChange={(e) => set(i, "account", e.target.value)}>
                    <option value="">{say("form.pick")}</option>
                    {EXPENSES.map((a) => <option key={a.code} value={a.code}>
                      {acct(a.code)}</option>)}
                  </select>
                </div>
              </div>
              <div className={styles.actions}>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  disabled={rows.length <= 1} onClick={() =>
                    setRows(rows.filter((_, j) => j !== i))}>
                  {say("form.remove", { n: i + 1 })}</button>
              </div>
            </Card>))}
          <div className={styles.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setRows([...rows, BLANK])}>
              {say("form.add")}</button>
          </div>
        </div>
        {conv !== null && r.ok && (
          <Working conv={conv} cur={cur} vat={vat} say={say}
            names={rows.map((x, i) => x.description.trim() || String(i + 1))}
            rate={payxFormatRate(r.rate)} />)}
        <Alert code={tried} say={say} />
        <div className={styles.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!api.canAct || api.s.role === "it"}>
            {say("form.send")}</button>
        </div>
      </form>
    </Card>
  );
}
