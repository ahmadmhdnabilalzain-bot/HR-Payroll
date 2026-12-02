import { useLocale } from "../../i18n/LocaleProvider";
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
import {
  Avatar, Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import {
  Briefcase, HandCoins, LogOut, ShieldCheck,
} from "../../ui/kit/icons";
import { personFor } from "../../demo/time-off";
import { useDesk } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Msg, Page, useDo } from "../ui";
import s from "./Agency.module.css";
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
  const { t } = useLocale();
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
    <Page id="agency" title={t("swDesk.agencyTitle")}
      state={left > 0 ? { word: t("swW2F.agencyLeftInside",
        { count: String(left) }), tone: "warning" }
        : { word: all.length === 0 ? t("swW2F.agencyNoPlacements")
          : t("swW2F.agencyWithin") }}
      lede={t("swDesk.agencyLede")}
      {...(key === undefined ? {} : { back: { label:
        t("swDesk.agencyTitle"),
        href: hrefOf("desk", "agency") } })}
      actions={<DownloadDoc filename="agency-placements"
        doc={() => placementsDoc(all, c.asOf)} />}>
      <ul className={s.totals}>
        <li><StatTile flat icon={Briefcase}
          label={t("swDesk.agencyStatPlacements")} value={all.length} />
        </li>
        <li><StatTile flat icon={ShieldCheck}
          label={t("swDesk.agencyStatInside")}
          value={all.filter((x) => x.state === "inside").length} />
        </li>
        <li><StatTile flat icon={LogOut}
          label={t("swDesk.agencyStatLeft")}
          value={all.filter((x) => x.state === "left-inside").length} />
        </li>
        <li><StatTile flat icon={HandCoins}
          label={t("swDesk.agencyStatHold")}
          value={<Money value={totalOnHold(all)} size="md" />} />
        </li>
      </ul>
      {list.length === 0 ? <p className={s.muted}>{t("swDesk.agencyEmpty")}</p>
        : (
          <ul className={s.list} aria-label={t("swDesk.agencyStatPlacements")}>
            {list.map((x) => <PlacementCard key={x.key} p={x} />)}
          </ul>)}
      <Basis>{t("swDesk.agencyBasis")}</Basis>
    </Page>
  );
}

function PlacementCard(p: { p: Placement }) {
  const x = p.p;
  const { t } = useLocale();
  const c = useDesk();
  const act = useDo();
  const day = (iso: string): string => formatDate(iso, "en");
  const task = claimTask(x, c.asOf);
  const assignee = personFor(c.d, "hr");
  return (
    <Card as="li" container>
      <SectionHeader
        title={(
          <span className={s.who}>
            <Avatar id={x.employeeId ?? x.key} name={x.name} size={32} />
            <a href={itemHref("desk", deskItemId("agency", x.key))}>
              {x.name}</a>
          </span>)}
        action={<StatusChip tone={x.state === "left-inside"
          ? "attention" : "neutral"}>{STATE_WORD[x.state]}</StatusChip>} />
      <p className={s.meta}>{[t("swDesk.agencyMeta", { role: x.role,
        agency: x.agency, start: day(x.startOn),
        days: String(x.guaranteeDays), end: day(x.guaranteeEnds),
        ref: x.agreementRef }),
      x.state === "inside" ? t("swDesk.agencyDaysLeft",
        { n: String(x.daysLeft) }) : "",
      x.leftOn !== null ? t("swDesk.agencyLeftOn",
        { day: day(x.leftOn) }) : ""].filter((z) => z !== "").join(" ")}</p>
      <p className={s.meta}><Msg k="swDesk.agencyFee" nodes={{ amount:
        <Money value={x.fee} size="sm" /> }} />
        {x.outcome !== null ? `. ${OUTCOME_WORD[x.outcome]}.`
          : x.held ? `. ${t("swDesk.agencyHeld")}.` : "."}</p>
      {x.state === "left-inside" && x.outcome === null && (
        <div className={s.actions}>
          {!x.held && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ idea: IDEA, kind: "agency-hold",
                ref: x.key }, t("swDesk.agencyToastHold"))}>
              {t("swDesk.agencyHoldBtn")}</button>)}
          {x.claimTaskId === null && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.book({ title: task.title,
                assigneeId: assignee, dueDate: task.dueDate,
                note: task.note }, { idea: IDEA, kind: "agency-claim",
                ref: x.key }, t("swDesk.agencyToastBook"))}>
              {t("swDesk.agencyBookBtn")}</button>)}
          {x.claimTaskId !== null && (
            <>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act.log({ idea: IDEA, kind:
                  "agency-settle", ref: x.key, data: { outcome:
                    "credit" } }, t("swDesk.agencyToastCredit"))}>
                {t("swDesk.agencyCreditBtn")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act.log({ idea: IDEA, kind:
                  "agency-settle", ref: x.key, data: { outcome:
                    "replacement" } }, t("swDesk.agencyToastReplace"))}>
                {t("swDesk.agencyReplaceBtn")}</button>
            </>)}
        </div>)}
    </Card>
  );
}
