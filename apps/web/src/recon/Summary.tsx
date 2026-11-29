import type { ReconPeriod } from "../demo/data/recon-types";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Status } from "../pay/parts";
import {
  mayPrepare,
  maySign,
  statusWord,
  useRecon,
  useWho,
  type ReconStatus,
} from "./model";
import s from "./recon.module.css";
import { useDemo } from "../demo/state";
import { whoIs } from "../pay/derive";
import { PayrollBank } from "../tenant/say";

const TONE: Record<ReconStatus, "neutral" | "done" | "check" | "bad"> = {
  waiting: "neutral", open: "check", ready: "check", sent: "check",
  signed: "done" };

/**
 * The summary card: opening balance, what the payroll expected, what
 * the payroll bank shows, the exceptions, the unexplained difference and the
 * status; then the one next step. HR sends it for sign off; the
 * General manager signs it off. A signed-off period is locked.
 */
export function Summary(p: { period: ReconPeriod }) {
  const { lang } = useLocale();
  const toast = useToast();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const r = useRecon(p.period);
  const t = r.result.totals;
  const c = r.result.counts;
  const loaded = r.loaded !== null;
  const open = c.open;
  const signedBy = r.signed === null ? "" : `${whoIs(data, r.signed.by)}, ` +
    formatDate(r.signed.on, lang);
  return (
    <section className={s.card} aria-label="Summary">
      <div className={s.cardHead}>
        <h2 className={s.h2}>{r.label}</h2>
        <Status tone={TONE[r.status]}>{statusWord(r.status, open)}</Status>
      </div>
      {!loaded ? (
        <p className={s.note}>{PayrollBank()} statement for {r.label} has not
          been loaded. Pick the statement file below; the matching is
          done for you.</p>
      ) : (
        <>
          <dl className={s.figures}>
            <div><dt>Opening balance</dt>
              <dd><Money value={r.statement.opening} /></dd></div>
            <div><dt>Payroll expected</dt>
              <dd><Money value={t.expected} /></dd></div>
            <div><dt>Bank shows</dt><dd><Money value={t.bank} /></dd></div>
            <div><dt>Matched</dt>
              <dd>{formatNumber(c.matched, lang)} of {formatNumber(c.lines,
                lang)}</dd></div>
            <div><dt>Exceptions</dt>
              <dd>{formatNumber(open, lang)} open of {formatNumber(
                c.exceptions, lang)}</dd></div>
            <div><dt>Unexplained difference</dt>
              <dd><Money value={t.unexplained} /></dd></div>
          </dl>
          <p className={s.note}>
            Done for you: {formatNumber(c.matched, lang)} lines matched
            {c.auto > 0 ? ` and ${formatNumber(c.auto, lang)} settled by a
              rule you taught` : ""}. By hand: {formatNumber(
              r.result.manual.before, lang)} lines to check before, {" "}
            {formatNumber(r.result.manual.after, lang)} steps now (one tap
            for each exception, then the sign off).
          </p>
          <div className={s.acts}>
            {r.locked ? (
              <>
                <p className={s.note}>Signed off by {signedBy}. The period
                  is locked.</p>
                {maySign(state) && r.signed?.seed !== true && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({ type: "recon-unsign",
                      period: p.period })}>Undo sign off</button>
                )}
              </>
            ) : mayPrepare(state) ? (
              r.sent === null ? (
                <>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled={open > 0} onClick={() => {
                      dispatch({ type: "recon-ready", period: p.period,
                        who });
                      toast.show("Sent to the General manager for sign off",
                        () => dispatch({ type: "recon-unready",
                          period: p.period }));
                    }}>Send for sign off</button>
                  {open > 0 && <p className={s.note}>Settle the {formatNumber(
                    open, lang)} open exceptions first.</p>}
                </>
              ) : (
                <>
                  <p className={s.note}>Sent for sign off by {whoIs(data,
                    r.sent.by)}.</p>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({ type: "recon-unready",
                      period: p.period })}>Take back</button>
                </>
              )
            ) : maySign(state) ? (
              r.sent !== null && open === 0 ? (
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => {
                    dispatch({ type: "recon-sign", period: p.period,
                      who });
                    toast.show("Reconciliation signed off", () =>
                      dispatch({ type: "recon-unsign",
                        period: p.period }));
                  }}>Sign off reconciliation</button>
              ) : (
                <>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled>Sign off reconciliation</button>
                  <p className={s.note}>HR prepares it first and sends it
                    to you.</p>
                </>
              )
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
