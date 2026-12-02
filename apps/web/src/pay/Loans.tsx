import type { Fils } from "@payroll/engine";
import { useGoesIntoText } from "../hrflags/GoesInto";
import { useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import {
  ApprovalForm,
  FilterList,
  KeyValues,
  RecordTabs,
  type FormValues,
} from "../ui/templates";
import { formatDate } from "../i18n/format";
import { dayMonth, filsOfInput, requestsOf, requestState } from "./derive";
import { usePay } from "./load";
import {
  NotFound,
  RequestPanel,
  RequestRow,
  RequestStatus,
  Status,
  useMakerChecker,
  type Tone,
} from "./parts";
import type { PayRequest } from "./pay-state";
import g from "./v2Group.module.css";
import s from "./pay.module.css";
import type { LoanStatus, LoanView, ScheduleLine } from "./types";
import { signTab } from "../people/esign/Sign";
import { Card } from "../ui/kit";

const LIST = hrefOf("pay-run", "loans");
const KIND: Record<"loan" | "advance", MessageKey> = {
  loan: "swPay.loanKindLoan", advance: "swPay.loanKindAdvance",
};
const TONE: Record<LoanStatus, Tone> = { active: "neutral",
  closed: "done", starts: "neutral" };
const SCHEDULE_WORD: Record<ScheduleLine["state"], MessageKey> = {
  taken: "swPay.loanSchedTaken", "this-run": "swPay.loanSchedThisRun",
  later: "swPay.loanSchedLater",
};
const statusWord = (t: T, l: LoanView): string => l.status === "active"
  ? t("swPay.loanRepaying") : l.status === "closed" ? t("swPay.loanRepaid")
    : t("swPay.loanStartsIn", { month: l.firstDeduction });

type Row = { key: string; loan: LoanView | null; req: PayRequest | null;
  name: string; kind: "loan" | "advance"; ref: string; balance: Fils;
  instalment: Fils | null };

function rowsOf(t: T, loans: LoanView[], reqs: PayRequest[]): Row[] {
  return [...reqs.map((r): Row => ({ key: r.id, loan: null, req: r,
    name: "", kind: r.kind === "advance" ? "advance" : "loan",
    ref: t("swPay.loanNewRequest"), balance: r.amount, instalment: null })),
  ...loans.map((l): Row => ({ key: l.ref, loan: l, req: null,
    name: l.name, kind: l.kind, ref: l.ref, balance: l.balance,
    instalment: l.instalment }))];
}

/** A row's state: a request's, or a loan's own. */
function RowState(p: { r: Row }) {
  const { t } = useLocale();
  return p.r.req !== null ? <RequestStatus r={p.r.req} />
    : <Status tone={TONE[p.r.loan!.status]}>
      {statusWord(t, p.r.loan!)}</Status>;
}

/** R30: every loan and advance, with new ones sent for a decision. */
export function Loans() {
  const { data, state, dispatch } = useDemo();
  const pay = usePay();
  const toast = useToast();
  const mc = useMakerChecker();
  const goes = useGoesIntoText();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const reqs = requestsOf(state, ["loan", "advance"]).filter((r) =>
    requestState(state, r) !== "withdrawn");
  const rows = rowsOf(t, pay.loans, reqs).map((r) => r.req === null ? r
    : { ...r, name: data.employee(r.req.employeeId).name.en });
  const submit = (v: FormValues): string | null => {
    const kind = v["kind"] === "advance" ? "advance" : "loan";
    const amount = filsOfInput(v["amount"] ?? "");
    const months = Number(v["months"]);
    const who = pay.people.find((p) => p.id === v["person"]);
    if (who === undefined) return t("swPay.corrChoosePerson");
    if (amount === null || amount <= 0n) {
      return t("swPay.loanEnterAmount");
    }
    if (!Number.isInteger(months) || months < 1) {
      return t("swPay.loanEnterMonths");
    }
    const busy = pay.loans.find((l) => l.employeeId === who.id &&
      l.status !== "closed");
    if (busy !== undefined) {
      return t("swPay.loanBusy", { name: who.name, ref: busy.ref });
    }
    dispatch({ type: "pay-request", draft: { kind, employeeId: who.id,
      amount, months, month: v["first"] ?? pay.firstMonths[0] ?? "",
      effective: null, reason: (v["reason"] ?? "").trim(),
      requestedOn: mc.today, makerId: mc.makerId,
      checkerId: mc.checkerId } });
    const id = `pay-new-${state.nextPay}`;
    toast.show(t("swPay.corrSent",
      { name: data.employee(mc.checkerId).name.en, goes }),
      () => dispatch({ type: "pay-withdraw", id }));
    return null;
  };
  return (
    <>
      <FilterList title={t("swPay.loanTitle")}
        lede={t("swPay.loanLede")}
        rows={rows} rowKey={(r) => r.key}
        searchText={(r) => `${r.name} ${r.ref} ${t(KIND[r.kind])}`}
        rowHref={(r) => hrefOf("pay-run", "loans", r.key)}
        avatar={(r) => ({ id: r.loan?.employeeId ?? r.req?.employeeId ?? "",
          name: r.name })}
        rowActions={(r) => <RequestRow r={r.req}
          what={t(KIND[r.kind])} />}
        segments={[
          { id: "all", label: t("swPay.shAll"), match: () => true },
          { id: "now", label: t("swPay.loanRepaying"), match: (r) =>
            r.loan?.status === "active" },
          { id: "next", label: t("swPay.loanStarting"), match: (r) =>
            r.req !== null || r.loan?.status === "starts" },
          { id: "done", label: t("swPay.loanRepaid"), match: (r) =>
            r.loan?.status === "closed" },
        ]}
        columns={[
          { key: "who", label: t("swPay.shPerson"), render: (r) => (
            <>{r.name}<span className="visually-hidden"> {t(KIND[r.kind])},
              {" "}{r.ref}, <RowState r={r} /></span></>) },
          { key: "kind", label: t("swPay.loanColKind"), render: (r) => (
            <span>{t(KIND[r.kind])} <span className={s.muted}>{r.ref}</span>
            </span>) },
          { key: "inst", label: t("swPay.loanColInstalment"), end: true,
            render: (r) =>
            r.instalment === null ? <span className={s.muted}>
              {t("swPay.loanMonths", { count: r.req?.months ?? 0 })}</span>
              : <Money value={r.instalment} size="sm" /> },
          { key: "bal", label: t("swPay.shBalance"), end: true, render: (r) =>
            <Money value={r.balance} size="sm" /> },
          { key: "st", label: t("swPay.shStatus"), render: (r) =>
            <RowState r={r} /> },
        ]}
        empty={t("swPay.loanEmpty")}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
            {t("swPay.loanNew")}</button>
        )} />
      {open && (
        <ApprovalForm open title={t("swPay.loanGive")}
          maker={mc.maker} checker={mc.checker}
          submitLabel={t("swPay.shSendDecision")} onClose={() => setOpen(false)}
          onSubmit={submit}
          fields={[
            { key: "person", label: t("swPay.shPerson"), kind: "select",
              required: true, initial: pay.people[0]?.id ?? "",
              options: pay.people.map((p) => ({ value: p.id,
                label: p.name })) },
            { key: "kind", label: t("swPay.loanColKind"), kind: "select",
              initial: "loan",
              options: [{ value: "loan", label: t(KIND.loan) },
                { value: "advance", label: t(KIND.advance) }] },
            { key: "amount", label: t("swPay.loanAmountAed"), kind: "text",
              required: true, money: true, help: t("swPay.loanAmountHelp") },
            { key: "months", label: t("swPay.loanMonthsToRepay"),
              kind: "number",
              required: true, initial: "3",
              help: t("swPay.loanMonthsHelp") },
            { key: "first", label: t("swPay.loanFirstDeduction"),
              kind: "select",
              initial: pay.firstMonths[0] ?? "",
              options: pay.firstMonths.map((m) => ({ value: m, label: m })) },
            { key: "reason", label: t("swPay.shReason"), kind: "textarea",
              help: t("swPay.loanReasonHelp") },
          ]} />
      )}
    </>
  );
}

