import { useState } from "react";
import b from "../../ui/button.module.css";
import { isOffice, mayAct } from "./access";
import { expiryFor, kitItems, reorders, stockRows, visibleKit, type KitItem }
  from "./ppe";
import { addDaysIso } from "./source";
import { Empty } from "../../ui/templates";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";

const STATE = { held: "Held", expiring: "Expires soon", expired: "Expired",
  returned: "Returned" } as const;

function kitState(mine: readonly KitItem[]) {
  const n = (k: KitItem["state"]): number =>
    mine.filter((i) => i.state === k).length;
  if (n("expired") > 0) {
    return { word: `${String(n("expired"))} expired`,
      tone: "danger" as const };
  }
  if (n("expiring") > 0) {
    return { word: `${String(n("expiring"))} expiring`,
      tone: "warning" as const };
  }
  return { word: "All in date", tone: "success" as const };
}

/**
 * `#/intel/ppe` (Kit and uniform; My kit for a person): what was issued,
 * stock, reorders before expiry, returns. A field module: off for a bank
 * or insurer unless HR switches it on. It records and reminds, and
 * does not say what the law requires.
 */
export function PpePage() {
  const c = useOps();
  const act = useAct();
  const all = kitItems(c);
  const mine = visibleKit(c, all);
  const office = isOffice(c.viewer) || c.viewer.role === "manager";
  const can = mayAct(c.viewer);
  const orders = office ? reorders(c) : [];
  const stock = office ? stockRows(c) : [];
  const gone = mine.filter((i) => i.notReturned);
  return (
    <Page id="intel-ppe" title={office ? "Kit and uniform" : "My kit"}
      state={kitState(mine)}
      lede="Protective kit and uniform that were issued, when each runs out,
        and what has to come back.">
      <Strip items={[["Items held", mine.filter((i) => i.state !== "returned")
        .length], ["Expiring within " + String(c.set.reorderDays) + " days",
      mine.filter((i) => i.state === "expiring").length],
      ["Expired", mine.filter((i) => i.state === "expired").length],
      ["Not returned by leavers", gone.length]]} />
      {office && orders.length > 0 && (
        <section className={s.section} aria-labelledby="ppe-re">
          <h2 className={s.h2} id="ppe-re">Reorders proposed</h2>
          <ul className={s.list}>
            {orders.map((o) => (
              <li key={o.key} className={s.card}>
                <div className={s.cardHead}>
                  <strong>{`${String(o.count)} x ${o.typeName}, size ` +
                    o.size}</strong>
                  <span className={s.meta}>Soonest runs out {o.soonest}
                  </span>
                </div>
                {o.booked ? <p role="status">Reorder booked as a task.</p>
                  : can && (
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      onClick={() => act.book({ title: `Reorder ` +
                        `${String(o.count)} x ${o.typeName} (${o.size})`,
                      assigneeId: c.d.people.personas().hrId,
                      dueDate: addDaysIso(c.asOf, 7), note: `Items run ` +
                        `out from ${o.soonest}.` }, (taskId) => ({
                        kind: "ppe-order", key: o.key, taskId }),
                      "Reorder booked as a task.")}>Book the reorder
                    </button>)}
              </li>))}
          </ul>
        </section>)}
      <section className={s.section} aria-labelledby="ppe-held">
        <h2 className={s.h2} id="ppe-held">Issued</h2>
        <ul className={s.list} aria-label="Issued kit">
          {mine.map((i) => <Item key={i.id} i={i} can={can && office} />)}
          {mine.length === 0 && (
            <li><Empty compact title="Nothing issued" /></li>
          )}
        </ul>
      </section>
      {office && <Stock rows={stock} />}
      {office && can && <Issue />}
      <Basis>Read from: the items issued here and the stock list. A reorder
        is proposed {String(c.set.reorderDays)} days before an item expires
        (a setting). This page records and reminds; it does not say what
        the law requires.</Basis>
    </Page>
  );
}

function Item(p: { i: KitItem; can: boolean }) {
  const c = useOps();
  const act = useAct();
  const i = p.i;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <strong>{i.typeName}, size {i.size}</strong>
        <Pill strong={i.state === "expired"}>{i.notReturned
          ? "Not returned" : STATE[i.state]}</Pill>
      </div>
      <p className={s.meta}>{`${c.name(i.employeeId)}. Issued ${i.issuedOn}, ` +
        `runs out ${i.expiresOn}${i.state === "returned" ? ""
          : i.daysLeft < 0 ? ` (${String(-i.daysLeft)} days ago)`
            : ` (in ${String(i.daysLeft)} days)`}.`}</p>
      {p.can && i.state !== "returned" && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => act.log({ kind: "ppe-return", issueId: i.id },
            "Item marked as returned.")}>Mark as returned</button>)}
    </li>
  );
}

function Stock(p: { rows: ReturnType<typeof stockRows> }) {
  return (
    <section className={s.section} aria-labelledby="ppe-stock">
      <h2 className={s.h2} id="ppe-stock">Stock</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Stock on hand against need
          </caption>
          <thead><tr><th scope="col">Item</th><th scope="col">Size</th>
            <th scope="col">On hand</th><th scope="col">Needed</th>
            <th scope="col">Short by</th></tr></thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.key}><td>{r.typeName}</td><td>{r.size}</td>
                <td>{r.onHand}</td><td>{r.needed}</td>
                <td>{r.shortBy}</td></tr>))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Issue() {
  const c = useOps();
  const act = useAct();
  const people = c.viewer.role === "manager"
    ? c.staff.filter((p) => c.viewer.reports.has(p.id)) : c.staff;
  const types = c.d.intelOps.itemTypes;
  const [who, setWho] = useState(people[0]?.id ?? "");
  const [typeId, setTypeId] = useState(types[0]?.id ?? "");
  const type = types.find((t) => t.id === typeId);
  const [size, setSize] = useState("");
  const useSize = size !== "" && type?.sizes.includes(size) === true
    ? size : type?.sizes[0] ?? "";
  return (
    <section className={s.section} aria-labelledby="ppe-issue">
      <h2 className={s.h2} id="ppe-issue">Issue an item</h2>
      <div className={s.row}>
        <label className={s.field}><span>To</span>
          <select className={s.input} value={who}
            onChange={(e) => setWho(e.target.value)}>
            {people.map((p) => (
              <option key={p.id} value={p.id}>{p.name.en}</option>))}
          </select></label>
        <label className={s.field}><span>Item</span>
          <select className={s.input} value={typeId}
            onChange={(e) => { setTypeId(e.target.value); setSize(""); }}>
            {types.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>))}
          </select></label>
        <label className={s.field}><span>Size</span>
          <select className={s.input} value={useSize}
            onChange={(e) => setSize(e.target.value)}>
            {(type?.sizes ?? []).map((z) => (
              <option key={z} value={z}>{z}</option>))}
          </select></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={who === "" || type === undefined}
          onClick={() => act.log({ kind: "ppe-issue",
            issueId: act.nextId("iss"), employeeId: who, typeId,
            size: useSize, issuedOn: c.asOf,
            expiresOn: expiryFor(c, typeId, c.asOf) },
          "Item issued. Stock went down by one.")}>Issue</button>
      </div>
    </section>
  );
}
