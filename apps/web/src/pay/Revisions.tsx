import { useState } from "react";
import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import type { PlanItem } from "../demo/planning-state";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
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
import type { RevisionView } from "./types";
import { signTab } from "../people/esign/Sign";

const LIST = hrefOf("pay-run", "revisions");

type Row = { key: string; name: string; rev: RevisionView | null;
  req: PayRequest | null; plan: PlanItem | null };

const DATE = /^2026-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** R21: basic salary revisions; a late one carries back pay. */
export function Revisions() {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const pay = usePay();
  const toast = useToast();
  const mc = useMakerChecker();
  const [open, setOpen] = useState(false);
  const reqs = requestsOf(state, ["revision"]).filter((r) =>
    requestState(state, r) !== "withdrawn");
  const plans = state.planBatches.flatMap((x) => x.items);
  const rows: Row[] = [
    ...plans.map((i) => ({ key: `plan-${i.employeeId}`, rev: null,
      req: null, plan: i, name: i.name })),
    ...reqs.map((r) => ({ key: r.id, rev: null, req: r, plan: null,
      name: data.employee(r.employeeId).name.en })),
    ...pay.revisions.map((r) => ({ key: r.id, name: r.name, rev: r,
      req: null, plan: null })),
  ];
  const submit = (v: FormValues): string | null => {
    const who = pay.people.find((p) => p.id === v["person"]);
    const to = filsOfInput(v["basic"] ?? "");
    const eff = (v["effective"] ?? "").trim();
    if (who === undefined) return t("swPay.corrChoosePerson");
    if (to === null || to <= 0n) {
      return t("swPay.revEnterBasic");
    }
    if (to === who.basic) {
      return t("swPay.revSameBasic", { name: who.name });
    }
    if (!DATE.test(eff)) return t("swPay.revChooseDate");
    dispatch({ type: "pay-request", draft: { kind: "revision",
      employeeId: who.id, amount: to, months: null, month: null,
      effective: eff, reason: (v["reason"] ?? "").trim(),
      requestedOn: mc.today, makerId: mc.makerId,
      checkerId: mc.checkerId } });
    const id = `pay-new-${state.nextPay}`;
    toast.show(t("swPay.revSent",
      { name: data.employee(mc.checkerId).name.en }),
      () => dispatch({ type: "pay-withdraw", id }));
    return null;
  };
  return (
    <>
      <FilterList title={t("swPay.revTitle")} lede={t("swPay.revLede")}
        rows={rows} rowKey={(r) => r.key} searchText={(r) => r.name}
        rowHref={(r) => hrefOf("pay-run", "revisions", r.key)}
        rowActions={(r) => <RequestRow r={r.req}
          what={t("swPay.revNounCap")} />}
        segments={[
          { id: "all", label: t("swPay.shAll"), match: () => true },
          { id: "back", label: t("swPay.revWithBackPay"), match: (r) =>
            (r.rev?.arrears ?? 0n) > 0n },
          { id: "wait", label: t("swPay.shWaiting"), match: (r) =>
            r.req !== null && requestState(state, r.req) === "waiting" },
        ]}
        columns={[
          { key: "who", label: t("swPay.shPerson"), render: (r) => r.name },
          { key: "eff", label: t("swPay.revFrom"), render: (r) =>
            r.plan !== null
            ? r.plan.effective : r.rev !== null
              ? r.rev.effective
              : dayMonth(r.req!.effective ?? "", lang) },
          { key: "to", label: t("swPay.revNewBasic"), end: true, render: (r) =>
            <Money value={r.plan?.to ?? r.rev?.to ?? r.req!.amount}
              size="sm" /> },
          { key: "back", label: t("swPay.revBackPay"), end: true, render: (r) =>
            r.rev === null || r.rev.arrears === 0n
              ? <span className={s.muted}>{t("swPay.shNone")}</span>
              : <Money value={r.rev.arrears} size="sm" /> },
          { key: "st", label: t("swPay.shStatus"), render: (r) =>
            r.plan !== null
            ? <Status tone="done">{t("swPay.revPlanSigned")}</Status>
            : r.req !== null
              ? <RequestStatus r={r.req} /> : (
              <Status tone="done">{r.rev!.arrears > 0n
                ? t("swPay.ledInRun", { run: pay.thisRun })
                : t("swPay.revInPay")}</Status>) },
        ]}
        empty={t("swPay.revEmpty")}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
            {t("swPay.revRevise")}</button>
        )} />
      {open && (
        <ApprovalForm open title={t("swPay.revRevise")} maker={mc.maker}
          checker={mc.checker} submitLabel={t("swPay.shSendDecision")}
          onClose={() => setOpen(false)} onSubmit={submit}
          fields={[
            { key: "person", label: t("swPay.shPerson"), kind: "select",
              required: true, pick: t("fixPick.revPerson"), initial: "",
              options: pay.people.map((p) => ({ value: p.id,
                label: p.name })) },
            { key: "basic", label: t("swPay.revNewMonthly"), kind: "text",
              required: true, money: true, pick: t("fixPick.revBasic"),
              initial: "", help: t("swPay.revBasicHelp") },
            { key: "effective", label: t("swPay.revTakesEffect"), kind: "date",
              required: true, pick: t("fixPick.revEffective"), initial: "",
              help: t("swPay.revDateHelp") },
            { key: "reason", label: t("swPay.shReason"), kind: "textarea",
              help: t("swPay.revReasonHelp") },
          ]} />
      )}
    </>
  );
}

