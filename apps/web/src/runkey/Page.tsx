import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { nextKey } from "../payrun/runkey/key";
import { RunKeyMessage } from "../payrun/runkey/RunKeyMessage";
import { useCreateRun } from "../payrun/runkey/useCreateRun";
import b from "../ui/button.module.css";
import { Outside } from "../shell/Outside";
import { Card, SectionHeader } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import s from "./runkey.module.css";

const MONTHS = ["2026-10", "2026-11"] as const;

/** `#/runkey`: start a pay run for a month, once, however often asked. */
export function StartRun(_p: ViewProps) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const [period, setPeriod] = useState<string>(MONTHS[1]);
  const run = useCreateRun();
  if (state.role !== "hr" && state.role !== "gm") {
    return <Outside />;
  }
  const may = state.role === "hr" && !state.readOnly;
  const month = (p: string) => formatMonth(p, lang);
  const r = state.runKey;
  return (
    <div className={s.frame}>
      <PageHead title={t("runkey.title")} lede={t("runkey.lede")} />
      <Card as="section" pad="md" container className={s.card}>
        {!may && <p className={s.muted}>{t("runkey.readOnly")}</p>}
        <label className={s.field}>
          <strong>{t("runkey.month")}</strong>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            {MONTHS.map((m) => <option key={m} value={m}>{month(m)}</option>)}
          </select>
        </label>
        <p className={s.muted}>{t("runkey.keyLabel")}:{" "}
          <code data-testid="runkey-key">{nextKey(r, period)}</code>{" "}
          {t("runkey.keyHelp")}</p>
        {may && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            data-testid="runkey-start" disabled={run.pending}
            aria-busy={run.pending}
            onClick={() => { run.start(period); }}>
            {run.pending ? t("runkey.starting")
              : t("runkey.start", { month: month(period) })}
          </button>)}
        <RunKeyMessage outcome={r.last} />
        <p className={s.muted} data-testid="runkey-absorbed">
          {t("runkey.absorbed", { n: r.absorbed })}</p>
      </Card>
      <Card as="section" pad="md" container labelledBy="runkey-months-head"
        className={s.card}>
        <SectionHeader id="runkey-months-head" level={2}
          title={t("runkey.monthsHead")} />
        <ul className={s.list} data-testid="runkey-months">
          {MONTHS.map((m) => (
            <li key={m} className={s.row}>
              {t(r.runs.some((x) => x.period === m && x.status !== "void")
                ? "runkey.monthHas" : "runkey.monthFree", { month: month(m) })}
            </li>))}
        </ul>
      </Card>
      <Card as="section" pad="md" container labelledBy="runkey-list-head"
        className={s.card}>
        <SectionHeader id="runkey-list-head" level={2}
          title={t("runkey.listHead")} />
        {r.runs.length === 0 ? <Empty compact title={t("runkey.none")} /> : (
          <ul className={s.list} data-testid="runkey-list">
            {r.runs.map((x) => (
              <li key={x.id} className={s.row}>
                <span>{x.id} ({month(x.period)}, {x.status})</span>
                {may && x.status === "draft" && (
                  <button type="button" className={b.btn}
                    onClick={() => dispatch({ type: "runkey-void", id: x.id,
                      by: personFor(data, state.role), on: data.people.asOf })}>
                    {t("runkey.void")}</button>)}
              </li>))}
          </ul>)}
      </Card>
    </div>
  );
}
