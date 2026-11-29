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
  const o = useOverlay(p.employeeId);
  if (o === null) return null;
  const { v, rule } = o;
  return (
    <div className={s.stack}>
      <VarList label="Held until clients pay">
        <VarRow title="Held until clients pay"
          note={`${rule.bps / 100}% of each sale's commission, under the plan
            clause "${rule.clause}", accepted ${rule.acceptedOn}`}
          end={<Money value={v.held} size="sm" />} />
        <VarRow title="Released on sign-off"
          note="Client paid and the release signed off"
          end={<Money value={v.released} size="sm" />} />
        <VarRow title="Payable now" note="The commission to pay, less what is
          still held"
        end={<Money value={v.payableNow} size="sm" />} />
        {v.lines.map((l) => (
          <VarRow key={l.line.id} title={`${l.line.client}, ${
            l.line.invoice}`} note={`${STATE_WORD[l.state] ?? l.state}${
            l.paidOn === null ? "" : `, client paid ${l.paidOn}`}`}
          end={<Money value={l.line.amount} size="sm" />} />))}
      </VarList>
      <p className={s.muted}>The held share is released by the General
        manager once the client's payment is recorded.
        {" "}<a href={ipHref("holdback")}>Open the hold-back page</a>.</p>
    </div>
  );
}

/** The same lines for the statement's PDF (empty when the rule is off). */
export function useHoldBackSections(employeeId: string): PdfSection[] {
  const o = useOverlay(employeeId);
  if (o === null) return [];
  const { v, rule } = o;
  return [{ heading: "Hold-back until clients pay",
    paragraphs: [`${rule.bps / 100}% of each sale's commission is held ` +
      `until the client pays, under plan clause "${rule.clause}" ` +
      `(accepted ${rule.acceptedOn}). The figures above are unchanged.`],
  kvs: [["Held until clients pay", { fils: v.held }],
    ["Released on sign-off", { fils: v.released }],
    ["Payable now", { fils: v.payableNow }]],
  table: { columns: ["Client", "Invoice", "Sale", "State"],
    rows: v.lines.map((l) => [l.line.client, l.line.invoice,
      { fils: l.line.amount }, STATE_WORD[l.state] ?? l.state]) } }];
}
