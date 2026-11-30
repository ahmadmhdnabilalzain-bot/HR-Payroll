import { useEffect, useRef } from "react";
import type { ReconPeriod } from "../demo/data/recon-types";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Status } from "../ui/Status";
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
  const { lang, t: tr } = useLocale();
  const toast = useToast();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const r = useRecon(p.period);
  const t = r.result.totals;
  const c = r.result.counts;
  const loaded = r.loaded !== null;
  const open = c.open;
  // The result is the pay-off of the page: after "Load and match" and
  // after "Accept all" it comes into view, where the figures changed.
  const card = useRef<HTMLElement>(null);
  const seen = useRef({ loaded, open });
  useEffect(() => {
    const was = seen.current;
    seen.current = { loaded, open };
    if (was.loaded === loaded && was.open === open) return;
    const el = card.current;
    if (el === null) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight / 2) {
      el.scrollIntoView?.({ block: "start" });
    }
  }, [loaded, open]);
  const signedBy = r.signed === null ? "" : `${whoIs(data, r.signed.by)}, ` +
    formatDate(r.signed.on, lang);
  return (
    <section ref={card} className={`${s.card} ${s["summary"] ?? ""}`}
      aria-label={tr("swRecon.sumLabel")}>
      <div className={s.cardHead}>
        <h2 className={s.h2}>{r.label}</h2>
        <Status tone={TONE[r.status]}>{statusWord(r.status, open)}</Status>
      </div>
      {!loaded ? (
        <p className={s.note}>{tr("swRecon.sumNotLoaded",
          { bank: PayrollBank(), label: r.label })}</p>
      ) : (
        <>
          <dl className={s.figures}>
            <div><dt>{tr("swRecon.sumOpening")}</dt>
              <dd><Money value={r.statement.opening} /></dd></div>
            <div><dt>{tr("swRecon.sumExpected")}</dt>
              <dd><Money value={t.expected} /></dd></div>
            <div><dt>{tr("swRecon.sumBankShows")}</dt>
              <dd><Money value={t.bank} /></dd></div>
            <div><dt>{tr("swRecon.sumMatched")}</dt>
              <dd>{tr("swRecon.sumOf", { a: formatNumber(c.matched, lang),
                b: formatNumber(c.lines, lang) })}</dd></div>
            <div><dt>{tr("swRecon.excTitle")}</dt>
              <dd>{tr("swRecon.sumOpenOf", { a: formatNumber(open, lang),
                b: formatNumber(c.exceptions, lang) })}</dd></div>
            <div><dt>{tr("swRecon.sumUnexplained")}</dt>
              <dd><Money value={t.unexplained} /></dd></div>
          </dl>
          <p className={s.note}>
            {tr(c.auto > 0 ? "swRecon.sumDoneAuto" : "swRecon.sumDone", {
              matched: formatNumber(c.matched, lang),
              auto: formatNumber(c.auto, lang),
              before: formatNumber(r.result.manual.before, lang),
              after: formatNumber(r.result.manual.after, lang) })}
          </p>
          <div className={s.acts}>
            {r.locked ? (
              <>
                <p className={s.note}>
                  {tr("swRecon.sumSignedBy", { who: signedBy })}</p>
                {maySign(state) && r.signed?.seed !== true && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({ type: "recon-unsign",
                      period: p.period })}>
                      {tr("swRecon.sumUndo")}</button>
                )}
              </>
            ) : mayPrepare(state) ? (
              r.sent === null ? (
                <>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled={open > 0} onClick={() => {
                      dispatch({ type: "recon-ready", period: p.period,
                        who });
                      toast.show(tr("swRecon.sumSentToast"),
                        () => dispatch({ type: "recon-unready",
                          period: p.period }));
                    }}>{tr("swRecon.sumSend")}</button>
                  {open > 0 && <p className={s.note}>
                    {tr("swRecon.sumSettleFirst",
                    { count: open })}</p>}
                </>
              ) : (
                <>
                  <p className={s.note}>{tr("swRecon.sumSentBy",
                    { who: whoIs(data, r.sent.by) })}</p>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({ type: "recon-unready",
                      period: p.period })}>
                      {tr("swRecon.listTakeBack")}</button>
                </>
              )
            ) : maySign(state) ? (
              r.sent !== null && open === 0 ? (
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => {
                    dispatch({ type: "recon-sign", period: p.period,
                      who });
                    toast.show(tr("swRecon.sumSignedToast"), () =>
                      dispatch({ type: "recon-unsign",
                        period: p.period }));
                  }}>{tr("swRecon.sumSign")}</button>
              ) : (
                <>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled>{tr("swRecon.sumSign")}</button>
                  <p className={s.note}>{tr("swRecon.sumHrFirst")}</p>
                </>
              )
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
