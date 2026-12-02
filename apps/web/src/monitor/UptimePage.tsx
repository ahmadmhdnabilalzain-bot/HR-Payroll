import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Drawer } from "../ui/Drawer";
import { PageFoot, PageHead } from "../ui/templates";
import { Tabs } from "./Tabs";
import { useMon } from "./useMon";
import m from "./monitor.module.css";

const TONE = { up: "positive", down: "critical", unknown: "neutral" } as const;

/** `#/monitor/uptime`: status, share up, down periods, and the rule. */
export function UptimePage() {
  const o = useMon();
  const { say } = o;
  const [how, setHow] = useState(false);
  if (!o.work) return <Outside />;
  const u = o.uptime;
  return (
    <div className={m.page}>
      <PageHead title={say("u.title")} lede={say("u.lede")} />
      <Tabs here="uptime" />
      <Card as="section" ariaLabel={say("u.title")} container>
        <div className={m.body}>
          <p className={m.note}>{say("demo")}</p>
          <p className={m.note}>{say("noPay")}</p>
          <p data-testid="up-status"><StatusChip tone={TONE[u.status]}>
            {say(`u.status.${u.status}` as const)}</StatusChip></p>
          <p data-testid="up-share">{say("u.share", { pct: u.upPercent,
            n: u.checks })}</p>
          {u.lastCheck !== null && <p className={m.note}>
            {say("u.last", { when: `${o.day(u.lastCheck)} ${
              o.time(u.lastCheck)}` })}</p>}
          <p className={m.note}>{say("u.spec")}</p>
          <div className={m.acts}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setHow(true)}>{say("u.how")}</button>
          </div>
        </div>
      </Card>
      <Card as="section" ariaLabel={say("u.incidents")} informational>
        <div className={m.body}>
          <SectionHeader level={2} title={say("u.incidents")} />
          {u.incidents.length === 0 ? <p className={m.note}>
            {say("u.noIncidents")}</p> : (
            <ul className={m.list} data-testid="up-incidents">
              {u.incidents.map((i) => (
                <li key={i.from} className={m.item}>{say("u.incident", {
                  from: `${o.day(i.from)} ${o.time(i.from)}`, n: i.checks,
                  to: i.to === null ? say("u.still")
                    : say("u.until", { when: `${o.day(i.to)} ${
                      o.time(i.to)}` }) })}</li>))}
            </ul>)}
        </div>
      </Card>
      <Drawer open={how} onClose={() => setHow(false)}
        title={say("u.how")} lede={say("demo")}>
        <p>{say("u.howText")}</p>
      </Drawer>
      <PageFoot />
    </div>
  );
}
