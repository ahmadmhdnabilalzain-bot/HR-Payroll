import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { addDaysIso, financeOf, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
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
  const c = useDeskLite();
  const { state } = useDemo();
  const all = standings(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all
    : all.filter((x) => x.vendor.id === id);
  return (
    <Page id="vendors" title="Outsourced vendors"
      state={all.some(owing) ? { word: `${String(all.filter(owing).length)} `
        + "below share", tone: "warning" } : { word: "At agreed share",
        tone: "success" }}
      lede="The hours each vendor's agreement says against the people
        counted at the door this month, and what is short."
      {...(id === undefined ? {} : { back: { label: "Outsourced vendors",
        href: hrefOf("desk", "vendors") } })}
      actions={<DownloadDoc filename="vendor-hours"
        doc={() => standingsDoc(all, c.asOf)} />}>
      <Strip items={[["Vendors", all.length],
        ["Below the agreed share", all.filter(owing).length],
        ["Hours short", all.reduce((n, x) => n + x.missed, 0)],
        ["Proposed to finance", <Money key="t" size="md"
          value={totalProposed(all)} />]]} />
      <ul className={s.list} aria-label="Vendors">
        {shown.map((x) => <Card key={x.vendor.id} x={x} />)}
      </ul>
      <Basis>Read from: each vendor's agreement as the company entered
        it (people, hours, rate, agreed share) and the check-ins at the
        premises: people and hours, never names. There is no scanner in
        this demo: the code is what a scan at the door would read, and
        the days shown are sample records. A deduction is only a
        proposal; the agreement and finance decide.</Basis>
    </Page>
  );
}

function Card(p: { x: Standing }) {
  const { x } = p;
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
        <Pill strong={!x.met}>{x.met ? "At or above the agreed share"
          : "Below the agreed share"}</Pill>
      </div>
      <p className={s.meta}>{x.vendor.service}. {x.vendor.agreementRef}:{" "}
        {String(x.vendor.people)} people, {String(x.vendor.hoursEach)}{" "}
        hours each a working day, agreed share {String(x.vendor.slaPercent)}
        {" "}in 100.</p>
      <p>{String(x.checked)} of {String(x.contracted)} agreed hours counted
        over {String(x.days)} working days: {percentWords(x.coverageTenths)}
        {" "}in 100. {String(x.missed)} hours short.</p>
      <p className={s.meta}>Check-in code this month:{" "}
        <code>{x.vendor.code}</code></p>
      {x.shortDays.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}
            aria-label={`Short days: ${x.vendor.name}`}>
            <thead><tr><th>Day</th><th>People counted</th>
              <th>Hours counted</th><th>Hours short</th></tr></thead>
            <tbody>
              {x.shortDays.map((y) => (
                <tr key={y.date}><td>{day(y.date)}</td><td>{y.people}</td>
                  <td>{y.hours}</td><td>{y.short}</td></tr>))}
            </tbody>
          </table>
        </div>)}
      {owing(x) && (
        <p>{x.proposedHours === null ? "Proposed deduction"
          : `Proposed to finance (${String(x.proposedHours)} hours)`} at
          the agreed rate: <Money value={x.proposal} size="md" /></p>)}
      {x.proposedHours !== null && x.proposedHours !== x.missed && (
        <p className={s.meta}>Counted since: {String(x.missed)} hours
          short. The figure finance was asked about has not changed.</p>)}
      <div className={s.actions}>
        {owing(x) && x.proposedTaskId === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.book(task, { idea: IDEA,
              kind: "vendor-propose", ref: x.vendor.id,
              data: { hours: x.missed } },
            "Proposal sent to finance as a task.")}>
            Propose to finance</button>)}
        {x.proposedTaskId !== null && x.answer === null && (
          <>
            <Pill>Waiting for finance</Pill>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ idea: IDEA, kind: "vendor-answer",
                ref: x.vendor.id, data: { answer: "signed-off" } },
              "Finance's sign-off recorded.")}>
              Finance signed it off</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => act.log({ idea: IDEA, kind: "vendor-answer",
                ref: x.vendor.id, data: { answer: "declined" } },
              "Finance's decline recorded.")}>Finance declined it</button>
          </>)}
        {x.answer !== null && <Pill strong>{x.answer === "signed-off"
          ? "Signed off by finance" : "Declined by finance"}</Pill>}
      </div>
      <form className={s.row} onSubmit={(e) => {
        e.preventDefault();
        act.log({ idea: IDEA, kind: "vendor-checkin", ref: x.vendor.id,
          data: { date: c.asOf, people: Number(people),
            hours: Number(hours) } }, "Today's check-in recorded.");
      }}>
        <label className={s.field}>People counted today
          <input className={s.input} type="number" min={0} max={999}
            value={people} onChange={(e) => setPeople(e.target.value)} />
        </label>
        <label className={s.field}>Hours counted today
          <input className={s.input} type="number" min={0} max={9999}
            value={hours} onChange={(e) => setHours(e.target.value)} />
        </label>
        <button type="submit" className={`${b.btn} ${b.quiet}`}>
          Record today's check-in</button>
      </form>
    </li>
  );
}
