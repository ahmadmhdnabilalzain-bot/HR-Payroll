import { fils } from "@payroll/engine";
import { adHocSubject } from "../docs/href";
import { OpenDocument } from "../docs/OpenDocument";
import { switchLabel } from "../demo/sign-in";
import { useSwitchRole } from "../demo/actions";
import type { Approval } from "../demo/data/types";
import { mayDecide } from "../demo/approvals";
import { personOf } from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import {
  FilterList,
  KeyValues,
  RecordTabs,
  RowDecision,
} from "../ui/templates";
import { askHref, askRows, type AskRow } from "../asks/model";
import { ClaimAccount } from "../ledger/ClaimAccount";
import { dayMonth, whoIs } from "./derive";
import { usePay } from "./load";
import { NotFound, Status, type Tone } from "./parts";
import s from "./pay.module.css";
import type { ExpenseView } from "./types";

const LIST = hrefOf("pay-run", "expenses");

/** The inbox approval for a waiting claim (the one Home decides). */
function useApproval(x: ExpenseView): Approval | undefined {
  const { data } = useDemo();
  return x.settled ? undefined : data.approvalsInbox().find((a) =>
    a.kind === "expense" && a.employeeId === x.employeeId);
}

function useClaimState(x: ExpenseView): [string, Tone] {
  const { data, state } = useDemo();
  const a = useApproval(x);
  if (a === undefined) return ["Signed off earlier", "done"];
  const v = state.decided[a.id];
  return v === undefined ? [`Waiting for ${data.employee(a.checkerId)
    .name.en}`, "check"] : v === "approve"
    ? ["Signed off", "done"] : ["Declined", "neutral"];
}

function ClaimStatus(p: { x: ExpenseView }) {
  const [word, tone] = useClaimState(p.x);
  return <Status tone={tone}>{word}</Status>;
}

/** Sign off and Decline on the row, for the person who decides. */
function ClaimActions(p: { x: ExpenseView }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const a = useApproval(p.x);
  if (a === undefined) return null;
  const mine = mayDecide(data, state.role, a);
  const decide = (v: "approve" | "decline") => (): void => {
    dispatch({ type: "decide", id: a.id, verdict: v });
    toast.show(v === "approve" ? "Claim signed off" : "Claim declined",
      () => dispatch({ type: "undecide", id: a.id }));
  };
  return (
    <RowDecision open={state.decided[a.id] === undefined} mine={mine}
      waitingFor={data.employee(a.checkerId).name.en}
      yes={{ label: "Sign off", run: decide("approve") }}
      no={{ label: "Decline", run: decide("decline") }}
      undo={mine ? () => dispatch({ type: "undecide", id: a.id })
        : undefined} />
  );
}

type Row = ExpenseView & { ask: AskRow | null };

/** A claim sent in this session, as a row of the list (24ap). */
function sessionRow(a: AskRow, name: string): Row {
  return { id: a.id, employeeId: a.employeeId, name,
    title: a.claim?.kind ?? a.name, date: a.claim?.date ?? a.sentOn,
    amount: a.claim?.amount ?? fils(0n), vat: fils(0n),
    receipt: "", settled: true, ask: a };
}

function RowStatus(p: { x: Row }) {
  const a = p.x.ask;
  if (a === null) return <ClaimStatus x={p.x} />;
  const st = a.progress.state;
  return <Status tone={st === "ready" ? "done" : st === "waiting"
    ? "check" : "neutral"}>{st === "ready"
      ? "Signed off, repaid with the next pay run" : a.statusText}</Status>;
}

