import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Money } from "../ui/Money";
import { reportDoc } from "./docs";
import { reportRows } from "./figures";
import { buildView, type Scope } from "./model";
import { Frame } from "./parts";
import type { Where } from "./route";
import s from "./shifts.module.css";

/** One report: a card with its title, the download and the table. */
function Block(p: { id: string; title: string; note: string;
  doc: ReactNode; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <Card as="section" labelledBy={p.id}>
      <SectionHeader level={2} id={p.id} title={p.title} action={p.doc} />
      <p className={s.muted}>{p.note}</p>
      <div className={s.scroll} role="region" tabIndex={0}
        aria-label={t("swShifts.rpScrolls", { title: p.title })}>
        {p.children}</div>
    </Card>
  );
}

/** Branch reports: cost against budget, overtime, coverage against cost. */
export function Reports(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const r = reportRows(d, v);
  const ch = d.shifts.pay.change();
  const name = (id: string): string => d.shifts.branch(id).name;
  const money = (x: bigint) => <Money value={x as never} size="sm"
    tween={false} />;
  return (
    <Frame where={p.where} scope={p.scope} pick="none"
      title={t("swShifts.rpTitle")}
      lede={t("swShifts.rpLede")}>
      <Block id="r-budget" title={t("swShifts.rpBudgetTitle")}
        note={t("swShifts.rpBudgetNote")}
        doc={<DownloadDoc doc={() => reportDoc(d, v, "budget")}
          filename="labour-cost-against-budget.pdf" />}>
        <table className={s.grid}>
          <thead><tr><th scope="col">{t("swShifts.rpColBranch")}</th>
            <th scope="col" className={s.num}>{t("swShifts.rpColBudget")}
            </th><th scope="col" className={s.num}>{t(
              "swShifts.rpColCost")}</th><th scope="col"
            className={s.num}>{t("swShifts.rpColLeft")}</th>
          <th scope="col" className={s.num}>{t("swShifts.rpColUsed")}</th>
          </tr></thead>
          <tbody>{r.budget.map((x) => (
            <tr key={x.id}><th scope="row">{x.name}</th>
              <td className={s.num}>{money(x.budget)}</td>
              <td className={s.num}>{money(x.cost)}</td>
              <td className={s.num}>{money(x.diff)}</td>
              <td className={s.num}>{x.used}%</td></tr>))}</tbody>
        </table>
      </Block>
      <Block id="r-ot" title={t("swShifts.rpOtTitle")}
        note={t("swShifts.rpOtNote")}
        doc={<DownloadDoc doc={() => reportDoc(d, v, "overtime")}
          filename="overtime-by-branch.pdf" />}>
        <table className={s.grid}>
          <thead><tr><th scope="col">{t("swShifts.rpColBranch")}</th>
            <th scope="col" className={s.num}>{t("swShifts.rpColPaid")}
            </th><th scope="col" className={s.num}>{t(
              "swShifts.rpColPlanned")}</th><th scope="col"
            className={s.num}>{t("swShifts.rpColPlanMin")}</th><th
            scope="col" className={s.num}>{t("swShifts.rpColRestDays")}
            </th></tr></thead>
          <tbody>{r.overtime.map((x) => (
            <tr key={x.id}><th scope="row">{x.name}</th>
              <td className={s.num}>{money(x.paid)}</td>
              <td className={s.num}>{money(x.planned)}</td>
              <td className={s.num}>{x.minutes}</td>
              <td className={s.num}>{x.restDays}</td></tr>))}</tbody>
        </table>
      </Block>
      <Block id="r-cov" title={t("swShifts.rpCovTitle")}
        note={t("swShifts.rpCovNote")}
        doc={<DownloadDoc doc={() => reportDoc(d, v, "coverage")}
          filename="coverage-against-cost.pdf" />}>
        <table className={s.grid}>
          <thead><tr><th scope="col">{t("swShifts.rpColBranch")}</th>
            <th scope="col" className={s.num}>{t("swShifts.rpColRule")}
            </th><th scope="col" className={s.num}>{t(
              "swShifts.rpColShort")}</th><th scope="col"
            className={s.num}>{t("swShifts.rpColOver")}</th>
          <th scope="col" className={s.num}>{t("swShifts.rpColCovered")}
          </th><th scope="col" className={s.num}>{t(
            "swShifts.rpColExtra")}</th></tr></thead>
          <tbody>{r.coverage.map((x) => (
            <tr key={x.id}><th scope="row">{x.name}</th>
              <td className={s.num}>{x.hours} h</td>
              <td className={s.num}>{x.gap} h</td>
              <td className={s.num}>{x.over} h</td>
              <td className={s.num}>{x.pct}%</td>
              <td className={s.num}>{money(x.extra)}</td></tr>))}</tbody>
        </table>
      </Block>
      <Block id="r-chg" title={t("swShifts.rpChgTitle")}
        note={t("swShifts.rpChgNote")}
        doc={null}>
        <table className={s.grid}>
          <thead><tr><th scope="col">{t("swShifts.rpColBranch")}</th>
            <th scope="col" className={s.num}>{t("swShifts.rpColSep")}
            </th><th scope="col" className={s.num}>{t(
              "swShifts.rpColOct")}</th><th scope="col"
            className={s.num}>{t("swShifts.rpColChange")}</th>
          </tr></thead>
          <tbody>{ch.map((x) => (
            <tr key={x.branchId}><th scope="row">{name(x.branchId)}</th>
              <td className={s.num}>{money(x.netBefore)}</td>
              <td className={s.num}>{money(x.netNow)}</td>
              <td className={s.num}><Money value={x.change} size="sm"
                signed tween={false} /></td></tr>))}</tbody>
        </table>
      </Block>
    </Frame>
  );
}
