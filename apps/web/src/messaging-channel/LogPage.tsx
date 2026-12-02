import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { Drawer } from "../ui/Drawer";
import { useToast } from "../ui/Toast";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { consents, deliveries, queuedOf, type Delivery } from "./model";
import { useMsg } from "./useMsg";
import type { WordKey } from "./words";
import x from "./messaging.module.css";

const STATE_TONE: Record<Delivery["state"], KitTone> = { queued: "info",
  delivered: "positive", failed: "critical" };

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
    <div className={x.page}>
      <PageHead title={say("l.title")} lede={say("l.lede")} />
      <Card as="section" ariaLabel={say("l.title")} container>
        <div className={x.body}>
          <p className={x.note}>{say("c.demo")}</p>
          <p className={x.note}>{say("l.noPay")}</p>
          <div className={x.acts}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={waiting === 0} onClick={read}>{say("l.read")}</button>
          </div>
          {rows.length === 0 ? <Empty compact title={say("l.none")} /> : (
            <div className={x.scroll} role="region" tabIndex={0}
              aria-label={say("l.title")}>
              <table className={x.table} data-testid="msg-log">
                <thead><tr>
                  {(["when", "who", "kind", "status", "ref", "phone"] as const)
                    .map((k) => <th key={k} scope="col">
                      {say(`l.col.${k}` as WordKey)}</th>)}
                  <th scope="col">{say("l.col.why")}</th>
                </tr></thead>
                <tbody>{rows.map((d) => (
                  <tr key={d.sent.ref}>
                    <td>{o.day(d.at)} {o.time(d.at)}</td>
                    <td><span className={x.person}>
                      <Avatar id={d.sent.employee}
                        name={o.who(d.sent.employee)} size={32} />
                      <span>{o.who(d.sent.employee)}</span></span></td>
                    <td>{say(`k.${d.sent.mkind}` as WordKey)}</td>
                    <td data-testid="msg-state">
                      <StatusChip tone={STATE_TONE[d.state]}>
                        {state(d)}</StatusChip></td>
                    <td className={x.mono}>{d.sent.ref}</td>
                    <td className={x.mono}>{d.sent.to.slice(-4)}</td>
                    <td><button type="button"
                      className={`${b.btn} ${b.secondary}`}
                      onClick={() => setOpen(d)}>{say("l.why")}</button></td>
                  </tr>))}
                </tbody>
              </table>
            </div>)}
        </div>
      </Card>
      <Card as="section" ariaLabel={say("l.consents")} informational>
        <div className={x.body}>
          <SectionHeader level={2} title={say("l.consents")} />
          <p className={x.note}>{say("l.consentsHelp")}</p>
          {consents(log).length === 0
            ? <Empty compact title={say("l.noConsents")} /> : (
            <ul className={x.list} aria-label={say("l.consents")}>
              {consents(log).map((c) => (
                <li key={c.employee} className={x.item}>
                  <span className={x.person}>
                    <Avatar id={c.employee} name={o.who(c.employee)}
                      size={32} />
                    <span className={x.itemMain}>
                      <span>{o.who(c.employee)}</span>
                      <span className={x.note}>{say("m.recordText", {
                        version: c.version === "" ? "-" : c.version,
                        state: say(`l.cs.${c.state}` as WordKey),
                        when: o.day(c.since) })}</span>
                    </span>
                  </span>
                </li>))}
            </ul>)}
        </div>
      </Card>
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
            <p className={x.note}>{say("l.whoKind", {
              kind: say(`k.${open.sent.mkind}` as WordKey),
              name: o.who(open.sent.employee) })}</p>
          </div>)}
      </Drawer>
      <PageFoot />
    </div>
  );
}
