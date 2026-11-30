import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { personFor } from "../demo/time-off";
import { useTimeData } from "../time/shared";
import { DownloadPdf } from "../pdf";
import type { SettlementView } from "../pay/types";
import p from "../pay/pay.module.css";
import { Status, type Tone } from "../ui/Status";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { DocLines } from "./Lines";
import {
  buildDoc,
  CHOICE_INITIAL,
  choiceOk,
  isStale,
  noticeFor,
  owedDays,
  resolveChoice,
  stateOf,
  type DocState,
  type RouteChoice,
} from "./model";
import { settlementDocPdf } from "./pdf";
import { RouteBox } from "./RouteBox";
import { servedFor } from "./served";
import { docLines } from "../settle-difc/model";
import { useDifc } from "../settle-difc/use";
import { SignBox } from "./SignBox";
import { liveDoc } from "./state";
import { basisWord, routeWord } from "./words";

const TONE: Record<DocState, Tone> = { none: "neutral", waiting: "check",
  refused: "bad", signed: "done" };

/** The notes HR reads beside the document, from what it holds. Never
 * shown on the leaver's own page. */
function hrNotes(ids: readonly string[]): MessageKey[] {
  return [...(ids.includes("allowance-deduction") ||
    ids.includes("allowance-deduction-off")
    ? ["exitdoc.hrNoteDeduction" as const] : []),
  ...(ids.includes("allowance-closure")
    ? ["exitdoc.hrNoteClosure" as const] : []),
  ...(ids.includes("gratuity-effect")
    ? ["exitdoc.hrNoteGratuity" as const] : [])];
}

/**
 * The settlement document for one leaver (24cd, owner ruling 24cc):
 * generated from the computed settlement, issued by HR, signed by the
 * person (on their own page, `#/exitdoc`) and only then does the
 * cancellation step open. Lines the sources do not support say "Needs
 * HR decision" or "Not computed"; the total counts only the lines that
 * are worked out.
 */
export function SettleDocPanel(q: { settlement: SettlementView }) {
  const x = q.settlement;
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const live = liveDoc(state, x.employeeId);
  const isHr = state.role === "hr" && !state.readOnly;
  const me = personFor(data, state.role);
  const contract = noticeFor(state, x.employeeId);
  const [choice, setChoice] = useState<RouteChoice>(CHOICE_INITIAL);
  const r = resolveChoice(choice, state.exitPolicy, contract);
  const ok = choiceOk(r, choice);
  const wage = data.papers.contractSalary(x.employeeId);
  const dues = state.otherDues[x.employeeId];
  const settlement = { gratuity: x.gratuity, leavePay: x.leavePay };
  const fallback = (n: number): number => Number.isNaN(n) ? contract : n;
  // Days served come from the records, never from the form (24cm). A
  // document already issued is rebuilt from the records as they stand
  // now, so it shows as out of date when the records have changed.
  const time = useTimeData();
  const noticeDays = live === null ? fallback(r.period) : live.noticeDays;
  const route0 = live === null ? r.route : live.route;
  const served = servedFor(data, state, time, x.employeeId,
    owedDays({ route: route0, period: noticeDays }));
  const served0 = served.derivable ? served.served : null;
  const difc = docLines(useDifc(x.employeeId).view);
  const built = buildDoc(live === null ? { route: r.route, wage, dues,
    settlement, noticeDays, noticeServedDays: served0, choices: r.choices,
    difc } : { route: live.route, wage, dues, settlement, noticeDays,
    noticeServedDays: served0, choices: live.choices, difc });
  const lines = live === null ? built.lines : live.lines;
  const total = live === null ? built.total : live.total;
  const stale = live !== null && isStale(live, built);
  const st = stateOf(live);
  const route = live?.route ?? choice.route;
  const days = live?.choices.dailyDivisor ?? state.exitPolicy.dailyDivisor;
  const notes = isHr ? hrNotes(lines.map((l) => l.id)) : [];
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
          served={served} onChange={setChoice} />)}
      {live !== null && (
        <>
          <p>{routeWord(t, route)}</p>
          <p className={p.note}>{basisWord(t, route)}</p>
        </>)}
      <h3 className={p.rowText}>{t("exitdoc.linesTitle")}</h3>
      <DocLines lines={lines} total={total} />
      {built.assumed && <p className={p.note}>
        {t("exitdoc.assumed", { days })}</p>}
      {wage === null && <p className={p.note}>{t("exitdoc.noWage")}</p>}
      {notes.length > 0 && (
        <section className={p.section} aria-label={t("exitdoc.hrNotesTitle")}>
          <h3 className={p.rowText}>{t("exitdoc.hrNotesTitle")}</h3>
          {notes.map((k) => (
            <p key={k} className={p.note}>{t(k)}</p>))}
        </section>)}
      {live === null && !isHr && <p className={p.note}>
        {t("exitdoc.onlyHr")}</p>}
      {live === null && isHr && (
        <div>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!ok} onClick={() => {
              dispatch({ type: "settle-doc-issue", draft: {
                employeeId: x.employeeId, route: r.route,
                issuedBy: me, issuedOn: data.people.asOf,
                lastDay: x.lastDay, payBy: x.due,
                noticeDays: r.route === "probation" ? 14 : r.period,
                noticeServedDays: served0, choices: r.choices,
                lines: built.lines, total: built.total } });
              toast.show(t("exitdoc.issuedToast", { name: x.name }));
            }}>{t("exitdoc.issue")}</button>
        </div>)}
      {live !== null && (
        <>
          <SignBox doc={live} name={x.name} />
          <div>
            <DownloadPdf label={t("swMisc.exitDownloadPdf")} menu={false}
              doc={() => settlementDocPdf(data, live, lang)} />
          </div>
        </>)}
    </div>
  );
}
