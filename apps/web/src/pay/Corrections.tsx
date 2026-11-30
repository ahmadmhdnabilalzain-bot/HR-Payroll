import { useState } from "react";
import { NoManualEdits, useGoesIntoText } from "../hrflags/GoesInto";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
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
import { dayMonth, filsOfInput, requestsOf, requestState } from "./derive";
import { usePay } from "./load";
import {
  NotFound,
  RequestPanel,
  RequestRow,
  RequestStatus,
  Status,
  useMakerChecker,
} from "./parts";
import type { PayRequest } from "./pay-state";
import s from "./pay.module.css";
import type { CorrectionView, EarlierCorrectionView } from "./types";

const LIST = hrefOf("pay-run", "corrections");

type Row = { key: string; name: string; month: string;
  cor: CorrectionView | null; req: PayRequest | null;
  old: EarlierCorrectionView | null };

/** R20: corrections to months already paid, owed in the next run. */
export function Corrections() {
  const { data, state, dispatch } = useDemo();
  const pay = usePay();
  const toast = useToast();
  const mc = useMakerChecker();
  const { t } = useLocale();
  const goes = useGoesIntoText();
  const [open, setOpen] = useState(false);
  const months = pay.runs.filter((r) => r.paid).map((r) => r.label);
  const reqs = requestsOf(state, ["correction"]).filter((r) =>
    requestState(state, r) !== "withdrawn");
  const rows: Row[] = [
    ...reqs.map((r) => ({ key: r.id, cor: null, req: r, old: null,
      month: r.month ?? "", name: data.employee(r.employeeId).name.en })),
    ...pay.corrections.map((c) => ({ key: c.id, name: c.name,
      month: c.month, cor: c, req: null, old: null })),
    ...pay.earlierCorrections.map((c) => ({ key: c.id, name: c.name,
      month: c.month, cor: null, req: null, old: c })),
  ];
  const submit = (v: FormValues): string | null => {
    const who = pay.people.find((p) => p.id === v["person"]);
    const amount = filsOfInput(v["amount"] ?? "");
    const reason = (v["reason"] ?? "").trim();
    if (who === undefined) return t("swPay.corrChoosePerson");
    if (amount === null || amount <= 0n) {
      return t("swPay.corrEnterAmount");
    }
    if (reason === "") return t("swPay.corrSayWrong");
    dispatch({ type: "pay-request", draft: { kind: "correction",
      employeeId: who.id, amount, months: null,
      month: v["month"] ?? months.at(-1) ?? "", effective: null, reason,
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
      <NoManualEdits />
      <FilterList title={t("swPay.corrTitle")}
        lede={t("swPay.corrLede", { run: pay.nextRun })}
        rows={rows} rowKey={(r) => r.key}
        searchText={(r) => `${r.name} ${r.month}`}
        rowHref={(r) => hrefOf("pay-run", "corrections", r.key)}
        rowActions={(r) => <RequestRow r={r.req}
          what={t("swPay.corrNounCap")} />}
        segments={[
          { id: "all", label: t("swPay.shAll"), match: () => true },
          { id: "due", label: t("swPay.corrSegDue", { run: pay.nextRun }),
            match: (r) => r.cor !== null },
          { id: "wait", label: t("swPay.shWaiting"), match: (r) =>
            r.req !== null && requestState(state, r.req) === "waiting" },
          { id: "old", label: t("swPay.corrSegEarlier"), match: (r) =>
            r.old !== null },
        ]}
        columns={[
          { key: "who", label: t("swPay.shPerson"), render: (r) => r.name },
          { key: "m", label: t("swPay.shMonth"), render: (r) => r.month },
          { key: "amt", label: t("swPay.shOwed"), end: true, render: (r) =>
            <Money value={r.cor?.amount ?? r.old?.amount ?? r.req!.amount}
              size="sm" /> },
          { key: "st", label: t("swPay.shStatus"), render: (r) => r.req !== null
            ? <RequestStatus r={r.req} />
            : r.old !== null ? <EarlierStatus c={r.old} />
              : <Status tone="neutral">
                {t("swPay.corrPaysIn", { month: r.cor!.payIn })}</Status> },
        ]}
        empty={t("swPay.corrEmpty")}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
            {t("swPay.corrRecord")}</button>
        )} />
      {open && (
        <ApprovalForm open title={t("swPay.corrRecord")} maker={mc.maker}
          checker={mc.checker} submitLabel={t("swPay.shSendDecision")}
          onClose={() => setOpen(false)} onSubmit={submit}
          fields={[
            { key: "person", label: t("swPay.shPerson"), kind: "select",
              required: true, initial: pay.people[0]?.id ?? "",
              options: pay.people.map((p) => ({ value: p.id,
                label: p.name })) },
            { key: "month", label: t("swPay.corrMonthPaid"), kind: "select",
              initial: months.at(-1) ?? "", options: months.map((m) =>
                ({ value: m, label: m })) },
            { key: "amount", label: t("swPay.corrOwedAed"),
              kind: "text", required: true, money: true,
              help: t("swPay.corrOwedHelp") },
            { key: "reason", label: t("swPay.corrWhatWrong"), kind: "textarea",
              required: true },
          ]} />
      )}
    </>
  );
}

function EarlierStatus(p: { c: EarlierCorrectionView }) {
  const { t } = useLocale();
  return p.c.status === "paid"
    ? <Status tone="done">{t("swPay.corrPaidIn", { month: p.c.payIn ?? "" })}
    </Status>
    : <Status tone="neutral">{t("swPay.partsDeclined")}</Status>;
}

export function CorrectionRecord(p: { id: string }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const pay = usePay();
  const cor = pay.corrections.find((c) => c.id === p.id);
  if (cor !== undefined) return <CorrectionPage c={cor} />;
  const old = pay.earlierCorrections.find((c) => c.id === p.id);
  if (old !== undefined) return <EarlierPage c={old} />;
  const req = requestsOf(state, ["correction"]).find((r) => r.id === p.id);
  if (req !== undefined) return <RequestPage r={req} />;
  return <NotFound what={t("swPay.corrNoun")}
    back={{ label: t("swPay.corrTitle"), href: LIST }} />;
}

function CorrectionPage(p: { c: CorrectionView }) {
  const c = p.c;
  const { t } = useLocale();
  return (
    <RecordTabs title={c.name}
      lede={t("swPay.corrLedeTo", { month: c.month })}
      back={{ label: t("swPay.corrTitle"), href: LIST }}
      actions={(
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("people", c.employeeId)}>
          {t("swPay.shOpenProfile")}</a>
      )}
      stats={[
        { label: t("swPay.shOwed"), value: (
          <Explainable explanation={c.explanation}>
            <Money value={c.amount} size="lg" />
          </Explainable>) },
        { label: t("swPay.corrPaidThen"),
          value: <Money value={c.paidNet} size="lg" /> },
        { label: t("swPay.corrShouldBe"),
          value: <Money value={c.correctNet} size="lg" /> },
      ]}
      tabs={[{ id: "details", label: t("swPay.shDetails"), render: () => (
        <div className={s.stack}>
          <KeyValues items={[
            { label: t("swPay.corrWhatWrong"), value: c.reason },
            { label: t("swPay.corrToPayIn"),
              value: t("swPay.corrRunOf", { month: c.payIn }) },
          ]} />
          <p className={s.note}>{t("swPay.corrNote")}</p>
        </div>
      ) }]} />
  );
}

