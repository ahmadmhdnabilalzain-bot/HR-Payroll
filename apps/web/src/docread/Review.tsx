import { addDays, fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { NotFound } from "../people/papers/Outside";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { acceptedQuote, invoiceReady } from "../demo/pro-state";
import { caseHref } from "../pro/model";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { MONEY_MASK } from "../ui/mask";
import { canOpen, targetsFor } from "./access";
import { findFine, findRow, proFees, sizeText } from "./apply";
import {
  CLASS_WORD, classMismatch, fieldName, findings, TARGET_WORD,
} from "./checks";
import { prepareRefusal, valuesOf, type Draft, type Reading }
  from "./docread-state";
import { blocks, duplicateOf } from "./duplicate";
import { isMoneyKey } from "./mask";
import { PagePane } from "./PagePane";
import { parseFils } from "./money";
import { demoSupplierCheck } from "./supplier";
import { CANNOT_READ, DEMO_STATEMENT, type DocClass, type FieldKey,
  type Mark, type ReadField, type Target } from "./types";
import { useDocread } from "./useDocread";
import s from "./docread.module.css";

const KEYS: Record<DocClass, FieldKey[]> = {
  invoice: ["supplier", "trn", "address", "number", "issueDate", "dueDate",
    "po", "currency", "subtotal", "vat", "total", "iban"],
  receipt: ["supplier", "trn", "number", "issueDate", "currency",
    "subtotal", "vat", "total"],
  quotation: ["supplier", "trn", "address", "number", "issueDate",
    "currency", "subtotal", "vat", "total"],
  "fine-notice": ["noticeNumber", "plate", "offenceDate", "place", "amount",
    "supplier"],
  "identity-document": ["holder", "docType", "idNumber", "idIssued",
    "idExpires"],
  unknown: ["supplier", "number", "issueDate", "total"],
};

const EXPECT: Record<Target, DocClass> = { expense: "receipt",
  payable: "invoice", "pro-quote": "quotation", fine: "fine-notice",
  "it-cost": "invoice", "employee-doc": "identity-document" };

const LABEL: Record<FieldKey, MessageKey> = {
  supplier: "swRecon.fldSupplier", trn: "swRecon.fldTrn",
  address: "swRecon.fldAddress", number: "swRecon.fldInvoiceNumber",
  issueDate: "swRecon.fldDate", dueDate: "swRecon.fldDueDate",
  currency: "swRecon.fldCurrency", subtotal: "swRecon.fldSubtotal",
  vat: "swRecon.fldVat", total: "swRecon.fldTotal",
  iban: "swRecon.fldIban", po: "swRecon.fldPo",
  noticeNumber: "swRecon.fldNoticeNumber", plate: "swRecon.fldPlate",
  place: "swRecon.fldPlace", offenceDate: "swRecon.fldOffenceDate",
  amount: "swRecon.fldAmount", holder: "swRecon.fldName",
  docType: "swRecon.fldDocument", idNumber: "swRecon.fldNumber",
  idIssued: "swRecon.fldIssued", idExpires: "swRecon.fldExpiry",
};

const WORD: Record<Mark, MessageKey> = { sure: "swRecon.markSure",
  check: "swRecon.markCheck", unsure: "swRecon.markUnsure" };
const RANK: Record<Mark, number> = { unsure: 0, check: 1, sure: 2 };

export function MarkDot(p: { mark: Mark | "corrected" }) {
  return <span className={s.mark} data-mark={p.mark} aria-hidden="true" />;
}

export function Review(p: { id: string }) {
  const { t } = useLocale();
  const dr = useDocread();
  const { state, data, me, seat, canSee, dispatch } = dr;
  const r = state.readings.find((x) => x.id === p.id);
  const [focus, setFocus] = useState<FieldKey | null>(null);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState<string>("");
  const back = { label: t("swRecon.listTitle"), href: "#/docread" };
  if (r === undefined) {
    return <NotFound what="reading" back={back.label} href={back.href} />;
  }
  // Only those who may open a reading see it (identity papers: the
  // person who attached them, HR and the General manager).
  if (!canOpen(seat, r.target, r.by, me) || r.status === "removed") {
    return <NotFound what="reading" back={back.label} href={back.href} />;
  }
  return <Body r={r} focus={focus} setFocus={setFocus} error={error}
    setError={setError} subject={subject} setSubject={setSubject}
    dr={dr} dispatch={dispatch} data={data} state={state} canSee={canSee}
    me={me} />;
}

function Body(p: { r: Reading; focus: FieldKey | null;
  setFocus: (k: FieldKey | null) => void; error: string;
  setError: (e: string) => void; subject: string;
  setSubject: (x: string) => void;
  dr: ReturnType<typeof useDocread>;
  dispatch: ReturnType<typeof useDocread>["dispatch"];
  data: ReturnType<typeof useDocread>["data"];
  state: ReturnType<typeof useDocread>["state"]; canSee: boolean;
  me: string }) {
  const { t } = useLocale();
  const { r, state, data, dispatch, canSee, me } = p;
  const res = r.result;
  const values = valuesOf(r);
  const docClass: DocClass = res.ok ? res.docClass : EXPECT[r.target];
  const lines = res.ok ? res.lines : [];
  const readFields = res.ok ? res.fields : [];
  const dup = useMemo(() => duplicateOf({ id: r.id, hash: r.hash,
    values, live: true }, state.readings.filter((x) => x.id !== r.id &&
    x.status !== "removed").map((x) => ({ id: x.id, hash: x.hash,
    values: valuesOf(x), live: true }))), [state.readings, r, values]);
  const keys = KEYS[docClass];
  const byKey = new Map<FieldKey, ReadField>(readFields.map((f) =>
    [f.key, f]));
  const rows = keys.map((k) => {
    const f = byKey.get(k);
    const edited = r.edits[k] !== undefined;
    const mark: Mark | "corrected" = edited ? "corrected"
      : f === undefined ? "unsure" : f.confidence;
    return { k, f, mark, rank: edited ? 3 : f === undefined ? -1
      : RANK[f.confidence] };
  }).sort((a, b) => a.rank - b.rank);
  const finds = findings(docClass, values, lines);
  const mismatch = classMismatch(r.target, res.ok ? res.docClass
    : "unknown");
  const supplier = demoSupplierCheck.verify({ name: values.supplier ?? "",
    trn: values.trn ?? "", address: values.address ?? "" });
  const editable = r.status === "review" && r.by === me;
  const allowed = targetsFor(p.dr.seat);
  const needsSubject = r.target === "pro-quote" || r.target === "it-cost";
  const cases = state.proCases.map((c) => ({ id: c.id, label: c.ref }));
  const asks = state.catAsks.filter((a) => a.type.startsWith("it-")).map(
    (a) => ({ id: a.id, label: `${a.name}, ${data.people.person(
      a.employeeId)?.name.en ?? ""}` }));
  const subjects = r.target === "pro-quote" ? cases : asks;
  const chosen = r.subject ?? (p.subject === "" ? null : p.subject);
  const blocked = prepareRefusal(state, r);

  const prepare = (): void => {
    p.setError("");
    if (blocked !== null) return p.setError(blocked);
    if (needsSubject && chosen === null) return p.setError(
      r.target === "pro-quote" ? t("swRecon.errChoosePro") :
        t("swRecon.errChooseIt"));
    if ((r.target === "payable" || r.target === "it-cost") &&
      (values.supplier ?? "") === "") return p.setError(
      t("swRecon.errSupplier"));
    const itNoFigures = r.target === "it-cost" && p.dr.seat.role === "it";
    if ((r.target === "payable" || r.target === "it-cost" ||
      r.target === "expense") && !itNoFigures &&
      parseFils(values.total ?? "") === null) {
      return p.setError(t("swRecon.errTotal"));
    }
    if (r.target === "employee-doc") {
      if (findRow(data.expiry.feed(), values) === null) return p.setError(
        t("swRecon.errNoPaper"));
      const mine = data.people.person(me)?.name.en ?? "";
      if (p.dr.seat.role !== "hr" && (values.holder ?? "")
        .toLowerCase() !== mine.toLowerCase()) return p.setError(
        t("swRecon.errOwnOnly"));
    }
    const draft: Draft = { id: `dd-${r.id}`, readingId: r.id,
      target: r.target, subject: chosen, values, lines, state: "draft",
      by: me, role: r.role, on: p.dr.on, decidedBy: null,
      decidedOn: null, reason: "", ref: null };
    if (r.target === "fine") {
      draft.ref = findFine(data.fleet.fines, values)?.id ?? null;
    }
    if (r.target === "employee-doc") {
      draft.ref = findRow(data.expiry.feed(), values)?.id ?? null;
    }
    if (r.target === "pro-quote") {
      const c = state.proCases.find((x) => x.id === chosen);
      const fees = proFees(lines, values.subtotal ?? "");
      if (c === undefined || fees === null) return p.setError(
        t("swRecon.errFees"));
      if (state.proQuotes.some((x) => x.caseId === c.id &&
        state.proDecisions[x.id] === undefined)) return p.setError(
        t("swRecon.errQuoteWaiting"));
      const total = fees.government + fees.service + fees.typing;
      if (state.proMoves.some((m) => m.caseId === c.id &&
        m.step === "closed")) return p.setError(
        t("swRecon.errCaseClosed"));
      if (total <= 0n) return p.setError(t("swRecon.errNoFees"));
      const asInvoice = !(res.ok && res.docClass === "quotation");
      if (asInvoice ? !invoiceReady(state, c.id)
        : acceptedQuote(state, c.id) !== undefined) return p.setError(
        asInvoice ? t("swW2D.revErrInvoiceNotReady")
          : t("swW2D.revErrQuoteAccepted"));
      dispatch({ type: "docread-prepare", draft });
      dispatch({ type: "pro-quote", quote: { caseId: c.id,
        kind: asInvoice ? "invoice" : "quotation", days: null,
        fees: { government: fils(fees.government),
          service: fils(fees.service), typing: fils(fees.typing) },
        total: fils(total), description: `From document ` +
          `${values.number ?? ""}: net of VAT, ` +
          `VAT as printed ${values.vat ?? "not read"}, attached by HR`
          .replace("  ", " "),
        validUntil: addDays(p.dr.on, 30), fileName: r.fileName,
        fileSize: sizeText(r.size), who: data.people.person(me)?.name.en ??
          "HR", on: p.dr.on } });
      dispatch({ type: "docread-handover", draftId: draft.id,
        ref: `pq-${state.nextPro}` });
      location.hash = caseHref(c.id);
      return;
    }
    dispatch({ type: "docread-prepare", draft });
    location.hash = r.target === "expense" ? "#/me/expenses"
      : "#/docread";
  };

  return (
    <div className={s.wrap}>
      <p className={s.crumb}>
        <a href="#/docread">{t("swRecon.listTitle")}</a></p>
      <h1 className={s.h1}>{r.fileName}</h1>
      <p className={s.muted}>
        {res.ok ? t("swRecon.revReadAs", { cls: CLASS_WORD[res.docClass],
          basis: res.classBasis })
          : res.message.includes(CANNOT_READ) ? res.message : CANNOT_READ}
        {" "}{t("swRecon.revFile", { size: sizeText(r.size),
          hash: r.hash.slice(0, 12) })}
      </p>
      <p className={s.honest}>{DEMO_STATEMENT}</p>
      {res.ok && res.notes.map((n) => <p key={n} className={s.muted}>
        {n}</p>)}
      {r.status === "removed" && <p className={s.note}>
        {t("swRecon.revRemoved")}</p>}
      {r.status === "drafted" && <p className={s.note}>
        {t("swRecon.revDrafted")}{" "}
        <a href="#/docread">{t("swRecon.revOpenList")}</a>.
      </p>}
      {r.status === "review" && (
      <div className={s.split}>
        {res.ok && res.pages.length > 0 ? (
          <PagePane pages={res.pages} fields={readFields.filter((f) =>
            f.region !== null).map((f) => r.edits[f.key] === undefined ? f
            : f)} focus={p.focus} canSee={canSee}
          onPick={(k) => p.setFocus(k)} />
        ) : (
          <Card pad="sm" informational className={s.pane}>
            <p className={s.muted}>
              {t("swRecon.revNoPage")}</p></Card>
        )}
        <div className={s.side}>
          <Card as="section" labelledBy="rev-details" pad="md" container>
            <SectionHeader level={2} id="rev-details"
              title={t("swRecon.revDetails")} />
            <p className={s.muted}>{t("swRecon.revDetailsLede")}</p>
            <ul className={s.fields}>
              {rows.map(({ k, f, mark }) => {
                const money = isMoneyKey(k);
                const hidden = money && !canSee;
                const label = k === "supplier" && docClass === "fine-notice"
                  ? t("swRecon.fldIssuedBy") : t(LABEL[k]);
                const id = `f-${k}`;
                return (
                  <li key={k} className={s.field} data-focus={p.focus === k}>
                    <label htmlFor={id}>{label}</label>
                    <input id={id} type="text" disabled={!editable || hidden}
                      value={hidden ? MONEY_MASK : values[k] ?? ""}
                      onFocus={() => p.setFocus(k)}
                      onChange={(e) => dispatch({ type: "docread-edit",
                        id: r.id, by: me, key: k, value: e.target.value })} />
                    <span className={s.markRow}>
                      <MarkDot mark={mark} />
                      <span>{mark === "corrected" ? t("swRecon.markCorrected")
                        : f === undefined ? t("swRecon.markNotFound")
                          : t(WORD[mark])}</span>
                    </span>
                    {f !== undefined && mark !== "corrected" && (
                      <small className={s.basis}>{f.basis}</small>)}
                  </li>
                );
              })}
            </ul>
          </Card>
          {lines.length > 0 && (
            <Card as="section" labelledBy="rev-lines" pad="md" informational>
              <SectionHeader level={2} id="rev-lines"
                title={t("swRecon.revLines")} />
              <ul className={s.lines}>
                {lines.map((l, i) => (
                  <li key={i}><span>{l.description}</span>
                    <span>{l.qty === "" ? "" : `${l.qty} ×`}</span>
                    <span>{canSee ? l.amount : MONEY_MASK}</span></li>))}
              </ul>
            </Card>
          )}
          <Card as="section" labelledBy="rev-checks" pad="md" container>
            <SectionHeader level={2} id="rev-checks"
              title={t("swRecon.revChecks")} />
            <ul className={s.checks}>
              {finds.length === 0 && mismatch === null && dup === null &&
                <li>{t("swRecon.revNothingFlag")}</li>}
              {finds.map((f) => <li key={f.id}>{canSee ? f.text
                : f.text.replace(/\d[\d,]*\.\d{2}/g, MONEY_MASK)}</li>)}
              {mismatch !== null && <li>{mismatch}</li>}
              {dup !== null && <li><strong>{dup.level === "near"
                ? t("swRecon.revNearMatch")
                : t("swRecon.revDuplicate")}.</strong> {dup.text}{" "}
              <a href={`#/docread/r/${dup.of}`}>{t("swRecon.revOpenIt")}</a>
              </li>}
            </ul>
            {blocks(dup) && (
              <div className={s.fieldRow}>
                <label htmlFor="dup-reason">{t("swRecon.revDupReason")}</label>
                <input id="dup-reason" type="text" value={r.reason}
                  onChange={(e) => dispatch({ type: "docread-reason",
                    id: r.id, by: me, reason: e.target.value })} />
              </div>)}
          </Card>
          {(docClass === "invoice" || docClass === "quotation") && (
            <Card as="section" labelledBy="rev-supplier" pad="md" informational>
              <SectionHeader level={2} id="rev-supplier"
                title={t("swRecon.revSupplierVerify")} />
              <ul className={s.checks}>
                {supplier.map((i) => <li key={i.id}>
                  <strong>{i.label}.</strong> {i.note}</li>)}
              </ul>
            </Card>
          )}
          <Card as="section" labelledBy="rev-where" pad="md" container>
            <SectionHeader level={2} id="rev-where"
              title={t("swRecon.revWhere")} />
            <div className={s.fieldRow}>
              <label htmlFor="target">{t("swRecon.revTarget")}</label>
              <select id="target" value={r.target} onChange={(e) => {
                p.setSubject("");
                dispatch({ type: "docread-target", id: r.id, by: me,
                  target: e.target.value as Target, subject: null });
              }}>
                {allowed.map((x) => <option key={x} value={x}>
                  {TARGET_WORD[x]}</option>)}
              </select>
            </div>
            {needsSubject && (
              <div className={s.fieldRow}>
                <label htmlFor="subject">{r.target === "pro-quote"
                  ? t("swRecon.revProCase") : t("swRecon.revItRequest")}</label>
                <select id="subject" value={chosen ?? ""}
                  onChange={(e) => {
                    p.setSubject(e.target.value);
                    dispatch({ type: "docread-target", id: r.id, by: me,
                      target: r.target, subject: e.target.value === ""
                        ? null : e.target.value });
                  }}>
                  <option value="">{t("swRecon.revChoose")}</option>
                  {subjects.map((x) => <option key={x.id} value={x.id}>
                    {x.label}</option>)}
                </select>
              </div>)}
          </Card>
          {p.error !== "" && <p className={s.error} role="alert">
            {p.error}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={prepare}>{t("swRecon.revPrepare")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                dispatch({ type: "docread-remove", id: r.id, by: me });
                location.hash = "#/docread";
              }}>{t("swRecon.revRemove")}</button>
          </div>
          <p className={s.muted}>{t("swRecon.revDraftNote")}</p>
        </div>
      </div>)}
    </div>
  );
}
