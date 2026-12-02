import { Suspense } from "react";
import { runPhase } from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { meOf } from "../signoff/helpers";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { useExtras } from "../demo/data/payroll-extras-load";
import { claimsOf } from "./claims";
import { payLinesOf, RUN, useLedger } from "./sources";
import { whyNot } from "./state";
import { useSay } from "./words";
import s from "./ledger.module.css";

const FILE = hrefOf("ledger", "journals", `auto:file:${RUN}`);

/**
 * On the Pay step: say that the pay file was uploaded to the
 * payroll provider.
 * HR marks it once the General manager has signed the run off; the
 * clearing journal posts at that moment (salaries payable to payments
 * released) and the reconciliation waits for the statement. It needs
 * no payroll figures, so it never suspends.
 */
export function LedgerPaid() {
  const { data: d, state, dispatch } = useDemo();
  const say = useSay();
  const toast = useToast();
  const { lang } = useLocale();
  const x = useExtras();
  const me = meOf(d, state);
  const today = d.payCalendar().asOf;
  const paid = state.ledgerLog.find((e) => e.kind === "paid" &&
    e.run === RUN);
  const signed = runPhase(d, state) === "file";
  const mine = state.role === "hr" && !state.readOnly;
  const seal = payLinesOf(x, state.ibans);
  // The claims signed off now are repaid with the file (Appendix B).
  const claims = claimsOf(d, state, null).map((c) => ({ id: c.id,
    gross: c.gross }));
  const why = whyNot(state.ledgerLog, { kind: "paid", run: RUN, seal,
    claims, by: me, on: today });
  return (
    <Card as="section" ariaLabel={say("paid.title")} pad="lg">
    <div className={s.stack}>
      <div className={s.cardHead}>
        <h2 className={s.h2}>{say("paid.title")}</h2>
        {paid !== undefined && (
          <a className={s.link} href={FILE}>{say("paid.open")}</a>)}
      </div>
      {paid !== undefined ? (
        <p className={s.note} role="status">{say("paid.done",
          { name: d.employee(paid.by).name.en,
            date: formatDate(paid.on, lang) })}</p>
      ) : (
        <>
          <p className={s.note}>{say("paid.sub")}</p>
          {!signed ? <p className={s.note}>{say("paid.waitRun")}</p>
            : state.runFlow.result === null
              ? <p className={s.note}>{say("paid.waitResult")}</p>
            : mine ? (
              <div className={s.acts}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  disabled={why !== null} onClick={() => {
                    dispatch({ type: "ledger-log", event: { kind: "paid",
                      run: RUN, seal, claims, by: me, on: today } });
                    toast.show(say("paid.toast"));
                  }}>{say("paid.go")}</button>
              </div>
            ) : <p className={s.note}>{say("paid.hr")}</p>}
        </>
      )}
    </div>
    </Card>
  );
}

function ReconInner() {
  const api = useLedger();
  const say = useSay();
  const { lang } = useLocale();
  const paid = api.s.ledgerLog.find((e) => e.kind === "paid" && e.run === RUN);
  const stmt = api.ledger.standing.find((x) => x.event === "stmt-match");
  const text = paid === undefined ? say("recon.notPaid")
    : stmt?.waiting === null ? say(api.s.recon.signed[RUN] !== undefined
      ? "recon.signed" : "recon.matched")
      : stmt?.waiting === "file-differs" ? say("recon.differs")
        : say("recon.waiting", { date: formatDate(paid.on, lang) });
  return (
    <Card as="section" ariaLabel={say("recon.title")} pad="lg"
      informational={paid === undefined}>
    <div className={s.stack}>
      <div className={s.cardHead}>
        <h2 className={s.h2}>{say("recon.title")}</h2>
        {paid !== undefined && (
          <a className={s.link} href={stmt?.waiting === null
            ? hrefOf("ledger", "journals", `auto:stmt:${RUN}`) : FILE}>
            {say("recon.open")}</a>)}
      </div>
      <p className={s.note} role="status">{text}</p>
    </div>
    </Card>
  );
}

/** On the reconciliation page: where the paid file stands in the books. */
export function ReconLedger() {
  return <Suspense fallback={null}><ReconInner /></Suspense>;
}