/** One loan, advance or new request. */
export function LoanRecord(p: { id: string }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const pay = usePay();
  const loan = pay.loans.find((l) => l.ref === p.id);
  if (loan !== undefined) return <LoanPage loan={loan} />;
  const req = requestsOf(state, ["loan", "advance"]).find((r) =>
    r.id === p.id);
  if (req !== undefined) return <RequestPage r={req} />;
  return <NotFound what={t("swPay.loanNoun")}
    back={{ label: t("swPay.loanTitle"), href: LIST }} />;
}

function LoanPage(p: { loan: LoanView }) {
  const l = p.loan;
  const { t, lang } = useLocale();
  const detail = useRunDetail();
  const pay = usePay();
  const ex = l.explainId === null ? undefined : detail.explain[l.explainId];
  const label = statusWord(t, l);
  const tone = TONE[l.status];
  return (
    <RecordTabs title={l.name} lede={`${t(KIND[l.kind])} ${l.ref}`}
      back={{ label: t("swPay.loanTitle"), href: LIST }}
      actions={(
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("people", l.employeeId)}>
          {t("swPay.shOpenProfile")}</a>
      )}
      stats={[
        { label: t("swPay.shBalance"),
          value: <Money value={l.balance} size="lg" /> },
        { label: t("swPay.loanMonthlyInstalment"),
          value: <Money value={l.instalment} size="lg" /> },
        { label: t(l.kind === "loan" ? "swPay.loanBorrowed"
          : "swPay.loanAdvanced"),
          value: <Money value={l.principal} size="lg" /> },
      ]}
      tabs={[
        { id: "deductions", label: t("swPay.shDeductions"), render: () =>
          l.ledger.length === 0 ? (
            <p className={s.muted}>
              {t("swPay.loanNoDeductions", { month: l.firstDeduction })}</p>
          ) : (
            <Card variant="flat" pad="md">
            <ul className={g.list} aria-label={t("swPay.shDeductions")}>
              {l.ledger.map((r) => (
                <li key={r.month} className={g.row}>
                  <span className={g.rowText}>
                    <span>{r.month}</span>
                    <small className={g.note}>{t("swPay.loanBalanceAfter")}{" "}
                      <Money value={r.balance} size="sm" /></small>
                  </span>
                  <span className={g.rowEnd}>
                    {ex !== undefined && r.month === pay.thisRun ? (
                      <Explainable explanation={ex}>
                        <Money value={r.taken} size="sm" />
                      </Explainable>
                    ) : <Money value={r.taken} size="sm" />}
                  </span>
                </li>
              ))}
            </ul>
            </Card>
          ) },
        { id: "schedule", label: t("swPay.loanSchedule"), render: () => (
          <Card variant="flat" pad="md">
          <div className={g.stack}>
            {l.schedule.length === 0 ? (
              <p className={s.muted}>{t("swPay.loanSchedNone")}</p>
            ) : (
              <ul className={g.list} aria-label={t("swPay.loanSchedule")}>
                {l.schedule.map((r) => (
                  <li key={r.on} className={g.row}>
                    <span className={g.rowText}>
                      <span>{formatDate(r.on, lang)}</span>
                      <small className={g.note}>{t(SCHEDULE_WORD[r.state])}
                      </small>
                    </span>
                    <span className={g.rowEnd}>
                      <Money value={r.amount} size="sm" />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className={g.note}>{t("swPay.loanSchedNote")}</p>
          </div>
          </Card>
        ) },
        { id: "terms", label: t("swPay.loanTerms"), render: () => (
          <Card variant="flat" pad="md">
          <div className={g.stack}>
            <KeyValues items={[
              { label: t("swPay.shStatus"), value: <Status tone={tone}>{label}
              </Status> },
              { label: t("swPay.loanReference"), value: l.ref },
              { label: t("swPay.loanFirstDeduction"),
                value: `${l.firstDeduction} 2026` },
            ]} />
            <p className={g.note}>{l.note}</p>
          </div>
          </Card>
        ) },
        signTab(`loan:${l.ref}`),
      ]} />
  );
}

function RequestPage(p: { r: PayRequest }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const r = p.r;
  const what = t(r.kind === "advance" ? KIND.advance : KIND.loan);
  return (
    <RecordTabs title={data.employee(r.employeeId).name.en}
      lede={t("swPay.loanReqSent", { what,
        date: dayMonth(r.requestedOn, lang) })}
      back={{ label: t("swPay.loanTitle"), href: LIST }}
      stats={[
        { label: t("swPay.shAmount"),
          value: <Money value={r.amount} size="lg" /> },
        { label: t("swPay.loanMonthsToRepay"), value: String(r.months ?? 0) },
      ]}
      tabs={[
        { id: "decision", label: t("swPay.shDecision"), render: () => (
          <RequestPanel r={r}
            what={t("swPay.loanReqWhat", { what })} />) },
        { id: "details", label: t("swPay.shDetails"), render: () => (
          <Card variant="flat" pad="md">
          <div className={g.stack}>
            <KeyValues items={[
              { label: t("swPay.shStatus"), value: <RequestStatus r={r} /> },
              { label: t("swPay.loanFirstDeduction"), value: r.month ?? "" },
              { label: t("swPay.shReason"), value: r.reason === ""
                ? t("swPay.loanNoneGiven") : r.reason },
            ]} />
            <p className={g.note}>{t("swPay.loanNote")}</p>
          </div>
          </Card>
        ) },
      ]} />
  );
}
