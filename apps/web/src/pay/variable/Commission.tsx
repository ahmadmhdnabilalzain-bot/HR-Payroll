import type { ReactNode } from "react";
import type { MessageKey } from "../../i18n/t";
import { Explainable } from "../../components/explain";
import {
  commissionStatus,
  type CommissionStatus,
} from "../../demo/commission-state";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { useToast } from "../../ui/Toast";
import {
  FilterList,
  RecordTabs,
  StatusPill,
  type StatusTone,
} from "../../ui/templates";
import { NotFound, useMakerChecker } from "../parts";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { useVariableSource } from "./load";
import type { CommissionStatement } from "./source";
import { Clawback, varStyles as r } from "./rows";
import { useHoldBackSections } from "../../intel/pay/holdback/HoldBackLines";
import { statementPdf, StatementLines } from "./Statement";
import { SendNotice } from "../notice/SendNotice";
import { DownloadDoc } from "../../ui/DownloadDoc";
import s from "../pay.module.css";

const LIST = hrefOf("pay-run", "commission");

export const COMMISSION_WORD: Record<CommissionStatus, MessageKey> = {
  open: "swPay.comWordOpen", waiting: "swPay.bonWordWaiting",
  signed: "swPay.bonWordSigned", declined: "swPay.bonWordDeclined",
};
const TONE: Record<CommissionStatus, StatusTone> = {
  open: "neutral", waiting: "warn", signed: "done", declined: "neutral",
};

/** P66: this month's statements; HR prepares, the GM signs off. */
export function CommissionStatements() {
  const v = useVariableSource();
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const plan = v.commission;
  const month = state.commissionMonths[plan.month];
  const st = commissionStatus(month);
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const tot = v.commissionTotals;
  const prepare = (): void => {
    dispatch({ type: "commission-prepare", month: plan.month,
      prepared: stamp, totals: { count: tot.count, commission: tot.commission,
        net: tot.net } });
    toast.show(t("swPay.comPrepared", { month: plan.monthText,
      who: mc.checker }), () => dispatch({
      type: "commission-unprepare", month: plan.month }));
  };
  const sign = (): void => {
    dispatch({ type: "commission-decide", month: plan.month,
      decision: { ...stamp, verdict: "signed" } });
    toast.show(t("swPay.comToastSigned"),
      () => dispatch({ type: "commission-undecide", month: plan.month }));
  };
  const decline = (reason: string): void => {
    dispatch({ type: "commission-decide", month: plan.month,
      decision: { ...stamp, verdict: "declined", reason } });
    toast.show(t("swPay.comToastDeclined"),
      () => dispatch({ type: "commission-undecide", month: plan.month }));
  };
  const btn = (kind: "primary" | "secondary", label: string,
    onClick: () => void): ReactNode => (
    <button type="button" className={`${b.btn} ${b[kind]}`}
      onClick={onClick}>{label}</button>
  );
  const who = (id: string): string => data.employee(id).name.en;
  const action = state.role === "hr"
    ? (st === "open" || st === "declined"
      ? btn("primary", t(st === "open" ? "swPay.comPrepare"
        : "swPay.comAgain"), prepare)
      : st === "waiting" ? btn("secondary", t("swPay.shTakeBack"),
        () => dispatch({ type: "commission-unprepare",
          month: plan.month })) : null)
    : state.role === "gm"
      ? (st === "waiting" ? (
        <>{btn("primary", t("swPay.partsSignOff"), sign)}
          <DeclineControl label={t("swPay.partsDecline")}
            className={`${b.btn} ${b.secondary}`}
            title={t("paydecline.commissionTitle")}
            submitLabel={t("paydecline.submit")} onDecline={decline} /></>)
        : st === "signed" || st === "declined"
          ? btn("secondary", t("swPay.bonTakeBackDecision"), () => dispatch({
            type: "commission-undecide", month: plan.month })) : null)
      : null;
  const line = month === undefined ? t("swPay.comNotPrepared")
    : month.decision === null ? t("swPay.comLinePrepared", {
      who: who(month.prepared.by), date: formatDate(month.prepared.on, lang) })
      : t(month.decision.verdict === "signed" ? "swPay.comLineSigned"
        : "swPay.comLineDeclined", { who: who(month.prepared.by),
        date: formatDate(month.prepared.on, lang),
        who2: who(month.decision.by),
        date2: formatDate(month.decision.on, lang) });
  return (
    <FilterList title={t("swPay.comTitle")}
      lede={t("swPay.comLede", { month: plan.monthText,
        paidWith: plan.paidWith })}
      meta={<span><StatusPill tone={TONE[st]}>{t(COMMISSION_WORD[st])}
      </StatusPill> <span className={s.muted}>{line}</span>
        <DeclineReason reason={month?.decision?.verdict === "declined"
          ? month.decision.reason : null} className={s.muted} /></span>}
      rows={plan.statements} rowKey={(x) => x.employeeId}
      searchText={(x) => `${x.name} ${x.jobText}`} summary={[]}
      rowHref={(x) => hrefOf("pay-run", "commission", x.employeeId)}
      avatar={(x) => ({ id: x.employeeId, name: x.name })}
      columns={[
        { key: "who", label: t("swPay.shPerson"), render: (x) => (
          <span className={r.text}>{x.name}
            <small>{x.jobText}</small>
            <small>{t("swPay.comTarget")} <Money value={x.target} size="sm" />
            </small>
          </span>) },
        { key: "a", label: t("swPay.comAttainment"), end: true, render: (x) =>
          <Explainable explanation={v.attainment(x)}>
            <span className="tabular">{x.display.attainment}</span>
          </Explainable> },
        { key: "c", label: t("swPay.comCommission"), end: true, render: (x) =>
          <Explainable explanation={v.commissionOf(x)}>
            <Money value={x.commission} size="sm" /></Explainable> },
        { key: "cb", label: t("swPay.comAdjustment"), end: true,
          render: (x) => x.clawback === 0n
            ? <span className={s.muted}>{t("swPay.shNone")}</span>
            : <Clawback amount={x.clawback} /> },
        { key: "p", label: t("swPay.comToPayCol"), end: true, render: (x) =>
          <Explainable explanation={v.payableOf(x)}>
            <Money value={x.net} size="sm" /></Explainable> },
      ]}
      empty={t("swPay.comEmpty")} actions={action} />
  );
}

