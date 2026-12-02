import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { hoursOf, sheetKey } from "./calc";
import { monthOf } from "./dates";
import { maySign, visibleEntries } from "./select";
import { isSigned } from "./state";
import { useWords } from "./parts";
import s from "./billing.module.css";

/**
 * Timesheets with billable hours that nobody has signed off for the
 * month, one row a person. HR, the General manager and managers sign
 * a month off; the hours then count in the figures above.
 */
export function Waiting(p: { period: string }) {
  const { t, name } = useWords();
  const { data, state, dispatch } = useDemo();
  const [said, setSaid] = useState("");
  const mine = visibleEntries(data, state).filter((e) => e.billable &&
    monthOf(e.date) === p.period &&
    !isSigned(state, sheetKey(e.employeeId, p.period)));
  const by = new Map<string, number>();
  for (const e of mine) by.set(e.employeeId,
    (by.get(e.employeeId) ?? 0) + e.minutes);
  const rows = [...by.entries()].sort((x, y) => x[0].localeCompare(y[0]));
  const me = personFor(data, state.role);
  return (
    <Card as="section" labelledBy="bill-wait" container
      className={s.block}>
      <SectionHeader level={2} id="bill-wait"
        title={t("billing.waitingTitle")} count={`(${rows.length})`} />
      <p className={s.lede}>{t("billing.waitingLede")}</p>
      {rows.length === 0 ? <p className={s.quiet}>
        {t("billing.waitingNone")}</p> : (
        <ul className={s.list}>
          {rows.map(([id, minutes]) => (
            <li key={id} className={`${s.row} ${s.rowTwo}`}>
              <span className={s.who}>
                {t("billing.waitingRow", { name: name(id),
                  hours: hoursOf(minutes) })}
                {id === me ? <span className={s.sub}>
                  {t("billing.notSigned")}</span> : null}
              </span>
              {maySign(state) ? (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  aria-label={t("billing.signOffFor", { name: name(id) })}
                  onClick={() => {
                    dispatch({ type: "bill-sign",
                      key: sheetKey(id, p.period), stamp: {
                        by: me, on: data.people.asOf } });
                    setSaid(t("billing.signedDone", { name: name(id) }));
                  }}>{t("billing.signOff")}</button>
              ) : <span className={s.sub}>{t("billing.notSigned")}</span>}
            </li>
          ))}
        </ul>
      )}
      <p className={s.status} role="status">{said}</p>
    </Card>
  );
}