function EarlierPage(p: { c: EarlierCorrectionView }) {
  const c = p.c;
  const { t, lang } = useLocale();
  return (
    <RecordTabs title={c.name}
      lede={t("swPay.corrLedeTo", { month: c.month })}
      back={{ label: t("swPay.corrTitle"), href: LIST }}
      actions={(
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("people", c.employeeId)}>
          {t("swPay.shOpenProfile")}</a>
      )}
      stats={[
        { label: t(c.status === "paid" ? "swPay.corrStatPaid"
          : "swPay.corrStatAsked"), value: (
          <Explainable explanation={c.explanation}>
            <Money value={c.amount} size="lg" />
          </Explainable>) },
        { label: t("swPay.corrPaidThen"),
          value: <Money value={c.paidNet} size="lg" /> },
        { label: t("swPay.corrShouldBe"),
          value: <Money value={c.correctNet} size="lg" /> },
      ]}
      tabs={[{ id: "details", label: t("swPay.shDetails"), render: () => (
        <div className={s.stack}>
          <KeyValues items={[
            { label: t("swPay.shStatus"), value: <EarlierStatus c={c} /> },
            { label: t("swPay.corrWhatWrong"), value: c.reason },
            { label: t("swPay.shDecision"), value: c.decision },
            { label: t("swPay.corrDecidedOn"),
              value: formatDate(c.decidedOn, lang) },
          ]} />
          <p className={s.note}>{t("swPay.corrEarlierNote")}</p>
        </div>
      ) }]} />
  );
}

function RequestPage(p: { r: PayRequest }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const pay = usePay();
  const r = p.r;
  return (
    <RecordTabs title={data.employee(r.employeeId).name.en}
      lede={t("swPay.corrLedeSent", { month: r.month ?? "",
        date: dayMonth(r.requestedOn, lang) })}
      back={{ label: t("swPay.corrTitle"), href: LIST }}
      stats={[
        { label: t("swPay.shOwed"),
          value: <Money value={r.amount} size="lg" /> },
        { label: t("swPay.corrToPayIn"), value: pay.nextRun },
      ]}
      tabs={[
        { id: "decision", label: t("swPay.shDecision"), render: () => (
          <RequestPanel r={r} what={t("swPay.corrNounCap")} />) },
        { id: "details", label: t("swPay.shDetails"), render: () => (
          <KeyValues items={[
            { label: t("swPay.shStatus"), value: <RequestStatus r={r} /> },
            { label: t("swPay.corrWhatWrong"), value: r.reason },
          ]} />) },
      ]} />
  );
}
