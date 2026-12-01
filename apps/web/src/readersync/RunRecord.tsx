import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { KeyValues, RecordTabs } from "../ui/templates";
import { runExplanation } from "./explain";
import { canRetry } from "./model";
import { useReader } from "./useReader";
import { atText, failureWord, problemWord, statusWord } from "./words";
import s from "./readersync.module.css";

/**
 * `#/readers/runs/<id>`: one run. Its figures add up (pulled is booked,
 * to match, already kept and errors) with the working one press away;
 * each punch error names the punch and the field; a failed run has a
 * Retry until its tries run out.
 */
export function RunRecord(p: { id: string }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const r = useReader();
  const run = state.readerRuns.find((x) => x.id === p.id);
  if (run === undefined) return <Outside missing />;
  const later = state.readerRuns.find((x) => x.retryOf === run.id);
  const none = t("readersync.kvNone");
  const ok = canRetry(run);
  const next = later !== undefined
    ? t("readersync.retried", { id: later.id })
    : run.status === "failed" && !ok ? t("readersync.noRetry") : undefined;
  return (
    <RecordTabs title={t("readersync.runTitle", { id: run.id })}
      lede={t("readersync.runLede", { connector: run.connector,
        device: run.deviceCode, time: atText(run.until, t) })}
      back={{ label: t("readersync.runsTitle"),
        href: hrefOf("readers", "runs") }}
      status={{ word: statusWord(run, t),
        tone: run.status === "ok" ? "ok" : "stop" }}
      {...(next === undefined ? {} : { next })}
      actions={r.act && ok ? (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => r.retry(run)}>{t("readersync.retry")}</button>)
        : undefined}
      stats={[
        { label: t("readersync.colPulled"), value: (
          <Explainable explanation={runExplanation(run, t)}>
            {String(run.pulled)}</Explainable>) },
        { label: t("readersync.colMatched"), value: String(run.matched) },
        { label: t("readersync.colUnmatched"),
          value: String(run.unmatched) },
        { label: t("readersync.colErrors"),
          value: String(run.errors.length) },
      ]}
      tabs={[
        { id: "figures", label: t("readersync.tabFigures"), render: () => (
          <KeyValues items={[
            { label: t("readersync.kvAttempt"), value: String(run.attempt) },
            { label: t("readersync.kvFrom"),
              value: run.cursorBefore === null ? none
                : atText(run.cursorBefore, t) },
            { label: t("readersync.kvTo"), value: run.cursorAfter === null
              ? none : atText(run.cursorAfter, t) },
            { label: t("readersync.colDuplicates"),
              value: String(run.duplicates) },
            { label: t("readersync.kvRetryOf"), value: run.retryOf === null
              ? none : <a href={hrefOf("readers", "runs", run.retryOf)}>
                {run.retryOf}</a> },
            { label: t("readersync.kvFailure"), value: run.failure === null
              ? none : failureWord(run.failure, t) },
          ]} />) },
        { id: "errors", label: t("readersync.tabErrors",
          { n: run.errors.length }), render: () => run.errors.length === 0
          ? <p className={s.muted}>{t("readersync.noErrors")}</p> : (
            <ul className={s.list} data-testid="rs-errors">
              {run.errors.map((e) => (
                <li key={e.index} className={s.line}>
                  <span>{t("readersync.errLine", { n: e.index + 1,
                    problem: problemWord(e.problem, t) })}</span>
                  <code className={s.raw}>{e.raw}</code>
                </li>))}
            </ul>) },
      ]} />
  );
}
