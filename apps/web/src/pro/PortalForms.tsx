import { addDays, fils, type Fils } from "@payroll/engine";
import { useState } from "react";
import type {
  ProAskKind,
  ProFeeKind,
  RequiredDoc,
} from "../demo/data/pro-types";
import { useDemo } from "../demo/state";
import { formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { parseAmountInput } from "../i18n/amount-input";
import b from "../ui/button.module.css";
import { amountsHidden, MONEY_MASK, useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import type { CaseView } from "./model";
import s from "./pro.module.css";
import { theEmployer } from "../tenant/say";
import { useProWords } from "./words";

const ASKS: ProAskKind[] = ["missing-document", "authorisation-letter",
  "payment-advance"];

/** Ask the client for something: a typed choice, not a free email. */
export function RequestForm(p: { c: CaseView; docs: RequiredDoc[] }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const say = useProWords();
  const [kind, setKind] = useState<ProAskKind>("missing-document");
  const [doc, setDoc] = useState(p.docs[0]?.label ?? "");
  const [note, setNote] = useState("");
  const send = (): void => {
    const what = kind === "missing-document" ? doc
      : kind === "authorisation-letter" ? say("pf.forRef", {
        ref: p.c.case.ref }) : say("pf.advance");
    const detail = note.trim() === "" ? what : `${what}. ${note.trim()}`;
    dispatch({ type: "pro-ask", ask: { caseId: p.c.case.id, kind,
      detail, who: p.c.case.pro.name, on: data.expiry.asOf } });
    setNote("");
    toast.show(say("pf.reqSent", { who: theEmployer() }));
  };
  return (
    <div className={s.stack}>
      <div className={s.field}>
        <label htmlFor="ask-kind">{say("pf.need")}</label>
        <select id="ask-kind" value={kind}
          onChange={(e) => setKind(e.target.value as ProAskKind)}>
          {ASKS.map((k) => (
            <option key={k} value={k}>{data.pro.askWord[k]}</option>
          ))}
        </select>
      </div>
      {kind === "missing-document" && (
        <div className={s.field}>
          <label htmlFor="ask-doc">{say("pf.which")}</label>
          <select id="ask-doc" value={doc}
            onChange={(e) => setDoc(e.target.value)}>
            {p.docs.map((x) => (
              <option key={x.id} value={x.label}>{x.label}</option>
            ))}
          </select>
        </div>
      )}
      <div className={s.field}>
        <label htmlFor="ask-note">{say("pf.note")}</label>
        <textarea id="ask-note" value={note}
          onChange={(e) => setNote(e.target.value)} />
      </div>
      <span className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={send}>{say("pf.sendReq")}</button>
      </span>
    </div>
  );
}

const zero = (): Record<ProFeeKind, string> => ({ government: "",
  service: "", typing: "" });

/** Attach the quotation: days, fees, validity and a file. The invoice
 * comes later on the second link (InvoicePortal). */
export function QuoteForm(p: { c: CaseView }) {
  const { data, state, dispatch } = useDemo();
  const hidden = amountsHidden(state);
  const mask = useMaskText();
  const toast = useToast();
  const say = useProWords();
  const { t } = useLocale();
  const [days, setDays] = useState("");
  const [fees, setFees] = useState(zero());
  const [what, setWhat] = useState("");
  const [until, setUntil] = useState(addDays(data.expiry.asOf, 30));
  const [file, setFile] = useState<{ name: string; size: string } | null>(
    null);
  const [error, setError] = useState("");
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
  const sample = `quotation-${p.c.case.ref}.pdf`;
  const dayN = /^\d+$/.test(days.trim()) ? Number(days.trim()) : 0;
  const send = (): void => {
    if (bad) return setError(t("swProMeDocs.proFormFeeErr"));
    if (total <= 0n) return setError(say("p.err.addFee"));
    if (what.trim() === "") return setError(say("p.err.describe"));
    if (dayN < 1 || dayN > 365) return setError(say("p.daysErr"));
    if (file === null) return setError(say("p.err.file"));
    setError("");
    const part = (k: ProFeeKind): Fils => {
      const i = data.pro.feeKinds.indexOf(k);
      return parsed[i] ?? fils(0n);
    };
    dispatch({ type: "pro-quote", quote: { caseId: p.c.case.id,
      kind: "quotation", days: dayN,
      fees: { government: part("government"), service: part("service"),
        typing: part("typing") }, total, description: what.trim(),
      validUntil: until, fileName: file.name, fileSize: file.size,
      who: p.c.case.pro.name, on: data.expiry.asOf } });
    setFees(zero());
    setWhat("");
    setFile(null);
    setDays("");
    toast.show(say("pf.quoteSent", { who: theEmployer() }));
  };
  return (
    <div className={s.stack}>
      <div className={s.field}>
        <label htmlFor="q-days">{say("p.days")}</label>
        <input id="q-days" inputMode="numeric" value={days}
          onChange={(e) => setDays(e.target.value)} />
        <span className={s.meta}>{say("p.daysHelp")}</span>
      </div>
      <div className={s.fees}>
        {data.pro.feeKinds.map((k) => (
          <div className={s.field} key={k}>
            <label htmlFor={`fee-${k}`}>{data.pro.feeWord[k]} (AED)</label>
            <input id={`fee-${k}`} inputMode="decimal" dir="ltr"
              value={hidden ? MONEY_MASK : fees[k]} readOnly={hidden}
              onChange={(e) => setFees({ ...fees, [k]: e.target.value })} />
          </div>
        ))}
      </div>
      <p className={s.line}>{bad ? t("swProMeDocs.proFormTotalBad")
        : t("swProMeDocs.proFormTotal",
          { amount: mask(formatMoney(total, "en")) })}</p>
      <div className={s.field}>
        <label htmlFor="q-what">{say("pf.what")}</label>
        <textarea id="q-what" value={what}
          onChange={(e) => setWhat(e.target.value)} />
      </div>
      <div className={s.field}>
        <label htmlFor="q-until">{t("swProMeDocs.proValidUntil")}</label>
        <input id="q-until" type="date" value={until}
          onChange={(e) => setUntil(e.target.value)} />
      </div>
      <div className={s.field}>
        <label htmlFor="q-file">{say("pf.attach")}</label>
        <input id="q-file" type="file" onChange={(e) => {
          const f = e.target.files?.[0];
          if (f !== undefined) setFile({ name: f.name,
            size: `${Math.max(1, Math.round(f.size / 1024))} kB` });
        }} />
        <span className={s.row}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setFile({ name: sample, size: "212 kB" })}>
            {say("pf.sample")}</button>
          {file !== null && <span className={s.chip}>{file.name}
            {" "}({file.size})</span>}
        </span>
        <span className={s.meta}>{say("pf.demo")}</span>
      </div>
      {error !== "" && <p role="alert" className={s.flag}>{error}</p>}
      <span className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={send}>{say("pf.sendTo",
            { who: theEmployer() })}</button>
      </span>
    </div>
  );
}
