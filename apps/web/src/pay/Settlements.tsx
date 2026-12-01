import { SettlementFx, SettlementHeld } from "./SettlementFx";
import { fils } from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../components/explain";
import { SETTLEMENT_NOTE, SETTLEMENT_SO_FAR, SETTLEMENT_WITH_DUES,
  settlementLabel, settlementTotal } from "../demo/figures";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { parseAmountInput } from "../i18n/amount-input";
import { useToast } from "../ui/Toast";
import {
  ApprovalForm,
  FilterList,
  KeyValues,
  RecordTabs,
} from "../ui/templates";
import { requestsOf, requestState } from "./derive";
import { usePay } from "./load";
import {
  NotFound,
  RequestPanel,
  RequestRow,
  RequestStatus,
  Status,
  useMakerChecker,
} from "./parts";
import type { OtherDues, PayRequest } from "./pay-state";
import g from "./v2Group.module.css";
import s from "./pay.module.css";
import type { SettlementView } from "./types";
import { signTab } from "../people/esign/Sign";
import { useLocale } from "../i18n/LocaleProvider";
import { PrintPdf, type PdfCell, type PdfDoc } from "../pdf";
import { DownloadDoc } from "../ui/DownloadDoc";
import { explainSections } from "../pdf/explain";
import { explainWords } from "../pdf/words";
import { SettleDocPanel } from "../exitdocs/Panel";
import { GratuityRows } from "../settle-difc/Lines";
import { useDifc } from "../settle-difc/use";

type Kv = [string, PdfCell];

const LIST = hrefOf("pay-run", "settlements");

/** The live request for a leaver's settlement, if one was sent. */
function useSent(employeeId: string): PayRequest | undefined {
  const { state } = useDemo();
  return requestsOf(state, ["settlement"]).find((r) =>
    r.employeeId === employeeId && requestState(state, r) !== "withdrawn");
}

function SentDecision(p: { x: SettlementView }) {
  const { t } = useLocale();
  return <RequestRow r={useSent(p.x.employeeId) ?? null}
    what={t("swPay.setNounCap")} />;
}

function SentStatus(p: { x: SettlementView }) {
  const { t } = useLocale();
  const sent = useSent(p.x.employeeId);
  return (
    <>
      {sent === undefined
        ? <Status tone="check">{t("swPay.setToSend")}</Status>
        : <RequestStatus r={sent} />}
      <SettlementHeld employeeId={p.x.employeeId} />
    </>
  );
}

/** What the total holds so far, in plain words. */
const SO_FAR = SETTLEMENT_SO_FAR;
const WITH_DUES = SETTLEMENT_WITH_DUES;

/** R31: final settlements for people leaving, paid outside the run. */
export function Settlements() {
  const pay = usePay();
  const { t } = useLocale();
  const { state } = useDemo();
  const total = (x: SettlementView) =>
    settlementTotal(x.total, state, x.employeeId);
  return (
    <FilterList title={t("swPay.setTitle")} lede={t("swPay.setLede")}
      rows={pay.settlements} rowKey={(x) => x.employeeId}
      searchText={(x) => x.name}
      rowHref={(x) => hrefOf("pay-run", "settlements", x.employeeId)}
      avatar={(x) => ({ id: x.employeeId, name: x.name })}
      rowActions={(x) => <SentDecision x={x} />}
      columns={[
        { key: "who", label: t("swPay.shPerson"), render: (x) => x.name },
        { key: "last", label: t("swPay.setLastDay"),
          render: (x) => x.lastDay },
        { key: "due", label: t("swPay.setPayBy"), render: (x) => x.due },
        { key: "tot", label: SO_FAR, end: true, render: (x) =>
          <Money value={total(x)} size="sm" /> },
        { key: "what", label: t("swPay.setWhatIn"), render: (x) =>
          state.otherDues[x.employeeId] === undefined ? SETTLEMENT_NOTE
            : t("swPay.setDuesByHr") },
        { key: "st", label: t("swPay.shStatus"),
          render: (x) => <SentStatus x={x} /> },
      ]}
      empty={t("swPay.setEmpty")} />
  );
}

export function SettlementRecord(p: { id: string }) {
  const pay = usePay();
  const { t } = useLocale();
  const x = pay.settlements.find((y) => y.employeeId === p.id);
  if (x === undefined) {
    return <NotFound what={t("swPay.setNoun")}
      back={{ label: t("swPay.setTitle"), href: LIST }} />;
  }
  return <Statement x={x} />;
}

