import { fils } from "@payroll/engine";
import { useMemo } from "react";
import { hrefOf } from "../demo/route";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { useAcct } from "./bits";
import { categoryName } from "./claims";
import { claimLedger, claimRows, type ClaimRow } from "./claims-ledger";
import type { MapEnv } from "./mapEnv";
import { modeOf } from "./sources";
import { useSay, type Say, type WordKey } from "./words";
import s from "./ledger.module.css";

const TONE = { before: "positive", posted: "positive",
  unposted: "attention", waiting: "attention", declined: "neutral" } as const;

/** Where one claim stands, with its journal or its reason. */
function StateCell(p: { r: ClaimRow; env: MapEnv; say: Say }) {
  const { r, env, say } = p;
  const { lang } = useLocale();
  const word = r.state === "declined"
    ? say("ctl.state.declined", { reason: lang === "ar" &&
      r.reasonAr !== "" ? r.reasonAr : r.reason })
    : say(`ctl.state.${r.state}` as WordKey);
  return (
    <>
      <StatusChip tone={TONE[r.state]}>{word}</StatusChip>
      {r.decidedOn !== null && r.decidedBy !== null && (
        <span className={s.note}>{say("ctl.decided", {
          name: env.d.employee(r.decidedBy).name[lang],
          date: formatDate(r.decidedOn, lang) })}</span>)}
      {r.journalId !== null && (
        <a className={s.link} href={hrefOf("ledger", "journals",
          r.journalId)}>{say("ctl.open")}</a>)}
    </>
  );
}

/**
 * Setup, Expense accounts: the claims on their way to the ledger, each
 * with its category, the account the map names for it, and where it
 * stands (posted before the demo, posted, waiting to be booked, or
 * declined). Booking is one step in the ledger's own log, so nothing
 * here waits in anyone's approvals inbox.
 */
export function ClaimsToLedger(p: { env: MapEnv }) {
  const { env } = p;
  const say = useSay();
  const acct = useAcct();
  const toast = useToast();
  const { lang } = useLocale();
  const ledger = useMemo(() => claimLedger(env.d, env.s, env.today,
    modeOf()), [env.d, env.s, env.today]);
  const rows = claimRows(env.d, env.s, env.today, ledger);
  const cats = new Set(rows.map((r) => r.category)).size;
  const accts = new Set(rows.map((r) => r.account)).size;
  return (
    <Card as="section" pad="md" container ariaLabel={say("ctl.title")}>
      <SectionHeader level={2} title={say("ctl.title")} />
      <p className={s.note}>{say("ctl.lede")}{" "}
        {say("ctl.groups", { n: formatNumber(cats, lang),
          m: formatNumber(accts, lang) })}</p>
      {rows.length === 0 ? <p className={s.note}>{say("ctl.none")}</p> : (
        <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">{say("ctl.col.claim")}</th>
              <th scope="col">{say("ctl.col.category")}</th>
              <th scope="col">{say("ctl.col.account")}</th>
              <th scope="col">{say("ctl.col.amount")}</th>
              <th scope="col">{say("ctl.col.state")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} data-claim={r.reference}>
                <td>
                  <span>{r.reference}</span>
                  <span className={s.note}>
                    <a className={s.link} href={hrefOf("people",
                      r.employeeId)}>{env.d.employee(r.employeeId)
                      .name[lang]}</a>: {r.label}
                  </span>
                </td>
                <td>{categoryName(r.category, lang) ?? r.label}</td>
                <td>{acct(r.account)}</td>
                <td><Money value={fils(r.gross)} size="sm" /></td>
                <td>
                  <StateCell r={r} env={env} say={say} />
                  {r.bookable !== null && env.canAct && (
                    <button type="button"
                      className={`${b.btn} ${b.secondary}`}
                      aria-label={`${say("ctl.book")}: ${r.reference}`}
                      onClick={() => {
                        env.log({ kind: "claim-book",
                          claim: r.bookable ?? "" });
                        toast.show(say("ctl.booked"));
                      }}>{say("ctl.book")}</button>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </Card>
  );
}