export function RevisionRecord(p: { id: string }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const pay = usePay();
  const plan = state.planBatches.flatMap((x) => x.items).find((i) =>
    `plan-${i.employeeId}` === p.id);
  if (plan !== undefined) return <PlanRevisionPage i={plan} />;
  const rev = pay.revisions.find((r) => r.id === p.id);
  if (rev !== undefined) return <RevisionPage r={rev} />;
  const req = requestsOf(state, ["revision"]).find((r) => r.id === p.id);
  if (req !== undefined) return <RequestPage r={req} />;
  return <NotFound what={t("swPay.revNoun")}
    back={{ label: t("swPay.revTitle"), href: LIST }} />;
}

/** A signed-off 2027 plan increase, now a salary revision. */
function PlanRevisionPage(p: { i: PlanItem }) {
  const i = p.i;
  const { t } = useLocale();
  return (
    <RecordTabs title={i.name} lede={t("swPay.revFromPlan")}
      back={{ label: t("swPay.revTitle"), href: LIST }}
      stats={[
        { label: t("swPay.revNewBasic"),
          value: <Money value={i.to} size="lg" /> },
        { label: t("swPay.revBefore"),
          value: <Money value={i.from} size="lg" /> },
        { label: t("swPay.revTakesEffect"), value: i.effective },
      ]}
      tabs={[{ id: "details", label: t("swPay.shDetails"), render: () => (
        <KeyValues items={[
          { label: t("swPay.revDepartment"), value: i.departmentText },
          { label: t("swPay.revSteps"), value: String(i.steps) },
          { label: t("swPay.revSource"), value: t("swPay.revSourceValue") },
        ]} />) }]} />
  );
}

function RevisionPage(p: { r: RevisionView }) {
  const r = p.r;
  const { t } = useLocale();
  const detail = useRunDetail();
  const pay = usePay();
  return (
    <RecordTabs title={r.name} lede={r.reason}
      back={{ label: t("swPay.revTitle"), href: LIST }}
      actions={(
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("people", r.employeeId)}>
          {t("swPay.shOpenProfile")}</a>
      )}
      stats={[
        { label: t("swPay.revNewBasic"),
          value: <Money value={r.to} size="lg" /> },
        { label: t("swPay.revBefore"),
          value: <Money value={r.from} size="lg" /> },
        { label: t("swPay.revBackPay"),
          value: <Money value={r.arrears} size="lg" /> },
      ]}
      tabs={[{ id: "details", label: t("swPay.shDetails"), render: () => (
        <div className={s.stack}>
          <KeyValues items={[
            { label: t("swPay.revTakesEffect"), value: r.effective },
            { label: t("swPay.revEntered"), value: r.entered },
            { label: t("swPay.revBackPay"), value: r.arrears > 0n
              ? t("swPay.revAdded", { run: pay.thisRun })
              : t("swPay.revNoneEntered") },
          ]} />
          <p className={s.note}>{r.note}</p>
          {r.arrears > 0n && (
            <ExplainLink explanation={detail.explain[r.explainId]}
              className={s.inline}>
              {t("swPay.revHow", { run: pay.thisRun })}
            </ExplainLink>
          )}
        </div>
      ) }, signTab(`revision:${r.id}`)]} />
  );
}

function RequestPage(p: { r: PayRequest }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const pay = usePay();
  const r = p.r;
  const before = pay.people.find((x) => x.id === r.employeeId)?.basic;
  return (
    <RecordTabs title={data.employee(r.employeeId).name.en}
      lede={t("swPay.revLedeSent",
        { date: dayMonth(r.requestedOn, lang) })}
      back={{ label: t("swPay.revTitle"), href: LIST }}
      stats={[
        { label: t("swPay.revNewBasic"),
          value: <Money value={r.amount} size="lg" /> },
        ...(before === undefined ? [] : [{ label: t("swPay.revNow"),
          value: <Money value={before} size="lg" /> }]),
        { label: t("swPay.revTakesEffect"),
          value: dayMonth(r.effective ?? "", lang) },
      ]}
      tabs={[
        { id: "decision", label: t("swPay.shDecision"), render: () => (
          <RequestPanel r={r} what={t("swPay.revNounCap")} />) },
        { id: "details", label: t("swPay.shDetails"), render: () => (
          <KeyValues items={[
            { label: t("swPay.shStatus"), value: <RequestStatus r={r} /> },
            { label: t("swPay.shReason"), value: r.reason === ""
              ? t("swPay.loanNoneGiven") : r.reason },
          ]} />) },
      ]} />
  );
}
