import { useMemo, useState } from "react";
import { useDemo } from "../../demo/state";
import { amountsHidden } from "../../ui/mask";
import { useLocale } from "../../i18n/LocaleProvider";
import { useExtras } from "../../demo/data/payroll-extras-load";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { useCellMoney as useMoney } from "../../pay/gate/cell-money";
import s from "../../pay/gate/gate.module.css";

/**
 * S38: our October run against your current system's figures, from
 * a built-in sample export. Each difference is matched to causes the
 * engine works out; nothing is imported.
 */
export function ParallelRun() {
  const x = useExtras();
  const { state } = useDemo();
  const { m, signed } = useMoney();
  const { t } = useLocale();
  const [id, setId] = useState(x.samples[0]!.id);
  const sample = x.samples.find((y) => y.id === id) ?? x.samples[0]!;
  const r = useMemo(() => x.compare(sample.text), [x, sample]);
  const rows = r.rows.map((y) => [y.name,
    y.ours === null ? t("swSetup.parNotOurs") : m(y.ours),
    y.theirs === null ? t("swSetup.parNotRead") : m(y.theirs),
    y.difference === null || y.difference === 0n ? ""
      : signed(y.difference), y.statusText, y.causeText]);
  return (
    <ReportPage title={t("swSetup.parTitle")}
      period={t("swSetup.parPeriod", { summary: r.summaryText })}
      figure={{ label: t("swSetup.parNetOurs"), value: (
        <Money value={r.oursTotal} size="lg" tween={false} />) }}
      columns={[{ label: t("swSetup.shPerson") },
        { label: t("swSetup.parColOurs"), end: true },
        { label: t("swSetup.parColOld"), end: true },
        { label: t("swSetup.parColDiff"), end: true },
        { label: t("swSetup.shResult") },
        { label: t("swSetup.parColCause") }]}
      meta={(
        <div className={s.controls} role="group"
          aria-label={t("swSetup.parFileGroup")}>
          <div className={s.segments} role="group"
            aria-label={t("swSetup.parSampleGroup")}>
            {x.samples.map((y) => (
              <button key={y.id} type="button" className={s.segment}
                aria-pressed={y.id === sample.id} onClick={() => setId(y.id)}>
                {y.label}</button>
            ))}
          </div>
          {!amountsHidden(state) && (
            <details className={s.details}>
              <summary>{t("swSetup.parShowFile",
                { name: sample.fileName })}</summary>
              <pre className={s.file}>{sample.text}</pre>
            </details>
          )}
        </div>
      )}
      rows={rows} csvName={`parallel-run-${sample.id}-2026-10.csv`}
      note={t("swSetup.parNote", { note: sample.note,
        total: m(r.theirsTotal) })} />
  );
}
