import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { StatusChip } from "../ui/kit";
import { sheetKey } from "./calc";
import { projectOf, seesAll } from "./select";
import { isSigned } from "./state";
import { useWords } from "./parts";
import type { BillEntry } from "./types";
import s from "./billing.module.css";

/**
 * The hours behind a figure, a line a day: when, who or which project,
 * how long, billable or not, and whether the timesheet is signed off.
 * An hour logged in the demo can be taken back until its month is
 * signed off.
 */
export function Entries(p: { entries: readonly BillEntry[];
  by: "person" | "project" }) {
  const { t, name, projectName, hours } = useWords();
  const { data, state, dispatch } = useDemo();
  const [said, setSaid] = useState("");
  const me = personFor(data, state.role);
  const rows = [...p.entries].sort((a, c) => c.date.localeCompare(a.date) ||
    a.employeeId.localeCompare(c.employeeId));
  if (rows.length === 0) return <p className={s.quiet}>
    {t("billing.entriesNone")}</p>;
  return (
    <>
      <ul className={s.list}>
        <li className={`${s.row} ${s.rowHead}`} aria-hidden="true">
          <span>{t("billing.colDate")}</span>
          <span>{t(p.by === "person" ? "billing.colPerson"
            : "billing.colProject")}</span>
          <span className={s.num}>{t("billing.colTime")}</span>
          <span>{t("billing.colBillable")}</span>
          <span>{t("billing.colSheet")}</span>
        </li>
        {rows.map((e) => {
          const signed = isSigned(state, sheetKey(e.employeeId,
            e.date.slice(0, 7)));
          const pj = projectOf(e.projectId);
          const mayTake = e.loggedBy !== undefined && !signed &&
            (seesAll(state.role) || e.employeeId === me) &&
            state.readOnly !== true;
          return (
            <li key={e.id} className={s.row} data-entry={e.id}>
              <span className={s.figure}>{e.date}</span>
              <span>{p.by === "person" ? name(e.employeeId)
                : pj === undefined ? e.projectId : projectName(pj)}</span>
              <span className={s.num}>{hours(e.minutes)}</span>
              <span>{t(e.billable ? "billing.billable"
                : "billing.internal")}</span>
              <span className={s.actions}>
                <StatusChip tone={signed ? "positive" : "attention"}>
                  {signed ? t("billing.signed") : t("billing.notSigned")}
                </StatusChip>
                {mayTake ? (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      dispatch({ type: "bill-unlog", id: e.id });
                      setSaid(t("billing.tookBack"));
                    }}>{t("billing.takeBack")}</button>) : null}
              </span>
            </li>
          );
        })}
      </ul>
      <p className={s.status} role="status">{said}</p>
    </>
  );
}
