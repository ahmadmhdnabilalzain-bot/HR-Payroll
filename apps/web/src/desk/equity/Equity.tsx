import { useLocale } from "../../i18n/LocaleProvider";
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
import { Basis, Msg, Page, Pill, Strip, useDo } from "../ui";
import type { T } from "../../i18n/t";
import s from "../desk.module.css";
import { planDoc } from "./doc";
import { IDEA, plansOf, type PlanView } from "./model";

/** A number of share units, written as a count ("1,550 units") so it
 * is never read as an amount (the Hide amounts scan knows the word). */
const units = (n: number, t: T): string =>
  t("swDesk.equityUnits", { count: n, n: formatNumber(n, "en") });

/**
 * `#/desk/equity`: each share plan the company runs, with who holds
 * how many units, how many have vested today, and the value at the
 * price the finance team typed. The product values nothing: it
 * multiplies units by that price and shares the pool by units. A coming
 * date shows units only, never a value. HR and the General manager
 * only; amounts follow Hide amounts.
 */
export function Equity(p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const { state } = useDemo();
  const all = plansOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all : all.filter((x) => x.plan.id === id);
  return (
    <Page id="equity" title={t("swDesk.equityTitle")}
      state={{ word: all.length === 0 ? t("swW2F.equityNoPlans")
        : t("swW2F.equityPlansN", { count: String(all.length) }) }}
      lede={t("swDesk.equityLede")}
      {...(id === undefined ? {} : { back: { label:
        t("swDesk.equityTitle"),
        href: hrefOf("desk", "equity") } })}>
      {shown.length === 0 ? (
        <p className={s.muted}>{t("swDesk.equityEmpty")}</p>
      ) : (
        <ul className={s.list} aria-label={t("swDesk.equityTitle")}>
          {shown.map((x) => <Plan key={x.plan.id} x={x} />)}
        </ul>)}
      <Basis>{t("swDesk.equityBasis")}</Basis>
    </Page>
  );
}

function Plan(p: { x: PlanView }) {
  const { x } = p;
  const { t } = useLocale();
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
          ? t("swDesk.equityNotReviewed")
          : t("swDesk.equityReviewed", { day: day(x.reviewedOn) })}</Pill>
      </div>
      <p className={s.meta}><Msg k="swDesk.equityPrice" vars={{
        day: day(x.plan.priceOn), by: x.plan.priceBy,
        months: String(x.plan.vestMonths),
        cliff: String(x.plan.cliffMonths) }} nodes={{ amount:
        <Money value={fils(BigInt(x.plan.unitPrice))} size="sm" /> }} /></p>
      <Strip items={[[t("swDesk.equityStatHolders"), x.holders.length],
        [t("swDesk.equityStatGranted"), units(x.totalUnits, t)],
        [t("swDesk.equityStatVested"), units(x.totalVested, t)],
      [t("swDesk.equityStatValue"), <Money key="v" value={x.totalValue}
        size="md" />]]} />
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={t("swDesk.equityHolders",
          { name: x.plan.name })}>
          <thead><tr><th>{t("swDesk.equityColPerson")}</th>
            <th>{t("swDesk.equityColGranted")}</th>
            <th>{t("swDesk.equityColVested")}</th>
            <th>{t("swDesk.equityColValue")}</th>
            <th>{t("swDesk.equityColNext")}</th>
            {pool !== null && <th>{t("swDesk.equityColPool")}</th>}
          </tr></thead>
          <tbody>
            {x.holders.map((h) => (
              <tr key={h.employeeId}>
                <td>{h.name}</td><td>{h.granted}</td><td>{h.vested}</td>
                <td><Money value={h.value} size="sm" /></td>
                <td>{h.next === null ? t("swDesk.equityFull")
                  : t("swDesk.equityNext", { units: String(h.next.units),
                    day: day(h.next.on) })}
                </td>
                {pool !== null && <td>{h.poolShare === null ? ""
                  : <Money value={h.poolShare} size="sm" />}</td>}
              </tr>))}
          </tbody>
        </table>
      </div>
      {pool !== null && <p className={s.meta}><Msg k="swDesk.equityPool"
        vars={{ year: String(pool.year), day: day(pool.enteredOn) }}
        nodes={{ amount: <Money value={fils(BigInt(pool.amount))}
          size="sm" /> }} /></p>}
      <div className={s.actions}>
        {x.reviewedOn === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ idea: IDEA, kind: "share-review",
              ref: x.plan.id }, t("swDesk.equityToastReviewed"))}>
            {t("swDesk.equityReviewBtn")}</button>)}
        {x.askedTaskId === null ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.book(task, { idea: IDEA, kind: "share-ask",
              ref: x.plan.id }, t("swDesk.equityToastAsk"))}>
            {t("swDesk.equityAskBtn")}</button>
        ) : <Pill>{t("swDesk.equityAsked")}</Pill>}
        <DownloadDoc filename={`share-plan-${x.plan.id}`}
          doc={() => planDoc(x, c.asOf)} />
      </div>
    </li>
  );
}
