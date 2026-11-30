import { useMemo } from "react";
import { hrefOf } from "../../demo/route";
import { demoCompany } from "../../tenant/company";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import { useReferrals } from "../../people/referrals/load";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { personFor } from "../../demo/time-off";
import { useDesk } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { placementsDoc } from "./doc";
import {
  claimTask,
  IDEA,
  OUTCOME_WORD,
  placementsOf,
  STATE_WORD,
  totalOnHold,
  type Placement,
} from "./model";

/**
 * `#/desk/agency`: each agency placement with the guarantee written in
 * the agreement. A person who leaves inside it holds the agency's fee
 * as a proposal and opens a follow-up task for a credit note or a
 * replacement. HR and the General manager only; amounts follow Hide
 * amounts. Nothing here pays or withholds money: finance does.
 */
export function Agency(p: { rest: string[] }) {
  const c = useDesk();
  const { state } = useDemo();
  const ledger = useReferrals().rows;
  const co = useMemo(() => demoCompany(), []);
  const all = placementsOf(c, state, ledger, (id) =>
    co.employees.find((e) => e.id === id)?.basicMonthly ?? null);
  const [key] = p.rest;
  const list = key === undefined ? all : all.filter((x) => x.key === key);
  const left = all.filter((x) => x.state === "left-inside").length;
  return (
    <Page id="agency" title="Agency placements"
      state={left > 0 ? { word: `${String(left)} left inside`,
        tone: "warning" } : { word: all.length === 0 ? "No placements"
        : "Within guarantee" }}
      lede="Each hire from a recruitment agency, the guarantee in the
        agreement, and what happens if the person leaves inside it."
      {...(key === undefined ? {} : { back: { label: "Agency placements",
        href: hrefOf("desk", "agency") } })}
      actions={<DownloadDoc filename="agency-placements"
        doc={() => placementsDoc(all, c.asOf)} />}>
      <Strip items={[["Placements", all.length],
        ["Inside the guarantee", all.filter((x) => x.state === "inside")
          .length],
        ["Left inside it", all.filter((x) => x.state === "left-inside")
          .length],
        ["Fee on hold", <Money key="h" value={totalOnHold(all)}
          size="md" />]]} />
      {list.length === 0 ? <p className={s.muted}>No agency placements.</p>
        : (
          <ul className={s.list} aria-label="Placements">
            {list.map((x) => <Card key={x.key} p={x} />)}
          </ul>)}
      <Basis>Read from: the fees ledger (who was hired through an agency
        and the fee), the staff list (start and leaving dates) and the
        guarantee days the company entered from each agreement. A proposal
        only; the agreement's own words decide.</Basis>
    </Page>
  );
}

function Card(p: { p: Placement }) {
  const x = p.p;
  const c = useDesk();
  const act = useDo();
  const day = (iso: string): string => formatDate(iso, "en");
  const task = claimTask(x, c.asOf);
  const assignee = personFor(c.d, "hr");
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("agency", x.key))}>
            {x.name}</a></h2>
        <Pill strong={x.state === "left-inside"}>{STATE_WORD[x.state]}</Pill>
      </div>
      <p className={s.meta}>{x.role}, from {x.agency}. Started{" "}
        {day(x.startOn)}; guarantee {String(x.guaranteeDays)} days, to{" "}
        {day(x.guaranteeEnds)} ({x.agreementRef}).
        {x.state === "inside" ? ` ${String(x.daysLeft)} days left.` : ""}
        {x.leftOn !== null ? ` Left ${day(x.leftOn)}.` : ""}</p>
      <p className={s.meta}>Fee <Money value={x.fee} size="sm" />
        {x.outcome !== null ? `. ${OUTCOME_WORD[x.outcome]}.`
          : x.held ? ". Held." : "."}</p>
      {x.state === "left-inside" && x.outcome === null && (
        <div className={s.actions}>
          {!x.held && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ idea: IDEA, kind: "agency-hold",
                ref: x.key }, "Fee held, as a proposal.")}>
              Hold the fee</button>)}
          {x.claimTaskId === null && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.book({ title: task.title,
                assigneeId: assignee, dueDate: task.dueDate,
                note: task.note }, { idea: IDEA, kind: "agency-claim",
                ref: x.key }, "Follow-up booked as a task.")}>
              Book the follow-up</button>)}
          {x.claimTaskId !== null && (
            <>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act.log({ idea: IDEA, kind:
                  "agency-settle", ref: x.key, data: { outcome:
                    "credit" } }, "Credit note recorded.")}>
                Credit note received</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act.log({ idea: IDEA, kind:
                  "agency-settle", ref: x.key, data: { outcome:
                    "replacement" } }, "Replacement recorded.")}>
                Replacement found</button>
            </>)}
        </div>)}
    </li>
  );
}
