import { useState } from "react";
import { longDate } from "../asks/parts";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useItActions } from "./actions";
import {
  nextDevice,
  stockRows,
  type ItRow,
} from "./model";
import s from "../asks/asks.module.css";

/**
 * IT's own part of a request: the technician (suggested, change it),
 * the stock held for it, the device with its asset tag and serial
 * (made for you; delivering makes the asset record on the employee),
 * and the status. Only the IT manager whose step is waiting can act;
 * HR and the GM read.
 */
export function Fulfil(p: { r: ItRow }) {
  const { data, state } = useDemo();
  const act = useItActions();
  const r = p.r;
  const can = state.role === "it" && r.atIt && r.progress.current
    ?.personId === act.me && r.view !== "delivered" &&
    r.view !== "declined";
  const dev = r.model === undefined ? null
    : nextDevice(data, state, r.model.id);
  const [tag, setTag] = useState<string | null>(null);
  const [serial, setSerial] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"order" | "decline" | null>(null);
  const [date, setDate] = useState(data.it.needed()[0]!);
  const [why, setWhy] = useState("");
  const stock = r.model === undefined ? null
    : stockRows(data, state).find((x) => x.itemId === r.model!.id) ?? null;
  const canStock = r.reserved || (stock?.available ?? 0) > 0;
  const tech = data.it.team.find((x) => x.id === r.techId);
  return (
    <div className={s.form}>
      {!r.atIt && (
        <p className={s.muted}>Not at IT's step yet: nothing is reserved,
          ordered or charged until the sign-offs are done.</p>)}
      <label className={t.field}>Technician
        <select value={r.techId} disabled={!can} onChange={(e) =>
          act.setTech(r, e.target.value)}>
          {data.it.team.map((x) => (
            <option key={x.id} value={x.id}>{x.name}, {x.title}</option>))}
        </select>
        {r.techSuggested && (
          <small>Suggested: {tech?.name}. Change it if someone else
            should take it.</small>)}
      </label>
      {stock !== null && (
        <dl className={s.facts}>
          <div className={s.factRow}><dt>{stock.name}</dt>
            <dd>{stock.inStock} in stock, {stock.reserved} reserved{" "}
              {r.reserved ? "(one is held for this request)"
                : "(none held for this request)"}</dd></div>
          <div className={s.factRow}><dt>Reorder level</dt>
            <dd>{stock.reorderLevel}</dd></div>
        </dl>)}
      {r.model !== undefined && (
        r.device !== null ? (
          <p>Device: {r.device.tag}, serial {r.device.serial}. The asset
            record is on {data.people.person(r.employeeId)?.name.en}.</p>
        ) : (
          <div className={s.form}>
            <label className={t.field}>Asset tag
              <input type="text" value={tag ?? dev!.tag} disabled={!can}
                onChange={(e) => setTag(e.target.value)} /></label>
            <label className={t.field}>Serial number
              <input type="text" value={serial ?? dev!.serial}
                disabled={!can}
                onChange={(e) => setSerial(e.target.value)} /></label>
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={!can || !canStock} onClick={() => act.giveDevice(
                  r, tag ?? dev!.tag, serial ?? dev!.serial)}>
                Assign this device</button>
            </div>
            {!canStock && (
              <p className={s.warn}>None on the shelf: order it first.</p>)}
          </div>)
      )}
      <div className={s.actions}>
        {r.view === "ready-to-order" && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!can} onClick={() => setSheet("order")}>
              Order it</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!can || (r.model !== undefined && !canStock)}
              onClick={() => act.setStatus(r, "ready-to-collect")}>
              Ready to collect</button>
          </>)}
        {r.view === "ordered" && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!can} onClick={() => act.setStatus(r,
              "ready-to-collect")}>Ready to collect</button>)}
        {(r.view === "ready-to-order" || r.view === "ordered" ||
          r.view === "ready-to-collect") && (
          <button type="button" className={`${b.btn} ${
            r.view === "ready-to-collect" ? b.primary : b.secondary}`}
            disabled={!can} onClick={() => act.deliver(r)}>
            Delivered</button>)}
        {can && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setSheet("decline")}>Decline</button>)}
      </div>
      {!can && state.role === "it" && r.atIt && (
        <p className={s.muted}>This request is not waiting for you.</p>)}
      <Sheet open={sheet !== null} onClose={() => setSheet(null)}
        title={sheet === "order" ? "Order it" : "Decline with a reason"}>
        <div className={s.form}>
          {sheet === "order" ? (
            <label className={t.field}>Expected on
              <select value={date} onChange={(e) =>
                setDate(e.target.value)}>
                {data.it.needed().map((o) => (
                  <option key={o} value={o}>{longDate(o)}</option>))}
              </select></label>
          ) : (
            <label className={t.field}>Reason
              <textarea rows={3} value={why} onChange={(e) =>
                setWhy(e.target.value)} /></label>)}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={sheet === "decline" && why.trim() === ""}
              onClick={() => {
                if (sheet === "order") {
                  act.setStatus(r, "ordered", { expected: date });
                } else act.decline(r, why.trim());
                setSheet(null);
                setWhy("");
              }}>{sheet === "order" ? "Mark as ordered" : "Decline"}
            </button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setSheet(null)}>Cancel</button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
