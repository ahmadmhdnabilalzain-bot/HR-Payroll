import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, CHIP, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import type { Subs } from "./useSubs";
import { nextPeriod, shownState, type Shown } from "./world";
import s from "./subscriptions.module.css";

const FILTERS: ("all" | Shown)[] = ["all", "active", "paused", "cancelled",
  "ended"];

/** `#/subscriptions/contracts`: every contract, by where it stands. */
export function ContractList(p: { subs: Subs }) {
  const { subs } = p;
  const { say, today } = subs;
  const [filter, setFilter] = useState<"all" | Shown>("all");
  const rows = subs.p.contracts.filter((c) => filter === "all" ||
    shownState(c, today) === filter);
  return (
    <Page title={say("co.title")}>
      <Tabs at="contracts" say={say} />
      <p className={s.muted}>{say("co.intro")}</p>
      {mayWork(subs.seat) && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("subscriptions", "contracts", "new")}>
          {say("co.add")}</a>
      </div>}
      <div className={s.actions} role="group" aria-label={say("co.filter")}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={`${b.btn} ${filter === f ? b.primary : b.quiet}`}
            onClick={() => setFilter(f)}>{say(`cs.${f}`)}</button>))}
      </div>
      {rows.length === 0 && <p className={s.muted}>{say("co.none")}</p>}
      <ul className={s.rows}>
        {rows.map((c) => {
          const st = shownState(c, today);
          const n = c.state === "cancelled" ? null : nextPeriod(c);
          return (
            <li key={c.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("subscriptions", "contracts", c.id)}>
                  <strong>{c.ref}</strong></a>
                <span>{c.party.name}</span>
                <span className={s.muted}>{subs.lang === "ar"
                  ? c.planNameAr : c.planName}, {say(`cy.${c.cycle}`)}
                </span>
                <span className={s.muted}>{say("co.dates", {
                  next: n === null ? "-" : subs.day(n.from),
                  end: subs.day(c.endDate) })}</span>
              </div>
              <div className={s.rowSide}>
                <Status state={CHIP[st]!} word={say(`cs.${st}`)} />
                <Amt n={c.price} />
              </div>
            </li>);
        })}
      </ul>
    </Page>
  );
}
