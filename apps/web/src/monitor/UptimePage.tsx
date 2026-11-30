import { useState } from "react";
import { Page } from "../ledger/bits";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { PageFoot, PageHead } from "../ui/templates";
import { Tabs } from "./Tabs";
import { useMon } from "./useMon";
import l from "../ledger/ledger.module.css";

/** `#/monitor/uptime`: status, share up, down periods, and the rule. */
export function UptimePage() {
  const o = useMon();
  const { say } = o;
  const [how, setHow] = useState(false);
  if (!o.work) return <Outside />;
  const u = o.uptime;
  return (
    <Page>
      <PageHead title={say("u.title")} lede={say("u.lede")} />
      <Tabs here="uptime" />
      <section className={l.card} aria-label={say("u.title")}>
        <p className={l.note}>{say("demo")}</p>
        <p className={l.note}>{say("noPay")}</p>
        <p data-testid="up-status"><strong>
          {say(`u.status.${u.status}` as const)}</strong></p>
        <p data-testid="up-share">{say("u.share", { pct: u.upPercent,
          n: u.checks })}</p>
        {u.lastCheck !== null && <p className={l.note}>
          {say("u.last", { when: `${o.day(u.lastCheck)} ${
            o.time(u.lastCheck)}` })}</p>}
        <p className={l.note}>{say("u.spec")}</p>
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setHow(true)}>{say("u.how")}</button>
        </div>
      </section>
      <section className={l.card} aria-label={say("u.incidents")}
        data-static="">
        <h2 className={l.h2}>{say("u.incidents")}</h2>
        {u.incidents.length === 0 ? <p className={l.note}>
          {say("u.noIncidents")}</p> : (
          <ul className={l.list} data-testid="up-incidents">
            {u.incidents.map((i) => (
              <li key={i.from} className={l.item}>{say("u.incident", {
                from: `${o.day(i.from)} ${o.time(i.from)}`, n: i.checks,
                to: i.to === null ? say("u.still")
                  : say("u.until", { when: `${o.day(i.to)} ${
                    o.time(i.to)}` }) })}</li>))}
          </ul>)}
      </section>
      <Drawer open={how} onClose={() => setHow(false)}
        title={say("u.how")} lede={say("demo")}>
        <p>{say("u.howText")}</p>
      </Drawer>
      <PageFoot />
    </Page>
  );
}
