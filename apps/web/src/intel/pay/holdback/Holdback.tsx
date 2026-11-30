import { HOLDBACK_LEGAL, type HoldBackView, type LineStatus }
  from "../data";
import { fils, type Fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { PageHead } from "../../../ui/templates";
import { canAct, canSign } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, Section, Strip, useDay }
  from "../parts";
import { ofKind, useIp } from "../store";
import { buildHold, STATE_WORD } from "./model";
import s from "../ip.module.css";

/**
 * `#/intel-pay/holdback`: commission held until the client pays. HR
 * records a client payment (by hand in the demo; a connector in the
 * product), the General manager signs the release, a cancelled sale
 * gives back at the plan rate. An employee sees only their own lines.
 * The statements' own figures are never changed by anything here.
 */
export function Holdback() {
  return <Guard page="holdback"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { c, settings, log, viewer } = ip;
  const day = useDay();
  const hold = useMemo(() => buildHold(c, settings, log),
    [c, settings, log]);
  const own = viewer.role === "employee";
  const views = own ? hold.views.filter((v) => v.employeeId === viewer.me)
    : hold.views;
  const rule = settings.holdBack;
  const ruleSeq = [...ofKind(log, "setting")].reverse()
    .find((e) => e.change.key === "holdBack")?.seq;
  const t = hold.totals;
  return (
    <section className={s.page} aria-labelledby="ip-hb">
      <PageHead id="ip-hb" title="Commission hold-back"
        state={rule === null ? { word: "Rule off" }
          : t.ready > 0n ? { word: "Ready to release", tone: "warning" }
            : { word: "Rule on" }}
        lede={`A share of each salesperson's commission is held until the
          client's payment is recorded, then released on sign-off.`}
        actions={<DownloadDoc filename="commission-hold-back"
          doc={() => holdDoc(views, hold.names, rule?.bps ?? 0)} />} />
      {rule === null ? (
        <p className={s.note}>No hold-back rule is on, so every commission
          statement is paid as it is today. A rule needs the plan clause and
          the date people accepted it:
          {" "}<a href={ipHref("settings")}>set it in the settings</a>.</p>
      ) : (
        <div className={s.note}>
          <p>Rule: {rule.bps / 100}% of each sale's commission is held until
            the client pays, under the plan clause "{rule.clause}", accepted
            {" "}{day(rule.acceptedOn)}.</p>
          {ruleSeq !== undefined && canAct(viewer) &&
            viewer.role !== "employee" ? (
              <Btn label="Take the rule back" onClick={() => ip.undo(ruleSeq)}
              />) : null}
        </div>)}
      <Strip items={[
        { label: "Held until clients pay", value: <Money value={
          own ? views[0]?.held ?? ZERO : t.held} size="lg" /> },
        { label: "Ready to release", value: <Money value={
          own ? readyOf(views[0]) : t.ready} size="lg" /> },
        { label: "Released", value: <Money value={
          own ? views[0]?.released ?? ZERO : t.released}
          size="lg" /> },
        { label: "Payable now", value: <Money value={
          own ? views[0]?.payableNow ?? ZERO : t.payableNow}
          size="lg" /> }]} />
      <Basis>{HOLDBACK_LEGAL}</Basis>
      {views.length === 0 ? (
        <p className={s.muted}>You are not on the commission plan.</p>)
        : null}
      <ul className={s.cards}>
        {views.map((v) => <PersonCard key={v.employeeId} v={v}
          name={hold.names.get(v.employeeId) ?? v.employeeId}
          active={rule !== null} />)}
      </ul>
    </section>
  );
}

const ZERO: Fils = fils(0n);

function readyOf(v: HoldBackView | undefined): Fils {
  return fils(v?.lines.filter((l) => l.state === "ready")
    .reduce((n, l) => n + l.heldShare, 0n) ?? 0n);
}

