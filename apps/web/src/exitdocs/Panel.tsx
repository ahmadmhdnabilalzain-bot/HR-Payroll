import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { personFor } from "../demo/time-off";
import { DownloadPdf } from "../pdf";
import type { SettlementView } from "../pay/types";
import p from "../pay/pay.module.css";
import { Status, type Tone } from "../pay/parts";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { buildDoc, isStale, stateOf, type DocState } from "./model";
import { settlementDocPdf } from "./pdf";
import { choiceOk, days, RouteBox, type RouteChoice } from "./RouteBox";
import { SignBox } from "./SignBox";
import { liveDoc } from "./state";
import { basisWord, hintWord, lineWord, routeWord, statusWord }
  from "./words";

const TONE: Record<DocState, Tone> = { none: "neutral", waiting: "check",
  refused: "bad", signed: "done" };

/**
 * The settlement document for one leaver (24cd, owner ruling 24cc):
 * generated from the computed settlement, issued by HR, signed by the
 * person, and only then does the cancellation step open. Lines the
 * sources do not support say "Needs HR decision" or "Not computed";
 * the total counts only the lines that are worked out.
 */
export function SettleDocPanel(q: { settlement: SettlementView }) {
  const x = q.settlement;
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const live = liveDoc(state, x.employeeId);
  const isHr = state.role === "hr" && !state.readOnly;
  const me = personFor(data, state.role);
  // The notice comes from the ending on record (31 days for the seeded
  // leaver), so the figures the document carries are the screen's own.
  const noticeOnRecord = data.moves.endings().find((e) =>
    e.employeeId === x.employeeId)?.noticeDays ?? 30;
  const [choice, setChoice] = useState<RouteChoice>({ route: "resignation",
    period: String(noticeOnRecord), served: String(noticeOnRecord) });
  const ok = choiceOk(choice);
  const wage = data.papers.contractSalary(x.employeeId);
  const dues = state.otherDues[x.employeeId];
  const inputs = (route = choice.route, period = days(choice.period),
    served = days(choice.served)) => ({ route, wage, dues,
    noticeDays: Number.isNaN(period) ? 30 : period,
    noticeServedDays: Number.isNaN(served) ? 30 : served,
    settlement: { gratuity: x.gratuity, leavePay: x.leavePay } });
  const built = buildDoc(live === null ? inputs() : inputs(live.route,
    live.noticeDays, live.noticeServedDays));
  const lines = live === null ? built.lines : live.lines;
  const total = live === null ? built.total : live.total;
  const stale = live !== null && isStale(live, built);
  const st = stateOf(live);
  const route = live?.route ?? choice.route;
  return (
    <div className={p.stack}>
      <p className={p.note}>{t("exitdoc.lede")}</p>
      <p><Status tone={TONE[st]}>{st === "none" ? t("exitdoc.notIssued")
        : st === "waiting" ? t("exitdoc.docWaiting")
          : st === "signed" ? t("exitdoc.docSigned")
            : t("exitdoc.docRefused")}</Status>
      {stale && <> <Status tone="check">{t("exitdoc.docStale")}</Status></>}
      </p>
      {stale && <p className={p.note}>{t("exitdoc.staleNote")}</p>}
      {live === null && isHr && (
        <RouteBox employeeId={x.employeeId} value={choice}
          onChange={setChoice} />)}
      {live !== null && (
        <>
          <p>{routeWord(t, route)}</p>
          <p className={p.note}>{basisWord(t, route)}</p>
        </>)}
      <h3 className={p.rowText}>{t("exitdoc.linesTitle")}</h3>
      <ul className={p.list} aria-label={t("exitdoc.linesTitle")}>
        {lines.map((l) => (
          <li key={l.id} className={p.row} data-line={l.id}>
            <span className={p.rowText}>{lineWord(t, l)}
              <small>{[hintWord(t, l.id), l.basis].filter((v) => v !== "")
                .join(". ")}</small>
            </span>
            <span className={p.rowEnd}>
              {l.amount !== null && <Money value={l.amount} size="sm" />}
              {(l.amount === null || l.status !== "computed") && (
                <small className={p.muted}> {statusWord(t, l.status)}
                </small>)}
            </span>
          </li>))}
        <li className={p.row}>
          <span className={p.rowText}><strong>{t("exitdoc.total")}</strong>
            <small>{t("exitdoc.totalNote")}</small></span>
          <span className={p.rowEnd}><Money value={total} size="md" />
          </span>
        </li>
      </ul>
      {built.assumed && <p className={p.note}>{t("exitdoc.assumed")}</p>}
      {wage === null && <p className={p.note}>{t("exitdoc.noWage")}</p>}
      {live === null && !isHr && <p className={p.note}>
        {t("exitdoc.onlyHr")}</p>}
      {live === null && isHr && (
        <div>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!ok} onClick={() => {
              dispatch({ type: "settle-doc-issue", draft: {
                employeeId: x.employeeId, route: choice.route,
                issuedBy: me, issuedOn: data.people.asOf,
                lastDay: x.lastDay, payBy: x.due,
                noticeDays: choice.route === "probation" ? 14
                  : days(choice.period),
                noticeServedDays: days(choice.served),
                lines: built.lines, total: built.total } });
              toast.show(t("exitdoc.issuedToast", { name: x.name }));
            }}>{t("exitdoc.issue")}</button>
        </div>)}
      {live !== null && (
        <>
          <SignBox doc={live} name={x.name} />
          <div>
            <DownloadPdf label="Download PDF" menu={false}
              doc={() => settlementDocPdf(data, live)} />
          </div>
        </>)}
    </div>
  );
}
