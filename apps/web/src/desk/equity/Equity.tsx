import { fils } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate, formatNumber } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { addDaysIso, financeOf, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { planDoc } from "./doc";
import { IDEA, plansOf, type PlanView } from "./model";

/** A number of share units, written as a count ("1,550 units") so it
 * is never read as an amount (the Hide amounts scan knows the word). */
const units = (n: number): string =>
  `${formatNumber(n, "en")} ${n === 1 ? "unit" : "units"}`;

/**
 * `#/desk/equity`: each share plan the company runs, with who holds
 * how many units, how many have vested today, and the value at the
 * price the finance team typed. The product values nothing: it
 * multiplies units by that price and shares the pool by units. A coming
 * date shows units only, never a value. HR and the General manager
 * only; amounts follow Hide amounts.
 */
export function Equity(p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const all = plansOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all : all.filter((x) => x.plan.id === id);
  return (
    <Page id="equity" title="Share plans"
      state={{ word: all.length === 0 ? "No plans"
        : `${String(all.length)} ${all.length === 1 ? "plan" : "plans"}` }}
      lede="Who holds how many units, how many have vested, and the value
        at the price finance entered."
      {...(id === undefined ? {} : { back: { label: "Share plans",
        href: hrefOf("desk", "equity") } })}>
      {shown.length === 0 ? <p className={s.muted}>No share plans.</p> : (
        <ul className={s.list} aria-label="Share plans">
          {shown.map((x) => <Plan key={x.plan.id} x={x} />)}
        </ul>)}
      <Basis>Read from: the plans and grants as the company entered them,
        and the unit price and pool as the finance team typed them, each
        with its date. Vesting follows the plan's terms. The product
        values nothing, forecasts nothing and shows no value for a coming
        date. The plan's own documents decide.</Basis>
    </Page>
  );
}

function Plan(p: { x: PlanView }) {
  const { x } = p;
  const c = useDeskLite();
  const act = useDo();
  const day = (iso: string): string => formatDate(iso, "en");
  const pool = x.plan.pool;
  const task = { title: `Confirm the unit price of ${x.plan.name}`,
    assigneeId: financeOf(c, personFor(c.d, "gm")),
    dueDate: addDaysIso(c.asOf, 7),
    note: `The price on the share plan page was entered on ` +
      `${day(x.plan.priceOn)} by ${x.plan.priceBy}. Please confirm it ` +
      "is still the one to use." };
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("equity", x.plan.id))}>
            {x.plan.name}</a></h2>
        <Pill strong={x.reviewedOn !== null}>{x.reviewedOn === null
          ? "Not yet reviewed" : `Reviewed ${day(x.reviewedOn)}`}</Pill>
      </div>
      <p className={s.meta}>Price per unit{" "}
        <Money value={fils(BigInt(x.plan.unitPrice))} size="sm" />,
        entered {day(x.plan.priceOn)} by {x.plan.priceBy}. Vests evenly over
        {" "}{String(x.plan.vestMonths)} months after{" "}
        {String(x.plan.cliffMonths)}.</p>
      <Strip items={[["Holders", x.holders.length], ["Units granted",
        units(x.totalUnits)], ["Units vested", units(x.totalVested)],
      ["Vested value", <Money key="v" value={x.totalValue} size="md" />]]} />
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={`Holders: ${x.plan.name}`}>
          <thead><tr><th>Person</th><th>Granted</th><th>Vested</th>
            <th>Value</th><th>Vests next</th>
            {pool !== null && <th>Pool share</th>}</tr></thead>
          <tbody>
            {x.holders.map((h) => (
              <tr key={h.employeeId}>
                <td>{h.name}</td><td>{h.granted}</td><td>{h.vested}</td>
                <td><Money value={h.value} size="sm" /></td>
                <td>{h.next === null ? "Fully vested"
                  : `${String(h.next.units)} units on ${day(h.next.on)}`}
                </td>
                {pool !== null && <td>{h.poolShare === null ? ""
                  : <Money value={h.poolShare} size="sm" />}</td>}
              </tr>))}
          </tbody>
        </table>
      </div>
      {pool !== null && <p className={s.meta}>Pool for {String(pool.year)}
        {" "}typed by finance on {day(pool.enteredOn)}:{" "}
        <Money value={fils(BigInt(pool.amount))} size="sm" />, shared by
        units granted.</p>}
      <div className={s.actions}>
        {x.reviewedOn === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ idea: IDEA, kind: "share-review",
              ref: x.plan.id }, "Marked reviewed.")}>
            Mark the statement reviewed</button>)}
        {x.askedTaskId === null ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.book(task, { idea: IDEA, kind: "share-ask",
              ref: x.plan.id }, "Question booked for finance.")}>
            Ask finance to confirm the price</button>
        ) : <Pill>Finance asked to confirm the price</Pill>}
        <DownloadDoc filename={`share-plan-${x.plan.id}`}
          doc={() => planDoc(x, c.asOf)} />
      </div>
    </li>
  );
}
