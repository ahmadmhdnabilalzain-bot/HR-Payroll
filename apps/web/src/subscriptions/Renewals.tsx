import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import type { Cell } from "../lib/csv";
import b from "../ui/button.module.css";
import { ReportPage } from "../ui/templates";
import { Back, Page, Status, Tabs } from "./Bits";
import { reminderExplain } from "./explain-bill";
import type { Contract } from "./model";
import type { Subs } from "./useSubs";
import { daysLeft, planOf, reminderOpen, remindDays, shownState }
  from "./world";
import s from "./subscriptions.module.css";

/**
 * `#/subscriptions/renewals`: every contract's term end and the days
 * left, flagged when it is inside the reminder window (a month before by
 * default, set by the industry template). `#/subscriptions/renewals/<id>`
 * renews one contract.
 */
export function Renewals(p: { subs: Subs; id?: string }) {
  const { subs } = p;
  if (p.id !== undefined) return <RenewalPage subs={subs} id={p.id} />;
  const { say, today } = subs;
  const rows = [...subs.p.contracts].sort((a, c) =>
    a.endDate.localeCompare(c.endDate));
  const cell = (c: Contract): Cell[] => {
    const left = daysLeft(c, today);
    const open = reminderOpen(c, today, remindDays(c));
    return [`${c.ref} ${c.party.name}`, c.planName, subs.day(c.endDate),
      left, say(`rn.s.${shownState(c, today)}`),
      open ? say("rn.reminder") : ""];
  };
  const soon = rows.filter((c) => reminderOpen(c, today, remindDays(c)));
  const cards = (
    <section aria-label={say("rn.dueTitle")}>
      <h2 className={s.h2}>{say("rn.dueTitle")}</h2>
      {soon.length === 0 && <p className={s.muted}>{say("rn.dueNone")}</p>}
      <ul className={s.rows}>
        {soon.map((c) => (
          <li key={c.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("subscriptions", "renewals", c.id)}>
                <strong>{c.ref}</strong></a>
              <span>{c.party.name}</span>
              <span className={s.muted}>{say("rn.dueLine", {
                n: daysLeft(c, today), end: subs.day(c.endDate) })}</span>
            </div>
            <div className={s.rowSide}>
              <Status state="paused" word={say("rn.reminder")} /></div>
          </li>))}
      </ul>
    </section>);
  return (
    <ReportPage id="subs-renewals-title" chart={cards} title={say("rn.title")}
      period={say("rn.asOf", { day: subs.day(today) })}
      columns={[{ label: say("rn.contract") }, { label: say("rn.plan") },
        { label: say("rn.end") }, { label: say("rn.left"), end: true },
        { label: say("rn.state") }, { label: say("rn.flag") }]}
      rows={rows.map(cell)}
      note={rows.length === 0 ? say("rn.none") : say("rn.note")}
      csvName="subscription-renewals.csv"
      crumbs={[{ label: say("tab.home"), href: hrefOf("subscriptions") }]}
      rowHref={(k) => {
        const c = rows[k];
        return c === undefined ? undefined
          : hrefOf("subscriptions", "renewals", c.id);
      }} />
  );
}

function RenewalPage(p: { subs: Subs; id: string }) {
  const { subs } = p;
  const { say, today, me } = subs;
  const c = subs.p.contracts.find((x) => x.id === p.id);
  const plan = c === undefined ? undefined : planOf(subs.p, c.planId);
  const [months, setMonths] = useState<string>(String(plan?.termMonths ?? 12));
  if (c === undefined) {
    return <Page title={say("rn.title")}><Tabs at="renewals" say={say} />
      <p className={s.muted}>{say("rn.gone")}</p>
      <Back say={say} k="rn.back" rest={["renewals"]} /></Page>;
  }
  const n = Number(months);
  const ok = Number.isSafeInteger(n) && n >= 1 && n <= 120 &&
    c.state !== "cancelled";
  const days = remindDays(c);
  const left = daysLeft(c, today);
  const open = reminderOpen(c, today, days);
  return (
    <Page title={say("rn.pageTitle", { ref: c.ref })}>
      <Tabs at="renewals" say={say} />
      <p>{c.party.name}, {c.planName}</p>
      <p>
        <Status state={shownState(c, today)}
          word={say(`rn.s.${shownState(c, today)}`)} />{" "}
        <Explainable explanation={reminderExplain(c, left, days, open,
          say)}>{say("rn.endLine", { end: subs.day(c.endDate),
          n: left })}</Explainable>
      </p>
      <p className={s.muted}>{open ? say("rn.inWindow", { days })
        : say("rn.outWindow", { days })}</p>
      <p className={s.muted}>{say("rn.renewedTimes", { n: c.renewals })}</p>
      {c.state === "cancelled"
        ? <p className={s.note}>{say("rn.cancelled")}</p>
        : <div className={s.form}>
          <label className={s.field}>{say("rn.months")}
            <input value={months} inputMode="numeric" dir="ltr"
              onChange={(e) => setMonths(e.target.value)} /></label>
          {!ok && <p className={s.error} role="alert">
            {say("rn.badMonths")}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!ok} onClick={() => subs.act({ type: "subs-renew",
                id: c.id, termMonths: n, by: me, on: today })}>
              {say("rn.renew")}</button>
            <a className={`${b.btn} ${b.quiet}`} href={hrefOf(
              "subscriptions", "contracts", c.id)}>{say("rn.cancelLink")}</a>
          </div>
        </div>}
      <Back say={say} k="rn.back" rest={["renewals"]} />
    </Page>
  );
}