/** R23: expense claims (earlier ones keep their one decision on Home). */
export function Expenses() {
  const pay = usePay();
  const { data, state } = useDemo();
  const sent: Row[] = askRows(state).filter((a) => a.type === "expense" &&
    a.claim !== undefined && a.progress.state !== "withdrawn")
    .map((a) => sessionRow(a, data.employee(a.employeeId).name.en));
  const rows: Row[] = [...sent, ...pay.expenses.map((x) =>
    ({ ...x, ask: null }))];
  return (
    <FilterList title="Expense claims"
      lede={"Claims with their receipts. New claims go to the line " +
        "manager, then HR, then the General manager above the limit (see " +
        "Setup, Who signs what); each step shows in the signer's To do. " +
        "An agreed claim is repaid with the next pay run."}
      rows={rows} rowKey={(x) => x.id}
      searchText={(x) => `${x.name} ${x.title}`}
      rowHref={(x) => x.ask === null ? hrefOf("pay-run", "expenses", x.id)
        : askHref(data, state, x.ask)}
      avatar={(x) => ({ id: x.employeeId, name: x.name })}
      rowActions={(x) => x.ask === null ? <ClaimActions x={x} /> : null}
      columns={[
        { key: "who", label: "Person", render: (x) => x.name },
        { key: "what", label: "Claim", render: (x) => x.title },
        { key: "on", label: "Date", render: (x) => x.date },
        { key: "amt", label: "Amount", end: true, render: (x) =>
          <Money value={x.amount} size="sm" /> },
        { key: "st", label: "Status", render: (x) => <RowStatus x={x} /> },
      ]}
      empty="No expense claims. A claim appears here once it is sent." />
  );
}

export function ExpenseRecord(p: { id: string }) {
  const pay = usePay();
  const x = pay.expenses.find((y) => y.id === p.id);
  if (x === undefined) {
    return <NotFound what="claim" back={{ label: "Expense claims",
      href: LIST }} />;
  }
  return <ClaimPage x={x} />;
}

function ClaimPage(p: { x: ExpenseView }) {
  const x = p.x;
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const switchRole = useSwitchRole();
  const [word, tone] = useClaimState(x);
  const a = useApproval(x);
  const verdict = a === undefined ? undefined : state.decided[a.id];
  const isChecker = a !== undefined &&
    personOf(data, state.role) === a.checkerId;
  const decide = (v: "approve" | "decline"): void => {
    if (a === undefined) return;
    dispatch({ type: "decide", id: a.id, verdict: v });
    toast.show(v === "approve" ? "Claim signed off" : "Claim declined",
      () => dispatch({ type: "undecide", id: a.id }));
  };
  return (
    <RecordTabs title={x.name} lede={`${x.title}, ${x.date}`}
      avatar={{ id: x.employeeId, name: x.name }}
      status={{ word, tone: tone === "check" ? "warn" : tone === "bad"
        ? "stop" : tone }}
      history={[{ when: x.date, what: `Sent by ${x.name}` },
        ...(a === undefined || verdict === undefined ? [] : [{
          when: dayMonth(data.payCalendar().asOf, lang),
          what: `Claim ${verdict === "approve" ? "signed off" : "declined"} ` +
            "by " +
            whoIs(data, a.checkerId) }])]}
      back={{ label: "Expense claims", href: LIST }}
      actions={a !== undefined && verdict === undefined && isChecker ? (
        <>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => decide("decline")}>Decline</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => decide("approve")}>Sign off</button>
        </>
      ) : undefined}
      stats={[
        { label: "Amount", value: <Money value={x.amount} size="lg" /> },
        { label: "Of which VAT", value: <Money value={x.vat} size="lg" /> },
      ]}
      tabs={[{ id: "details", label: "Details", render: () => (
        <div className={s.stack}>
          <KeyValues items={[
            ...(a === undefined ? [] : [{ label: "Decides",
              value: whoIs(data, a.checkerId) }]),
            { label: "Receipt", value: <OpenDocument kind="receipt"
              subject={adHocSubject(x.employeeId, x.title)}>
              {x.receipt}</OpenDocument> },
          ]} />
          <ClaimAccount claimId={a === undefined ? `claim:${x.id}`
            : `claim:${a.id}`} label={x.title} vat={x.vat}
          signedOff={a === undefined || verdict === "approve"}
          earlier={a === undefined} />
          {a !== undefined && verdict === undefined && !isChecker && (
            <div className={s.decide}>
              <p>{`Only ${data.employee(a.checkerId).name.en} can decide ` +
                "this claim. It also shows in their decisions on Home."}</p>
              {a.checkerId === data.runPeople().checkerId && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => switchRole("gm")}>
                  {switchLabel(data, "gm")}</button>
              )}
            </div>
          )}
          {a !== undefined && verdict !== undefined && (
            <div className={s.decide}>
              <p>{`${verdict === "approve" ? "Signed off" : "Declined"} by ` +
                whoIs(data, a.checkerId)}</p>
              {isChecker && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => dispatch({ type: "undecide", id: a.id })}>
                  Take back decision</button>
              )}
            </div>
          )}
        </div>
      ) }]} />
  );
}