/** R32: the settlement statement, each figure with its working. */
function Statement(p: { x: SettlementView }) {
  const x = p.x;
  const { data, state, dispatch } = useDemo();
  const detail = useRunDetail();
  const toast = useToast();
  const mc = useMakerChecker();
  const sent = useSent(x.employeeId);
  const [open, setOpen] = useState(false);
  const [duesOpen, setDuesOpen] = useState(false);
  const [tab, setTab] = useState("statement");
  const dz = useDifc(x.employeeId);
  const ex = dz.gratuityWhy ?? detail.explain[x.explainId];
  const dues = state.otherDues[x.employeeId];
  const total = dz.total(settlementTotal(x.total, state, x.employeeId));
  const gratuity = dz.gratuity ?? x.gratuity;
  const isHr = state.role === "hr";
  const { t } = useLocale();
  const setDues = (next: OtherDues | null): void => {
    const previous = dues ?? null;
    if (next === null) {
      dispatch({ type: "dues-undo", employeeId: x.employeeId,
        previous: null });
    } else dispatch({ type: "dues-set", employeeId: x.employeeId,
      dues: next });
    toast.show(next === null ? t("swPay.setToastOff")
      : t("swPay.setToastOn"), () => previous === null
      ? dispatch({ type: "dues-undo", employeeId: x.employeeId,
        previous: null })
      : dispatch({ type: "dues-set", employeeId: x.employeeId,
        dues: previous }));
  };
  const how = dz.view.kind === "difc" ? dz.say("gratuity")
    : t("swPay.setPdfHow");
  const statement = (): PdfDoc => ({ kind: "statement",
    title: t("swPay.setPdfTitle", { name: x.name }),
    subtitle: t("swPay.setPdfSub", { lastDay: x.lastDay, due: x.due }),
    sections: [{ kvs: [
      ...(dz.view.kind === "difc" ? dz.pdfKvs() : [
        [t("swPay.setGratuity"), { fils: x.gratuity }] as Kv]),
      [t("swPay.setPdfLeave", { leave: x.unusedLeave }),
        { fils: x.leavePay }],
      ...(dues === undefined ? [] : [[t("swPay.setPdfDues",
        { reason: dues.reason }), { fils: dues.amount }] as Kv]),
      ...x.notComputed.filter((n) => dues === undefined ||
        !/other dues/i.test(n)).map((n): Kv => [n.charAt(0)
        .toUpperCase() + n.slice(1), t("swPay.setNotWorked")]),
      [settlementLabel(state, x.employeeId), { fils: total }]],
    paragraphs: [dues === undefined ? SETTLEMENT_NOTE
      : t("swPay.setDuesInTotal"),
    ...(dz.view.kind === "difc" ? [dz.say("dewsHint")] : [])] },
    ...(ex === undefined ? [] : [{ heading: how },
      ...explainSections(ex, explainWords(t))])] });
  return (
    <>
      <RecordTabs title={x.name}
        lede={t("swPay.setLede2", { lastDay: x.lastDay,
          note: dues === undefined ? SETTLEMENT_NOTE
            : t("swPay.setDuesInTotal") })}
        back={{ label: t("swPay.setTitle"), href: LIST }}
        tab={tab} onTab={setTab}
        actions={(
          <>
            <PrintPdf doc={statement} />
            <DownloadDoc menu={false} label={t("swPay.setDownload")}
              doc={statement} />
            {isHr && sent === undefined && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setDuesOpen(true)}>
                {t(dues === undefined ? "swPay.setAddDues"
                  : "swPay.setChangeDues")}</button>
            )}
            {sent === undefined && (
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => setOpen(true)}>
                {t("swPay.shSendDecision")}</button>
            )}
          </>
        )}
        stats={[
          { label: dues === undefined ? SO_FAR : WITH_DUES, value: (
            <Money value={total} size="lg" />) },
          { label: t("swPay.setGratuityShort"), value: (
            <Explainable explanation={ex}>
              <Money value={gratuity} size="lg" />
            </Explainable>) },
          { label: t("swPay.setUnusedLeave"), value: (
            <Money value={x.leavePay} size="lg" />) },
        ]}
        tabs={[
          { id: "statement", label: t("swPay.setStatement"), render: () => (
            <div className={s.stack}>
              <Card variant="flat" pad="md">
              <ul className={g.list} aria-label={t("swPay.setStatement")}>
                <GratuityRows d={dz}>
                <li className={g.row}>
                  <span className={g.rowText}>{t("swPay.setGratuity")}
                    <small>{t("swPay.setGratuityHow")}</small>
                  </span>
                  <span className={g.rowEnd}>
                    <Money value={x.gratuity} size="sm" /></span>
                </li>
                </GratuityRows>
                <li className={g.row}>
                  <span className={g.rowText}>{t("swPay.setUnusedAnnual")}
                    <small>{t("swPay.setAtBasic", { leave: x.unusedLeave })}
                    </small>
                  </span>
                  <span className={g.rowEnd}>
                    <Money value={x.leavePay} size="sm" /></span>
                </li>
                {dues !== undefined && (
                  <li className={g.row}>
                    <span className={g.rowText}>{t("swPay.setOtherDues")}
                      <small>{t("swPay.setAddedBy", { reason: dues.reason,
                        name: data.employee(dues.by).name.en })}</small>
                    </span>
                    <span className={g.rowEnd}>
                      <Money value={dues.amount} size="sm" />
                      {isHr && sent === undefined && (
                        <button type="button" className={`${b.btn} ` +
                          b.quiet} onClick={() => setDues(null)}>
                          {t("swPay.setRemove")}</button>
                      )}
                    </span>
                  </li>
                )}
                {x.notComputed.filter((n) => dues === undefined ||
                  !/other dues/i.test(n)).map((n) => (
                  <li key={n} className={g.row}>
                    <span className={g.rowText}>
                      {n.charAt(0).toUpperCase() + n.slice(1)}
                      <small>{t(isHr ? "swPay.setByHandHr"
                        : "swPay.setByHandOther")}</small>
                    </span>
                    <span className={`${g.rowEnd} ${s.muted}`}>
                      {t("swPay.setNotWorked")}</span>
                  </li>
                ))}
                <li className={g.row}>
                  <span className={g.rowText}><strong>{settlementLabel(state,
                    x.employeeId)}</strong></span>
                  <span className={g.rowEnd}>
                    <Money value={total} size="md" /></span>
                </li>
              </ul>
              </Card>
              <SettlementFx employeeId={x.employeeId} total={total} />
              <p className={s.note}>{t("swPay.setPayByLead")}{" "}
                <Explainable explanation={x.dueExplanation}>{x.due}
                </Explainable>{t("swPay.setPayByTail")}</p>
            </div>
          ) },
          { id: "dates", label: t("swPay.setDates"), render: () => (
            <KeyValues items={[
              { label: t("swPay.setLastWorking"), value: x.lastDay },
              { label: t("swPay.setPayBy"), value: (
                <Explainable explanation={x.dueExplanation}>{x.due}
                </Explainable>) },
              { label: t("swPay.setUnusedLeave"), value: x.unusedLeave },
              { label: t("swPay.shStatus"), value: <SentStatus x={x} /> },
            ]} />) },
          ...(sent === undefined ? [] : [{ id: "decision",
            label: t("swPay.shDecision"), render: () => (
              <RequestPanel r={sent} what={t("swPay.setNounCap")} />) }]),
          { id: "settle-doc", label: t("exitdoc.tab"), render: () => (
            <SettleDocPanel settlement={x} />) },
          signTab(`settle:${x.employeeId}`),
        ]} />
      {open && (
        <ApprovalForm open title={t("swPay.setSendTitle")}
          maker={mc.maker} checker={mc.checker}
          submitLabel={t("swPay.shSendDecision")} onClose={() => setOpen(false)}
          onSubmit={(v) => {
            dispatch({ type: "pay-request", draft: { kind: "settlement",
              employeeId: x.employeeId, amount: total, months: null,
              month: null, effective: null,
              reason: (v["note"] ?? "").trim(), requestedOn: mc.today,
              makerId: mc.makerId, checkerId: mc.checkerId } });
            const id = `pay-new-${state.nextPay}`;
            setTab("decision");
            toast.show(t("swPay.revSent",
              { name: data.employee(mc.checkerId).name.en }),
            () => dispatch({ type: "pay-withdraw", id }));
            return null;
          }}
          fields={[
            { key: "note", label: t("swPay.setNote"), kind: "textarea",
              help: t("swPay.setNoteHelp") },
          ]} />
      )}
      {duesOpen && (
        <ApprovalForm open title={t("swPay.setDuesTitle")}
          maker={mc.maker} checker={mc.checker}
          submitLabel={t(dues === undefined ? "swPay.setDuesAdd"
            : "swPay.setDuesSave")} onClose={() => setDuesOpen(false)}
          onSubmit={(v) => {
            let amount: bigint;
            try { amount = parseAmountInput(v["amount"] ?? ""); } catch {
              return t("swPay.setEnterAmount");
            }
            if (amount === 0n) return t("swPay.setAboveZero");
            const reason = (v["reason"] ?? "").trim();
            if (reason === "") return t("swPay.setSayFor");
            setDues({ amount: fils(amount), reason, by: mc.makerId });
            return null;
          }}
          fields={[
            { key: "amount", label: t("swPay.loanAmountAed"), kind: "text",
              required: true, money: true, initial: dues === undefined ? ""
                : `${dues.amount / 100n}.` +
                  String(dues.amount % 100n).padStart(2, "0"),
              help: t("swPay.setDuesHelp") },
            { key: "reason", label: t("swPay.setWhatFor"), kind: "textarea",
              required: true, initial: dues?.reason ?? "" },
          ]} />
      )}
    </>
  );
}