function PersonCard(p: { v: HoldBackView; name: string; active: boolean }) {
  const { v } = p;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{p.name}</h2>
        <span className={s.row}>
          <Chip>Commission to pay <Money value={v.payable} size="sm" /></Chip>
          <Chip>Held <Money value={v.held} size="sm" /></Chip>
          <Chip>Payable now <Money value={v.payableNow} size="sm" /></Chip>
        </span>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Sales lines of {p.name}
          </caption>
          <thead><tr><th scope="col">Client</th><th scope="col">Invoice</th>
            <th scope="col" className={s.num}>Sale</th>
            <th scope="col">State</th><th scope="col">Next step</th></tr>
          </thead>
          <tbody>
            {v.lines.map((l) => <LineRow key={l.line.id} l={l}
              name={p.name} active={p.active} />)}
          </tbody>
        </table>
      </div>
    </li>
  );
}

function LineRow(p: { l: LineStatus; name: string; active: boolean }) {
  const ip = useIp();
  const day = useDay();
  const { l } = p;
  const [on, setOn] = useState(ip.today);
  const mine = ip.log.filter((e) => (e.kind === "hb-paid" ||
    e.kind === "hb-release" || e.kind === "hb-cancel") &&
    e.lineId === l.line.id);
  const last = mine.at(-1);
  const hr = ip.viewer.role === "hr";
  const own = ip.viewer.role === "employee";
  const lid = l.line.id;
  return (
    <tr>
      <td>{l.line.client}</td>
      <td>{l.line.invoice}<div className={s.muted}>due {day(l.line.dueOn)}
      </div></td>
      <td className={s.num}><Money value={l.line.amount} size="sm" /></td>
      <td>{!p.active ? "Not held" : STATE_WORD[l.state] ?? l.state}
        {l.paidOn === null ? null : (
          <div className={s.muted}>client paid {day(l.paidOn)}</div>)}
        {l.state === "cancelled" ? (
          <div className={s.muted}>Clawback at the plan rate <Money
            value={l.clawback} size="sm" />: <Money value={l.fromHeld}
            size="sm" /> from the held share, <Money value={l.carried}
            size="sm" /> carried to a later statement within the Article 25
            caps</div>) : null}</td>
      <td>
        {own || !p.active ? <span className={s.muted}>
          {p.active ? "" : "Rule off"}</span> : (
          <span className={s.actions}>
            {l.state === "held" && hr ? (<>
              <input aria-label={`Date the client paid, ${l.line.invoice}`}
                className={s.input} type="date" value={on}
                max={ip.today} onChange={(e) => setOn(e.target.value)} />
              <Btn kind="primary" label="Record client paid"
                disabled={on === "" || on > ip.today} onClick={() =>
                  ip.step({ kind: "hb-paid", lineId: lid, paidOn: on },
                    "Client payment recorded")} /></>) : null}
            {l.state === "ready" ? (
              canSign(ip.viewer) ? (
                <Btn kind="primary" label="Sign off release" onClick={() =>
                  ip.step({ kind: "hb-release", lineId: lid },
                    "Release signed off")} />
              ) : <span className={s.muted}>Waiting for the General
                manager to sign off the release</span>) : null}
            {(l.state === "held" || l.state === "ready") && hr ? (
              <Btn label="Record cancelled sale" onClick={() => ip.step({
                kind: "hb-cancel", lineId: lid, cancelledOn: ip.today },
              "Cancelled sale recorded")} />) : null}
            {last !== undefined && canAct(ip.viewer) &&
              (hr || last.kind === "hb-release") ? (
                <Btn label="Undo" onClick={() => ip.undo(last.seq)} />)
              : null}
          </span>)}
      </td>
    </tr>
  );
}

function holdDoc(views: readonly HoldBackView[],
  names: ReadonlyMap<string, string>, bps: number): PdfDoc {
  return { kind: "report", landscape: true, title: "Commission hold-back",
    subtitle: bps === 0 ? "No rule is on" : `${bps / 100}% held until the
      client pays`.replace(/\s+/g, " "),
    sections: [{ table: { columns: ["Person", "Client", "Invoice", "Sale",
      "State", "Held share"], rows: views.flatMap((v) => v.lines.map((l) => [
      names.get(v.employeeId) ?? v.employeeId, l.line.client,
      l.line.invoice, { fils: l.line.amount },
      STATE_WORD[l.state] ?? l.state, { fils: l.heldShare }])) } },
    { heading: "Basis", paragraphs: [HOLDBACK_LEGAL] }] };
}
