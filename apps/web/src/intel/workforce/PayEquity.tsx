import { formatAed } from "@payroll/engine";
import { useMemo } from "react";
import { ExplainLink } from "../../components/explain";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { isOffice } from "./access";
import { equityDoc } from "./docs";
import {
  analysedCount,
  equityRows,
  gapText,
  METHOD,
  NATIONALITY_NOTE,
} from "./equity";
import { explainGap } from "./explain";
import { Closed, Strip } from "./parts";
import { Nav } from "./Nav";
import { Proposals } from "./Proposals";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

/**
 * `#/intel/equity`: before appraisals close, where like-for-like pay
 * differs across gender, nationality (as context) and tenure. HR and the
 * General manager only. No group under five is shown, no person is
 * flagged, and the cost to close a gap is a proposal, never a change.
 */
export function PayEquity() {
  const { state } = useDemo();
  const { t } = useLocale();
  const { seed, asOf, who, run, actor } = useIntel();
  const rows = useMemo(() => equityRows(seed.people, asOf),
    [seed.people, asOf]);
  const analysed = analysedCount(seed.people);
  if (!state.intel.flags["intel.pay-equity"]) return <Closed off />;
  if (!isOffice(who)) return <Closed off={false} />;
  const shown = rows.filter((r) => !r.suppressed && r.adjustedBps !== null);
  return (
    <section className={s.page} aria-labelledby="pe-h">
      <PageHead id="pe-h" title={t("swIntelGov.navEquity")}
        lede={t("swIntelGov.peLede")}
        actions={<DownloadDoc doc={() => equityDoc(rows, analysed, asOf)}
          filename="pay-equity" />} />
      <Nav current="equity" />
      <Strip flat items={[[t("swIntelGov.peAnalysed"), analysed],
        [t("swIntelGov.peShown"), shown.length],
        [t("swIntelGov.peWorth"), shown.filter((r) => r.highlight).length],
        [t("swIntelGov.peHidden"),
          rows.filter((r) => r.suppressed).length]]}
      />
      <Card as="section" labelledBy="pe-how" informational pad="md">
        <SectionHeader level={2} id="pe-how" title={t("swIntelGov.peHow")} />
        <ol className={s.methodList}>
          {METHOD.map((m) => <li key={m}>{m}</li>)}</ol>
      </Card>
      <Card pad="none" container>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelGov.peComparisons")}</caption>
            <thead><tr><th scope="col">{t("swIntelGov.peComparison")}</th>
              <th scope="col" className={s.num}>{t("swIntelGov.peRaw")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelGov.peUnexplained")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelGov.peExplained")}</th>
              <th scope="col" className={s.num}>{t("swIntelGov.peCost")}</th>
              <th scope="col"><span className="visually-hidden">
                {t("swIntelGov.emColAction")}</span></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{t("swIntelGov.peAgainst", { group: r.group,
                    versus: r.versus.toLowerCase() })}
                    <p className={s.muted}>{r.label}{r.context
                      ? `. ${t("swIntelGov.peContext")}` : ""}</p></td>
                  {r.suppressed || r.adjustedBps === null ? (
                    <td colSpan={4}>{r.reason}</td>) : (<>
                    <td className={s.num}>{gapText(r.rawBps ?? 0)}</td>
                    <td className={s.num}><ExplainLink explanation={
                      explainGap(r, analysed)}>{gapText(r.adjustedBps)}
                    </ExplainLink>{r.highlight && (
                      <StatusChip tone="attention" className={s.after}>
                        {t("swIntelGov.peWorth")}</StatusChip>)}</td>
                    <td className={s.num}>{gapText(r.explainedBps ?? 0)}</td>
                    <td className={s.num}>{r.costMonthly === null ? ""
                      : <Money value={r.costMonthly} size="sm" />}</td></>)}
                  <td>{r.costMonthly !== null && who.role === "hr" && (
                    <button type="button" className={`${b.btn} ${b.secondary}`}
                      onClick={() => run({ op: "proposal",
                        kind: "pay-equity", by: actor, on: asOf,
                        title: `Close the ${r.group.toLowerCase()} gap`,
                        summary: `Unexplained gap ${gapText(
                          r.adjustedBps ?? 0)}; ${formatAed(r.costMonthly!)} ` +
                          "a month to close, a proposal.",
                        monthlyFils: r.costMonthly! },
                      t("swIntelGov.emSaveToast"))}>
                      {t("swIntelGov.saveAsProposal")}</button>)}</td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card variant="flat" informational pad="sm">
        <p className={s.infoText}>{NATIONALITY_NOTE}</p>
      </Card>
      <Proposals kind="pay-equity" />
    </section>
  );
}
