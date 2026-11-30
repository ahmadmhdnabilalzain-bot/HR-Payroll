import type { Fils } from "@payroll/engine";
import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { fxItems } from "../payfx/effects";
import { leaverFx, settledNet, unrecovered, type LeaverFx } from
  "../payfx/leaver";
import { loadPayFx, payfxIfLoaded } from "../payfx/load";
import { Money } from "../ui/Money";
import { dayMonth, whoIs } from "./derive";
import { usePay } from "./load";
import s from "./pay.module.css";

/**
 * A leaver's claims, loans and fines worked into the final settlement
 * (24ap), and a salary hold shown on it (24ap). The settlement's own
 * total is the engine's; these lines come from the desk's records. With
 * none of them nothing is drawn, so the untouched story is as it was.
 */
export function useLeaverFx(employeeId: string): LeaverFx {
  const pay = usePay();
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const { state } = useDemo();
  const items = useMemo(() => fx === null ? [] : fxItems(state, fx.ctx),
    [state.catAsks, state.askMarks, state.payRequests, state.decided,
      state.fineDecisions, state.leaveAdv, state.loanAsk, fx]);
  return useMemo(() => leaverFx(items, employeeId, pay.loans.filter((l) =>
    l.employeeId === employeeId && l.status !== "closed")
    .map((l) => ({ ref: l.ref, balance: l.balance }))),
  [items, employeeId, pay.loans]);
}

/** The hold placed on this person's pay, if any. */
export function useSettlementHold(employeeId: string) {
  const { state } = useDemo();
  return state.salaryHolds.find((h) => h.employeeId === employeeId);
}

/** Held, in words: the status on a settlement's row. */
export function SettlementHeld(p: { employeeId: string }) {
  const { t } = useLocale();
  return useSettlementHold(p.employeeId) === undefined ? null
    : <span data-testid="settlement-held">{t("payfx.settleHold")}</span>;
}

/** The hold and the claims, loans and fines, on the settlement record. */
export function SettlementFx(p: { employeeId: string; total: Fils }) {
  const { t, lang } = useLocale();
  const { data } = useDemo();
  const hold = useSettlementHold(p.employeeId);
  const fx = useLeaverFx(p.employeeId);
  return (
    <>
      {hold !== undefined && (
        <p className={s.note} role="status" data-testid="settlement-hold">
          <strong>{t("payfx.settleHold")}. </strong>
          {t("payfx.settleHoldNote", { reason: hold.reason,
            who: whoIs(data, hold.by), date: dayMonth(hold.on, lang) })}
        </p>
      )}
      {fx.lines.length > 0 && (
        <section aria-labelledby="settle-fx" data-testid="leaver-fx">
          <h3 id="settle-fx" className={s.sectionTitle}>
            {t("payfx.settleFxHead")}</h3>
          <ul className={s.list}>
            {fx.lines.map((l) => (
              <li key={l.id} className={s.row}>
                <span className={s.rowText}>{l.label}</span>
                <span className={s.rowEnd}>
                  <Money value={l.amount} size="sm" /></span>
              </li>
            ))}
            <li className={s.row}>
              <span className={s.rowText}>
                <strong>{t("payfx.settleFxNet")}</strong></span>
              <span className={s.rowEnd} data-testid="leaver-net">
                <Money value={settledNet(p.total, fx)} size="md" /></span>
            </li>
          </ul>
          {unrecovered(p.total, fx) > 0n && (
            <p className={s.note} data-testid="leaver-owed">
              {t("payfx.settleFxOwed")}{" "}
              <Money value={unrecovered(p.total, fx)} size="sm" /></p>
          )}
        </section>
      )}
    </>
  );
}
