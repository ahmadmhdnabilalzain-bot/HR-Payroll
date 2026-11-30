import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { useToast } from "../ui/Toast";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Page } from "../ledger/bits";
import { consents, deliveries, queuedOf, type Delivery } from "./model";
import { useMsg } from "./useMsg";
import type { WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import x from "./messaging.module.css";

/**
 * `#/messaging/log`: every delivery (who, what kind, where it stands,
 * the reference and the demo clock), the consent record, and a drawer
 * that says why a delivery stands where it does. It holds no payslip,
 * no amount and no password, so Hide amounts has nothing to hide.
 */
export function LogPage() {
  const o = useMsg();
  const { say, log } = o;
  const toast = useToast();
  const [open, setOpen] = useState<Delivery | null>(null);
  if (!o.work) return <Outside />;
  const rows = deliveries(log).reverse();
  const waiting = queuedOf(log).length;
  const read = (): void => {
    o.add({ kind: "settle", results: [] });
    toast.show(say("l.readDone", { n: waiting }));
  };
  const state = (d: Delivery): string => say(`l.st.${d.state}` as WordKey);
  return (
    <Page>
      <PageHead title={say("l.title")} lede={say("l.lede")} />
      <section className={l.card} aria-label={say("l.title")}>
        <p className={l.note}>{say("c.demo")}</p>
        <p className={l.note}>{say("l.noPay")}</p>
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={waiting === 0} onClick={read}>{say("l.read")}</button>
        </div>
        {rows.length === 0 ? <Empty compact title={say("l.none")} /> : (
          <div className={x.scroll} role="region" tabIndex={0}
            aria-label={say("l.title")}>
            <table className={l.table} data-testid="msg-log">
              <thead><tr>
                {(["when", "who", "kind", "status", "ref", "phone"] as const)
                  .map((k) => <th key={k} scope="col">
                    {say(`l.col.${k}` as WordKey)}</th>)}
                <th scope="col">{say("l.col.why")}</th>
              </tr></thead>
              <tbody>{rows.map((d) => (
                <tr key={d.sent.ref}>
                  <td>{o.day(d.at)} {o.time(d.at)}</td>
                  <td>{o.who(d.sent.employee)}</td>
                  <td>{say(`k.${d.sent.mkind}` as WordKey)}</td>
                  <td data-testid="msg-state">{state(d)}</td>
                  <td className={l.mono}>{d.sent.ref}</td>
                  <td className={l.mono}>{d.sent.to.slice(-4)}</td>
                  <td><button type="button"
                    className={`${b.btn} ${b.secondary}`}
                    onClick={() => setOpen(d)}>{say("l.why")}</button></td>
                </tr>))}
              </tbody>
            </table>
          </div>)}
      </section>
      <section className={l.card} aria-label={say("l.consents")} data-static="">
        <h2 className={l.h2}>{say("l.consents")}</h2>
        <p className={l.note}>{say("l.consentsHelp")}</p>
        {consents(log).length === 0
          ? <Empty compact title={say("l.noConsents")} /> : (
          <ul className={l.list} aria-label={say("l.consents")}>
            {consents(log).map((c) => (
              <li key={c.employee} className={l.item}>
                <span className={l.itemMain}>
                  <span>{o.who(c.employee)}</span>
                  <span className={l.note}>{say("m.recordText", {
                    version: c.version === "" ? "-" : c.version,
                    state: say(`l.cs.${c.state}` as WordKey),
                    when: o.day(c.since) })}</span>
                </span>
              </li>))}
          </ul>)}
      </section>
      <Drawer open={open !== null} onClose={() => setOpen(null)}
        title={open === null ? "" : say("l.whyTitle", { ref: open.sent.ref,
          state: state(open) })}
        lede={say("c.demo")}>
        {open !== null && (
          <div className={x.drawerBody}>
            <p>{say(`l.why${open.state === "queued" ? "Queued"
              : open.state === "delivered" ? "Delivered" : "Failed"}` as
              WordKey)}</p>
            {open.reason !== "" && <p data-testid="msg-reason">
              {say(`l.r.${open.reason}` as WordKey)} ({open.reason})</p>}
            <p className={l.note}>{say("l.whoKind", {
              kind: say(`k.${open.sent.mkind}` as WordKey),
              name: o.who(open.sent.employee) })}</p>
          </div>)}
      </Drawer>
      <PageFoot />
    </Page>
  );
}
