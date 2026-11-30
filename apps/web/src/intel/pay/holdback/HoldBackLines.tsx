import { useLocale } from "../../../i18n/LocaleProvider";
import type { PdfSection } from "../../../pdf/types";
import { Money } from "../../../ui/Money";
import { VarList, VarRow } from "../../../pay/variable/rows";
import { useIp } from "../store";
import { buildHold, STATE_WORD } from "./model";
import { ipHref } from "../parts";
import { useMemo } from "react";
import s from "../../../pay/pay.module.css";

/** The hold-back overlay of one person's statement, or null when off. */
function useOverlay(employeeId: string) {
  const { c, settings, log } = useIp();
  return useMemo(() => {
    if (settings.holdBack === null) return null;
    const h = buildHold(c, settings, log);
    const v = h.views.find((x) => x.employeeId === employeeId);
    return v === undefined ? null : { v, rule: settings.holdBack };
  }, [c, settings, log, employeeId]);
}

/**
 * On the commission statement, under its own lines: how much of "to
 * pay" is held until clients pay, how much is released and what is
 * payable now. The statement's figures above it are unchanged.
 */
export function HoldBackLines(p: { employeeId: string }) {
  const { t } = useLocale();
  const o = useOverlay(p.employeeId);
  if (o === null) return null;
  const { v, rule } = o;
  return (
    <div className={s.stack}>
      <VarList label={t("swIntelPay.holdHeldUntil")}>
        <VarRow title={t("swIntelPay.holdHeldUntil")}
          note={t("swIntelPay.holdLinesRule", { pct: rule.bps / 100,
            clause: rule.clause, date: rule.acceptedOn })}
          end={<Money value={v.held} size="sm" />} />
        <VarRow title={t("swIntelPay.holdReleasedSignOff")}
          note={t("swIntelPay.holdReleasedNote")}
          end={<Money value={v.released} size="sm" />} />
        <VarRow title={t("swIntelPay.holdPayableNow")}
          note={t("swIntelPay.holdPayableNote")}
        end={<Money value={v.payableNow} size="sm" />} />
        {v.lines.map((l) => (
          <VarRow key={l.line.id} title={`${l.line.client}, ${
            l.line.invoice}`} note={`${STATE_WORD[l.state] ?? l.state}${
            l.paidOn === null ? "" : `, ${t("swIntelPay.holdClientPaid",
              { date: l.paidOn })}`}`}
          end={<Money value={l.line.amount} size="sm" />} />))}
      </VarList>
      <p className={s.muted}>{t("swIntelPay.holdReleasedBy")}
        {" "}<a href={ipHref("holdback")}>
          {t("swIntelPay.holdOpenPage")}</a>.</p>
    </div>
  );
}

/** The same lines for the statement's PDF (empty when the rule is off). */
export function useHoldBackSections(employeeId: string): PdfSection[] {
  const { t } = useLocale();
  const o = useOverlay(employeeId);
  if (o === null) return [];
  const { v, rule } = o;
  return [{ heading: t("swIntelPay.holdPdfHeading"),
    paragraphs: [t("swIntelPay.holdPdfPara", { pct: rule.bps / 100,
      clause: rule.clause, date: rule.acceptedOn })],
  kvs: [[t("swIntelPay.holdHeldUntil"), { fils: v.held }],
    [t("swIntelPay.holdReleasedSignOff"), { fils: v.released }],
    [t("swIntelPay.holdPayableNow"), { fils: v.payableNow }]],
  table: { columns: [t("swIntelPay.holdColClient"),
    t("swIntelPay.holdColInvoice"), t("swIntelPay.holdColSale"),
    t("swIntelPay.holdColState")],
    rows: v.lines.map((l) => [l.line.client, l.line.invoice,
      { fils: l.line.amount }, STATE_WORD[l.state] ?? l.state]) } }];
}
