import { fils, type Fils } from "@payroll/engine";
import { useState } from "react";
import type { ProFeeKind } from "../demo/data/pro-types";
import { useDemo } from "../demo/state";
import { parseAmountInput } from "../i18n/amount-input";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import b from "../ui/button.module.css";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { portalHash, type CaseView } from "./model";
import s from "./pro.module.css";
import { PageHeader } from "../ui/templates/PageHeader";
import { useProWords } from "./words";

const zero = (): Record<ProFeeKind, string> => ({ government: "",
  service: "", typing: "" });

/**
 * The second link (`#/pro/<token>-inv`): the PRO shares the invoice once
 * the work is done. It shows this one case's figures only: the quoted
 * total, what was paid and the invoices. A different total or a
 * duplicate is flagged for HR and never blocks the PRO.
 */
export function InvoicePortal(p: { c: CaseView; token: string }) {
  const { data, state, dispatch } = useDemo();
  const hidden = amountsHidden(state);
  const toast = useToast();
  const say = useProWords();
  const { lang } = useLocale();
  const c = p.c;
  const m = c.money;
  const [fees, setFees] = useState(zero());
  const [what, setWhat] = useState("");
  const [file, setFile] = useState<{ name: string; size: string } | null>(
    null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const parsed = data.pro.feeKinds.map((k) => {
    try {
      return fees[k].trim() === "" ? fils(0n) : parseAmountInput(fees[k]);
    } catch {
      return null;
    }
  });
  const bad = parsed.some((x) => x === null);
  const total = fils(bad ? 0n : parsed.reduce<bigint>((n, x) =>
    n + (x ?? 0n), 0n));
  const invoices = c.quotes.filter((q) => q.kind === "invoice");
  const paid: Fils | null = m.payable?.state === "paid"
    ? fils(BigInt(m.payable.total)) : null;
  const part = (k: ProFeeKind): Fils =>
    parsed[data.pro.feeKinds.indexOf(k)] ?? fils(0n);
  const send = (): void => {
    if (bad) return setError(say("p.err.fee"));
    if (total <= 0n || what.trim() === "") return setError(say("p.inv.err"));
    if (file === null) return setError(say("p.err.file"));
    setError("");
    dispatch({ type: "pro-quote", quote: { caseId: c.case.id,
      kind: "invoice", days: null, total, description: what.trim(),
      fees: { government: part("government"), service: part("service"),
        typing: part("typing") }, validUntil: data.expiry.asOf,
      fileName: file.name, fileSize: file.size, who: c.case.pro.name,
      on: data.expiry.asOf } });
    setFees(zero());
    setWhat("");
    setFile(null);
    setSent(true);
    toast.show(say("p.inv.sent"));
  };
  const flags = (m.match?.flags ?? []).filter((f) => f !== "not-paid" ||
    paid === null);
  return (
    <>
      <Card informational className={s.block}>
        <span className={s.meta}>{c.case.ref} · {c.case.pro.name}</span>
        <PageHeader crumbs={[{ label: say("pp.desk") }]}
          title={say("p.inv.title")}
          state={{ word: say(c.closed ? "pp.st.closed" : "pp.st.open"),
            tone: c.closed ? "success" : "neutral" }} />
        <p className={s.line}>{say("p.onlyCase")}</p>
        <a className={`${b.btn} ${b.secondary}`}
          href={portalHash(p.token)}>{say("p.inv.back")}</a>
      </Card>
      <Card as="section" informational className={s.section}
        ariaLabel={say("p.inv.quoted")}>
        <SectionHeader title={say("p.inv.quoted")} />
        {m.accepted === null ? <p className={s.meta}>{say("p.inv.locked")}
        </p> : (
          <dl className={s.kv}>
            <dt>{say("inv.quoted")}</dt>
            <dd><Money value={m.accepted.total} /></dd>
            <dt>{say("p.inv.paid")}</dt>
            <dd>{paid === null ? say("p.inv.noPay")
              : <Money value={paid} />}</dd>
            {m.payment !== null && (
              <>
                <dt>{say("pay.how")}</dt>
                <dd>{say("p.paid", { day: dayText(m.payment.on, lang),
                  how: m.payment.method === "cheque"
                    ? say("pay.byCheque", { no: m.payment.chequeNo })
                    : say("pay.byTransfer") })}</dd>
              </>
            )}
          </dl>
        )}
      </Card>
      <Card as="section" informational className={s.section}
        ariaLabel={say("p.inv.shown")}>
        <SectionHeader title={say("p.inv.shown")} />
        {invoices.length === 0 && <p className={s.meta}>
          {say("p.inv.none")}</p>}
        <ul className={s.list}>
          {invoices.map((q) => (
            <li key={q.id}>
              <span><Money value={q.total} /> · {q.fileName}
                {" "}({q.fileSize})</span>
              <span className={s.chip}>{dayText(q.on, lang)}</span>
            </li>
          ))}
        </ul>
        {m.invoice !== null && (sent || invoices.length > 0) && (
          <div role="status">
            {sent && <p className={s.line}>{say("p.inv.sent")}</p>}
            {flags.length === 0 ? <p className={s.meta}>
              {say("p.inv.matched")}</p> : (
              <ul className={s.list}>
                {flags.map((f) => (
                  <li key={f}><span className={s.flag}>
                    {say("p.inv.flagged", {
                      what: say(`inv.f.${f}` as "inv.f.duplicate") })}
                  </span></li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>
      {!c.closed && (
        <Card as="section" className={s.section}
          ariaLabel={say("p.inv.title")}>
          <SectionHeader title={say("p.inv.title")} />
          {!m.invoiceReady ? <p className={s.meta}>{say("p.inv.locked")}
          </p> : invoices.some((q) => q.decision === null) ? (
            <p className={s.meta} role="status">{say("p.inv.waiting")}</p>
          ) : (
            <div className={s.stack}>
              <p className={s.meta}>{say("p.inv.intro")}</p>
              <div className={s.fees}>
                {data.pro.feeKinds.map((k) => (
                  <div className={s.field} key={k}>
                    <label htmlFor={`ifee-${k}`}>{data.pro.feeWord[k]}
                      {" "}(AED)</label>
                    <input id={`ifee-${k}`} inputMode="decimal"
                      dir="ltr"
                      value={fees[k]} onChange={(e) =>
                        setFees({ ...fees, [k]: e.target.value })} />
                  </div>
                ))}
              </div>
              <p className={s.line}>{say("p.inv.total")}{" "}
                {bad ? say("p.notValid") : <Money value={total} />}</p>
              <div className={s.field}>
                <label htmlFor="i-what">{say("p.inv.cover")}</label>
                <textarea id="i-what" value={what}
                  onChange={(e) => setWhat(e.target.value)} />
              </div>
              <div className={s.field}>
                <label htmlFor="i-file">{say("p.inv.file")}</label>
                <input id="i-file" type="file" onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f !== undefined) setFile({ name: f.name,
                    size: `${Math.max(1, Math.round(f.size / 1024))} kB` });
                }} />
                <span className={s.row}>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => setFile({ name:
                      `invoice-${c.case.ref}.pdf`, size: "198 kB" })}>
                    {say("pf.sample")}</button>
                  {file !== null && <span className={s.chip}>{file.name}
                    {" "}({file.size})</span>}
                </span>
              </div>
              {error !== "" && <p role="alert" className={s.flag}>
                {error}</p>}
              <span className={s.row}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={send}>{say("p.inv.send")}</button>
              </span>
            </div>
          )}
        </Card>
      )}
      <Card informational pad="sm">
        <p className={s.meta}>{data.pro.note}</p>
      </Card>
    </>
  );
}
