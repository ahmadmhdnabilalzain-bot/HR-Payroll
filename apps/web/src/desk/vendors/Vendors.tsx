import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatTile, StatusChip } from "../../ui/kit";
import { Building2, Clock, HandCoins, TriangleAlert } from "../../ui/kit/icons";
import { addDaysIso, financeOf, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Msg, Page, useDo } from "../ui";
import s from "../desk.module.css";
import k from "./Vendors.module.css";
import { standingsDoc } from "./doc";
import { IDEA, owing, percentWords, standings, totalProposed,
  type Standing } from "./model";

/**
 * `#/desk/vendors`: for each outsourced vendor, the hours its agreement
 * says against the people counted at the door this month. A vendor below
 * the agreed share has its missed hours worked out at the agreed rate as
 * a proposal; one tap sends it to finance as a task, and finance's
 * answer is recorded. Vendor staff are counted, never named. Amounts
 * follow Hide amounts. Nothing here deducts or pays.
 */
export function Vendors(p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const { state } = useDemo();
  const all = standings(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all
    : all.filter((x) => x.vendor.id === id);
  return (
    <Page id="vendors" title={t("swDesk.vendorsTitle")}
      state={all.some(owing) ? { word: t("swW2F.vendorsBelowN",
        { count: String(all.filter(owing).length) }), tone: "warning" }
        : { word: t("swW2F.vendorsAtShare"), tone: "success" }}
      lede={t("swDesk.vendorsLede")}
      {...(id === undefined ? {} : { back: { label:
        t("swDesk.vendorsTitle"),
        href: hrefOf("desk", "vendors") } })}
      actions={<DownloadDoc filename="vendor-hours"
        doc={() => standingsDoc(all, c.asOf)} />}>
      <div className={k.stack}>
        <div className={k.totals}>
          <StatTile flat icon={Building2}
            label={t("swDesk.vendorsStatVendors")} value={all.length} />
          <StatTile flat icon={TriangleAlert} tone="attention"
            label={t("swDesk.vendorsBelow")}
            value={all.filter(owing).length} />
          <StatTile flat icon={Clock}
            label={t("swDesk.vendorsStatShort")}
            value={all.reduce((n, x) => n + x.missed, 0)} />
          <StatTile flat icon={HandCoins}
            label={t("swDesk.vendorsStatProposed")}
            value={<Money size="md" value={totalProposed(all)} />} />
        </div>
        <ul className={k.list} aria-label={t("swDesk.vendorsStatVendors")}>
          {shown.map((x) => <VendorCard key={x.vendor.id} x={x} />)}
        </ul>
      </div>
      <Basis>{t("swDesk.vendorsBasis")}</Basis>
    </Page>
  );
}

function VendorCard(p: { x: Standing }) {
  const { x } = p;
  const { t } = useLocale();
  const c = useDeskLite();
  const act = useDo();
  const [people, setPeople] = useState(String(x.vendor.people));
  const [hours, setHours] = useState(String(x.vendor.people *
    x.vendor.hoursEach));
  const day = (iso: string): string => formatDate(iso, "en");
  const task = {
    title: `Sign off or decline a vendor deduction: ${x.vendor.name}`,
    assigneeId: financeOf(c, personFor(c.d, "gm")),
    dueDate: addDaysIso(c.asOf, 7),
    note: `${x.vendor.name} was ${String(x.missed)} hours short of ` +
      `${String(x.contracted)} agreed hours from ${day(x.from)} to ` +
      `${day(x.to)} under ${x.vendor.agreementRef}. The proposal is ` +
      "the missed hours at the agreed rate. Check the agreement first." };
  return (
    <Card as="li" container>
      <SectionHeader
        title={(
          <a href={itemHref("desk", deskItemId("vendors", x.vendor.id))}>
            {x.vendor.name}</a>)}
        action={<StatusChip tone={x.met ? "positive" : "attention"}>
          {x.met ? t("swDesk.vendorsAtOrAbove")
            : t("swDesk.vendorsBelow")}</StatusChip>} />
      <p className={k.meta}>{t("swDesk.vendorsMeta", {
        service: x.vendor.service, ref: x.vendor.agreementRef,
        people: String(x.vendor.people),
        hours: String(x.vendor.hoursEach),
        sla: String(x.vendor.slaPercent) })}</p>
      <p className={k.body}>{t("swDesk.vendorsCounted", {
        checked: String(x.checked), contracted: String(x.contracted),
        days: String(x.days), pct: percentWords(x.coverageTenths),
        missed: String(x.missed) })}</p>
      <p className={k.meta}><Msg k="swDesk.vendorsCode" nodes={{ code:
        <code>{x.vendor.code}</code> }} /></p>
      {x.shortDays.length > 0 && (
        <div className={k.scroll}>
          <table className={k.grid}
            aria-label={t("swDesk.vendorsShortDays",
              { name: x.vendor.name })}>
            <thead><tr><th>{t("swDesk.vendorsColDay")}</th>
              <th>{t("swDesk.vendorsColPeople")}</th>
              <th>{t("swDesk.vendorsColHours")}</th>
              <th>{t("swDesk.vendorsColShort")}</th></tr></thead>
            <tbody>
              {x.shortDays.map((y) => (
                <tr key={y.date}><td>{day(y.date)}</td><td>{y.people}</td>
                  <td>{y.hours}</td><td>{y.short}</td></tr>))}
            </tbody>
          </table>
        </div>)}
      {owing(x) && (
        <p className={k.body}>{x.proposedHours === null
          ? <Msg k="swDesk.vendorsPropDraft"
            nodes={{ amount: <Money value={x.proposal} size="md" /> }} />
          : <Msg k="swDesk.vendorsPropSent" vars={{
            hours: String(x.proposedHours) }} nodes={{ amount:
            <Money value={x.proposal} size="md" /> }} />}</p>)}
      {x.proposedHours !== null && x.proposedHours !== x.missed && (
        <p className={k.meta}>{t("swDesk.vendorsSince",
          { missed: String(x.missed) })}</p>)}
      <div className={s.actions}>
        {owing(x) && x.proposedTaskId === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.book(task, { idea: IDEA,
              kind: "vendor-propose", ref: x.vendor.id,
              data: { hours: x.missed } },
            t("swDesk.vendorsToastPropose"))}>
            {t("swDesk.vendorsProposeBtn")}</button>)}
        {x.proposedTaskId !== null && x.answer === null && (
          <>
            <StatusChip tone="info">{t("swDesk.vendorsWaiting")}</StatusChip>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ idea: IDEA, kind: "vendor-answer",
                ref: x.vendor.id, data: { answer: "signed-off" } },
              t("swDesk.vendorsToastSigned"))}>
              {t("swDesk.vendorsSignedBtn")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => act.log({ idea: IDEA, kind: "vendor-answer",
                ref: x.vendor.id, data: { answer: "declined" } },
              t("swDesk.vendorsToastDeclined"))}>
              {t("swDesk.vendorsDeclinedBtn")}</button>
          </>)}
        {x.answer !== null && (
          <StatusChip tone={x.answer === "signed-off" ? "positive"
            : "attention"}>{x.answer === "signed-off"
            ? t("swDesk.vendorsSignedPill")
            : t("swDesk.vendorsDeclinedPill")}</StatusChip>)}
      </div>
      <form className={k.checkin} onSubmit={(e) => {
        e.preventDefault();
        act.log({ idea: IDEA, kind: "vendor-checkin", ref: x.vendor.id,
          data: { date: c.asOf, people: Number(people),
            hours: Number(hours) } },
        t("swDesk.vendorsToastCheckin"));
      }}>
        <label className={s.field}>{t("swDesk.vendorsFieldPeople")}
          <input className={s.input} type="number" min={0} max={999}
            value={people} onChange={(e) => setPeople(e.target.value)} />
        </label>
        <label className={s.field}>{t("swDesk.vendorsFieldHours")}
          <input className={s.input} type="number" min={0} max={9999}
            value={hours} onChange={(e) => setHours(e.target.value)} />
        </label>
        <button type="submit" className={`${b.btn} ${b.quiet}`}>
          {t("swDesk.vendorsCheckinBtn")}</button>
      </form>
    </Card>
  );
}
