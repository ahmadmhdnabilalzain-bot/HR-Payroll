import { fils } from "@payroll/engine";
import { askHref, askRows, type AskRow } from "../asks/model";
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
import { dayMonth, whoIs } from "./derive";
import { usePay } from "./load";
import { NotFound, Status, type Tone } from "./parts";
import s from "./pay.module.css";
import type { ExpenseView } from "./types";

const LIST = hrefOf("pay-run", "expenses");

/** A claim sent in the demo (an ask with a claim): its sign-off chain
 * runs on its own page, so this list shows where it stands and opens it. */
type ClaimRow = ExpenseView & { ask?: AskRow };

const ASK_TONE: Record<AskRow["progress"]["state"], Tone> = {
  waiting: "check", returned: "check", ready: "done", declined: "bad",
  withdrawn: "neutral" };

/** The seeded claims, then the ones people sent in this session. */
function useClaimRows(): ClaimRow[] {
  const pay = usePay();
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const sent = askRows(state).filter((a) => a.type === "expense" &&
    a.claim !== undefined).map((a): ClaimRow => ({ id: a.id,
    employeeId: a.employeeId, name: data.employee(a.employeeId).name.en,
    title: a.claim!.note === "" ? a.claim!.kind
      : `${a.claim!.kind}, ${a.claim!.note}`,
    date: dayMonth(a.claim!.date, lang), amount: a.claim!.amount,
    vat: fils(0n), receipt: "", settled: false, ask: a }));
  return [...sent, ...pay.expenses];
}

/** The inbox approval for a waiting claim (the one Home decides). */
function useApproval(x: ClaimRow): Approval | undefined {
  const { data } = useDemo();
  return x.settled || x.ask !== undefined ? undefined
    : data.approvalsInbox().find((a) => a.kind === "expense" &&
      a.employeeId === x.employeeId);
}

function useClaimState(x: ClaimRow): [string, Tone] {
  const { data, state } = useDemo();
  const a = useApproval(x);
  if (x.ask !== undefined) {
    const p = x.ask.progress;
    return [p.state === "ready" ? "Signed off" : x.ask.stepText === ""
      ? x.ask.statusText : `${x.ask.stepText}: ${x.ask.statusText}`,
    ASK_TONE[p.state]];
  }
  if (a === undefined) return ["Signed off earlier", "done"];
  const v = state.decided[a.id];
  return v === undefined ? [`Waiting for ${data.employee(a.checkerId)
    .name.en}`, "check"] : v === "approve"
    ? ["Signed off", "done"] : ["Declined", "neutral"];
}

function ClaimStatus(p: { x: ClaimRow }) {
  const [word, tone] = useClaimState(p.x);
  return <Status tone={tone}>{word}</Status>;
}

/** Sign off and Decline on the row, for the person who decides. */
function ClaimActions(p: { x: ClaimRow }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const a = useApproval(p.x);
  if (a === undefined || p.x.ask !== undefined) return null;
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

/** R23: expense claims (earlier ones keep their one decision on Home). */
export function Expenses() {
  const rows = useClaimRows();
  const { data, state } = useDemo();
  return (
    <FilterList title="Expense claims"
      lede={"Claims with their receipts. New claims go to the line " +
        "manager, then HR, then the General manager above the limit (see " +
        "Setup, Who signs what); each step shows in the signer's To do. " +
        "An agreed claim is repaid with the next pay run."}
      rows={rows} rowKey={(x) => x.id}
      searchText={(x) => `${x.name} ${x.title}`}
      rowHref={(x) => x.ask === undefined
        ? hrefOf("pay-run", "expenses", x.id) : askHref(data, state, x.ask)}
      avatar={(x) => ({ id: x.employeeId, name: x.name })}
      rowActions={(x) => <ClaimActions x={x} />}
      columns={[
        { key: "who", label: "Person", render: (x) => x.name },
        { key: "what", label: "Claim", render: (x) => x.title },
        { key: "on", label: "Date", render: (x) => x.date },
        { key: "amt", label: "Amount", end: true, render: (x) =>
          <Money value={x.amount} size="sm" /> },
        { key: "st", label: "Status", render: (x) => <ClaimStatus x={x} /> },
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