export function CommissionRecord(p: { id: string }) {
  const v = useVariableSource();
  const { t } = useLocale();
  const st = v.commission.statements.find((x) => x.employeeId === p.id);
  if (st === undefined) {
    return <NotFound what={t("swPay.comNoun")}
      back={{ label: t("swPay.comTitle"), href: LIST }} />;
  }
  return <Record st={st} />;
}

function Record(p: { st: CommissionStatement }) {
  const v = useVariableSource();
  const { t } = useLocale();
  const { state } = useDemo();
  const status = commissionStatus(state.commissionMonths[v.commission.month]);
  const x = p.st;
  const hold = useHoldBackSections(x.employeeId);
  return (
    <RecordTabs title={t("swPay.comNameMonth", { name: x.name,
      month: v.commission.monthText })}
      lede={t("swPay.comJobDept", { job: x.jobText,
        department: x.departmentText })}
      back={{ label: t("swPay.comTitle"), href: LIST }}
      actions={(
        <>
          <SendNotice kind="commission" subject={x.name}
            href={hrefOf("pay-run", "commission", x.employeeId)} />
          <DownloadDoc menu={false} doc={() => statementPdf(v, x,
            t("swPay.comPdfTitle", { month: v.commission.monthText,
              name: x.name }), hold, t)} />
        </>
      )}
      avatar={{ id: x.employeeId, name: x.name }}
      status={{ word: t(COMMISSION_WORD[status]), tone: TONE[status] }}
      stats={[
        { label: t("swPay.comToPay"), value: (
          <Explainable explanation={v.payableOf(x)}>
            <Money value={x.net} size="lg" /></Explainable>) },
        { label: t("swPay.comAttainment"), value: (
          <Explainable explanation={v.attainment(x)}>
            <span className="tabular">{x.display.attainment}</span>
          </Explainable>) },
      ]}
      tabs={[
        { id: "statement", label: t("swPay.setStatement"), render: () =>
          <StatementLines v={v} st={x} label={t("swPay.setStatement")} /> },
        { id: "plan", label: t("swPay.comPlan"), render: () => (
          <>
            <p className={s.muted}>{v.commission.basis}</p>
            <p className={s.muted}>{v.commission.notComputed}</p>
          </>
        ) },
      ]} />
  );
}
