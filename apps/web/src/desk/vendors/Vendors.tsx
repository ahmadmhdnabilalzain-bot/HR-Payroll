import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { addDaysIso, financeOf, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Msg, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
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
      <Strip items={[[t("swDesk.vendorsStatVendors"), all.length],
        [t("swDesk.vendorsBelow"), all.filter(owing).length],
        [t("swDesk.vendorsStatShort"), all.reduce((n, x) =>
          n + x.missed, 0)],
        [t("swDesk.vendorsStatProposed"), <Money key="t" size="md"
          value={totalProposed(all)} />]]} />
      <ul className={s.list} aria-label={t("swDesk.vendorsStatVendors")}>
        {shown.map((x) => <Card key={x.vendor.id} x={x} />)}
      </ul>
      <Basis>{t("swDesk.vendorsBasis")}</Basis>
    </Page>
  );
}

function Card(p: { x: Standing }) {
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
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("vendors", x.vendor.id))}>
            {x.vendor.name}</a></h2>
        <Pill strong={!x.met}>{x.met ? t("swDesk.vendorsAtOrAbove")
          : t("swDesk.vendorsBelow")}</Pill>
      </div>
      <p className={s.meta}>{t("swDesk.vendorsMeta", {
        service: x.vendor.service, ref: x.vendor.agreementRef,
        people: String(x.vendor.people),
        hours: String(x.vendor.hoursEach),
        sla: String(x.vendor.slaPercent) })}</p>
      <p>{t("swDesk.vendorsCounted", { checked: String(x.checked),
        contracted: String(x.contracted), days: String(x.days),
        pct: percentWords(x.coverageTenths),
        missed: String(x.missed) })}</p>
      <p className={s.meta}><Msg k="swDesk.vendorsCode" nodes={{ code:
        <code>{x.vendor.code}</code> }} /></p>
      {x.shortDays.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}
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
        <p>{x.proposedHours === null ? <Msg k="swDesk.vendorsPropDraft"
          nodes={{ amount: <Money value={x.proposal} size="md" /> }} />
          : <Msg k="swDesk.vendorsPropSent" vars={{
            hours: String(x.proposedHours) }} nodes={{ amount:
            <Money value={x.proposal} size="md" /> }} />}</p>)}
      {x.proposedHours !== null && x.proposedHours !== x.missed && (
        <p className={s.meta}>{t("swDesk.vendorsSince",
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
            <Pill>{t("swDesk.vendorsWaiting")}</Pill>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ idea: IDEA, kind: "vendor-answer",
                ref: x.vendor.id, data: { answer: "signed-off" } },
              t("swDesk.vendorsToastSigned"))}>
              {t("swDesk.vendorsSignedBtn")}</button>
            <DeclineControl label={t("swDesk.vendorsDeclinedBtn")}
              title={t("swDesk.vendorsDeclinedBtn")}
              submitLabel={t("swDesk.vendorsDeclinedBtn")}
              className={`${b.btn} ${b.quiet}`}
              onDecline={(why) => act.log({ idea: IDEA,
                kind: "vendor-answer", ref: x.vendor.id, note: why,
                data: { answer: "declined" } },
              t("swDesk.vendorsToastDeclined"))} />
          </>)}
        {x.answer !== null && <Pill strong>{x.answer === "signed-off"
          ? t("swDesk.vendorsSignedPill")
          : t("swDesk.vendorsDeclinedPill")}</Pill>}
        <DeclineReason reason={x.answer === "declined" && x.answerNote !==
          "" ? x.answerNote : null} />
      </div>
      <form className={s.row} onSubmit={(e) => {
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
    </li>
  );
}
