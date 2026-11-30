import { scrubReport } from "@payroll/monitor";
import { useState } from "react";
import { Page } from "../ledger/bits";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import type { ErrorGroup } from "@payroll/monitor";
import { Tabs } from "./Tabs";
import { useMon } from "./useMon";
import l from "../ledger/ledger.module.css";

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
    <Page>
      <PageHead title={say("e.title")} lede={say("e.lede")} />
      <Tabs here="errors" />
      <section className={l.card} aria-label={say("e.title")}>
        <p className={l.note}>{say("demo")}</p>
        <p className={l.note}>{say("noPay")}</p>
        {o.view.groups.length === 0 ? <p className={l.note}>
          {say("e.none")}</p> : (
          <div role="region" tabIndex={0} aria-label={say("e.title")}
            style={{ overflowX: "auto" }}>
            <table className={l.table} data-testid="mon-groups">
              <thead><tr>
                {(["msg", "first", "last", "count", "seat", "route"] as const)
                  .map((k) => <th key={k} scope="col">
                    {say(`e.col.${k}` as const)}</th>)}
                <th scope="col">{say("e.col.how")}</th>
              </tr></thead>
              <tbody>{o.view.groups.map((g) => (
                <tr key={g.fingerprint}>
                  <td>{g.message}<br /><span className={l.mono}>
                    {g.fingerprint}</span></td>
                  <td>{o.day(g.firstSeen)}</td>
                  <td>{o.day(g.lastSeen)}</td>
                  <td data-testid="mon-count">{g.count}</td>
                  <td>{g.seats.join(", ")}</td>
                  <td className={l.mono}>{g.routes.join(", ")}</td>
                  <td><button type="button"
                    className={`${b.btn} ${b.secondary}`}
                    onClick={() => setOpen(g)}>{say("e.how")}</button></td>
                </tr>))}
              </tbody>
            </table>
          </div>)}
      </section>
      <section className={l.card} aria-label={say("e.alerts")}>
        <h2 className={l.h2}>{say("e.alerts")}</h2>
        {alerts.length === 0 ? <p className={l.note}>{say("u.noIncidents")}
        </p> : (
          <ul className={l.list} data-testid="mon-alerts">
            {alerts.map((f) => (
              <li key={`${f.ruleId}${f.fingerprint}${f.at}`}
                className={l.item}>
                <span className={l.itemMain}>{f.reason === "new"
                  ? say("e.alertNew", { fp: f.fingerprint })
                  : say("e.alertRepeat", { fp: f.fingerprint,
                    n: f.total })}
                <span className={l.note}> {o.day(f.at)}</span></span>
              </li>))}
          </ul>)}
        <p className={l.note}>{say("e.sendHelp")}</p>
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={send}>{say("e.send")}</button>
        </div>
      </section>
      <Drawer open={open !== null} onClose={() => setOpen(null)}
        title={open === null ? "" : say("e.howTitle",
          { fp: open.fingerprint })} lede={say("demo")}>
        {open !== null && <p>{say("e.howText", { reports: open.reports,
          count: open.count, people: open.people })}</p>}
      </Drawer>
      <PageFoot />
    </Page>
  );
}
