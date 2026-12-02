import { scrubReport } from "@payroll/monitor";
import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Drawer } from "../ui/Drawer";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import type { ErrorGroup } from "@payroll/monitor";
import { Tabs } from "./Tabs";
import { useMon } from "./useMon";
import m from "./monitor.module.css";

const COLS = ["msg", "first", "last", "count", "seat", "route"] as const;

/**
 * `#/monitor`: errors grouped by fingerprint (first seen, last seen,
 * count, seats, page), the alerts the rules fired, and a button that
 * sends one made-up error. A drawer says how each count is made.
 */
export function ErrorsPage() {
  const o = useMon();
  const { say } = o;
  const toast = useToast();
  const [open, setOpen] = useState<ErrorGroup | null>(null);
  if (!o.work) return <Outside />;
  const send = (): void => {
    const r = scrubReport({ kind: "TypeError", message: "Cannot read " +
      "properties of undefined (reading 'items')", route: "/people/emp-001",
    release: "demo", tenant: "demo", userId: o.me, seat: "it",
    at: `${o.asOf}T09:30:00.000Z` });
    if (r === null) return;
    o.add({ kind: "report", report: r });
    toast.show(say("e.sent"));
  };
  const alerts = o.view.fired;
  return (
    <div className={m.page}>
      <PageHead title={say("e.title")} lede={say("e.lede")} />
      <Tabs here="errors" />
      <Card as="section" ariaLabel={say("e.title")} container>
        <div className={m.body}>
          <p className={m.note}>{say("demo")}</p>
          <p className={m.note}>{say("noPay")}</p>
          {o.view.groups.length === 0 ? <p className={m.note}>
            {say("e.none")}</p> : (
            <div className={m.scroll} role="region" tabIndex={0}
              aria-label={say("e.title")}>
              <table className={m.table} data-testid="mon-groups">
                <thead><tr>
                  {COLS.map((k) => <th key={k} scope="col">
                    {say(`e.col.${k}` as const)}</th>)}
                  <th scope="col">{say("e.col.how")}</th>
                </tr></thead>
                <tbody>{o.view.groups.map((g) => (
                  <tr key={g.fingerprint}>
                    <td>{g.message}<br /><span className={m.mono}>
                      {g.fingerprint}</span></td>
                    <td>{o.day(g.firstSeen)}</td>
                    <td>{o.day(g.lastSeen)}</td>
                    <td data-testid="mon-count">{g.count}</td>
                    <td>{g.seats.join(", ")}</td>
                    <td className={m.mono}>{g.routes.join(", ")}</td>
                    <td><button type="button"
                      className={`${b.btn} ${b.secondary}`}
                      onClick={() => setOpen(g)}>{say("e.how")}</button></td>
                  </tr>))}
                </tbody>
              </table>
            </div>)}
        </div>
      </Card>
      <Card as="section" labelledBy="alerts-title" container>
        <div className={m.body}>
          <SectionHeader id="alerts-title" level={2}
            title={say("e.alerts")} />
          {alerts.length === 0 ? <p className={m.note}>{say("u.noIncidents")}
          </p> : (
            <ul className={m.list} data-testid="mon-alerts">
              {alerts.map((f) => (
                <li key={`${f.ruleId}${f.fingerprint}${f.at}`}
                  className={m.item}>
                  <span className={m.main}>{f.reason === "new"
                    ? say("e.alertNew", { fp: f.fingerprint })
                    : say("e.alertRepeat", { fp: f.fingerprint,
                      n: f.total })}
                  <span className={m.note}> {o.day(f.at)}</span></span>
                </li>))}
            </ul>)}
          <p className={m.note}>{say("e.sendHelp")}</p>
          <div className={m.acts}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={send}>{say("e.send")}</button>
          </div>
        </div>
      </Card>
      <Drawer open={open !== null} onClose={() => setOpen(null)}
        title={open === null ? "" : say("e.howTitle",
          { fp: open.fingerprint })} lede={say("demo")}>
        {open !== null && <p>{say("e.howText", { reports: open.reports,
          count: open.count, people: open.people })}</p>}
      </Drawer>
      <PageFoot />
    </div>
  );
}
