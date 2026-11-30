import { fils, formatAed } from "@payroll/engine";
import { typedFils } from "../money";
import { useMemo, useState } from "react";
import { ACCRUAL_METHODS } from "../data";
import type { AccrualMethod } from "../../../demo/intel-pay-state";
import { Money } from "../../../ui/Money";
import { useMaskText } from "../../../ui/mask";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { PageHead } from "../../../ui/templates";
import { canAct, canSign, seesPerson } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, Section, Strip, useDay }
  from "../parts";
import { METHOD_WORD } from "../settings";
import { ofKind, useIp } from "../store";
import { liabilityDoc } from "./doc";
import { buildTicker, NO_METHOD } from "./model";
import s from "../ip.module.css";

/**
 * `#/intel-pay/liability`: what the company would owe each person for
 * end of service and unused leave if they left today, from the engine,
 * ticking by the day, with a forecast and a cash view. The accrual
 * METHOD is a required setting (no silent default). An earmark is a
 * proposal: it moves no money.
 */
export function Liability() {
  return <Guard page="liability"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { c, settings, log, today, viewer } = ip;
  const day = useDay();
  const view = useMemo(() => buildTicker(c, today, settings, log),
    [c, today, settings, log]);
  const persons = seesPerson(viewer);
  const method = settings.accrualMethod === null ? "Method not chosen"
    : METHOD_WORD[settings.accrualMethod];
  const d = view.day;
  const tomorrow = view.series[1];
  const tick = tomorrow === undefined ? null
    : fils(tomorrow.total - view.series[0]!.total);
  return (
    <section className={s.page} aria-labelledby="ip-liab">
      <PageHead id="ip-liab" title="Liability ticker"
        state={settings.accrualMethod === null
          ? { word: "Method needed", tone: "warning" }
          : { word: "Live" }}
        lede={`What the company would owe for end of service and unused
          leave if each person left on ${day(today)}, from the engine.`}
        actions={<DownloadDoc filename="liability-ticker"
          doc={() => liabilityDoc(view, method, ip.name, persons)} />} />
      <MethodBox />
      <Strip items={[
        { label: "Total owed today", value: <Money value={d.total}
          size="lg" /> },
        { label: "End of service", value: <Money value={d.gratuityTotal}
          size="lg" /> },
        { label: "Unused leave", value: <Money value={d.leaveTotal}
          size="lg" /> },
        { label: "People counted", value: String(d.rows.length) }]} />
      <p className={s.row}>
        <Chip title="From the rule pack">End of service:
          {" "}{view.gratuityStatus} source</Chip>
        <Chip title="From the rule pack">Unused leave:
          {" "}{view.leaveStatus}</Chip>
        <Chip>{method}</Chip>
      </p>
      <Basis>{view.basis}</Basis>
      {d.actuarial === null ? null : (
        <Basis>The auditor's figure is <Money value={d.actuarial.supplied}
          size="sm" />; the computed entitlement is <Money
          value={d.entitlementTotal} size="sm" />; the difference is <Money
          value={d.actuarial.difference} size="sm" />.</Basis>)}
      <Section id="ip-tick" title="Ticking by the day"
        lede={`${day(today)} to the end of the month. ${tick === null ? ""
          : "Tomorrow's figure moves by the amount below."}`}>
        <Ticks />
      </Section>
      <Forecast view={view} />
      <Leavers view={view} />
      <Earmark view={view} />
      {persons ? <People view={view} /> : (
        <p className={s.muted}>The finance seat reads company totals, not
          one person's pay.</p>)}
      <Section id="ip-src" title="What the figures rest on">
        <ul className={s.list}>
          {view.sources.map((x) => (
            <li key={x.key} className={s.item}><span>{x.note}</span>
              <Chip>{x.status}</Chip></li>))}
        </ul>
        <p className={s.muted}>Forecast assumptions: {view.assumptions
          .join(" ")}</p>
      </Section>
    </section>
  );

  function Ticks() {
    return (
      <ul className={s.bars}>
        {view.series.map((p) => {
          const all = view.series.map((x) => Number(x.total));
          const max = Math.max(...all);
          const min = Math.min(...all);
          const w = max === min ? 100
            : 8 + Math.round((Number(p.total) - min) / (max - min) * 92);
          return (
            <li key={p.date} className={s.bar}>
              <span>{day(p.date)}</span>
              <span className={s.barTrack} aria-hidden="true">
                <span className={s.barFill} style={{ inlineSize: `${w}%` }} />
              </span>
              <span className={s.num}><Money value={p.total} size="sm" />
              </span>
            </li>);
        })}
      </ul>
    );
  }
}

/** The required method: no default; a change is a log entry. */
function MethodBox() {
  const { settings, step, viewer } = useIp();
  const [pick, setPick] = useState<AccrualMethod | "">(
    settings.accrualMethod ?? "");
  const [fig, setFig] = useState("");
  const set = (m: AccrualMethod): void => {
    step({ kind: "setting", change: { key: "accrualMethod", value: m } },
      `Accrual method set to ${METHOD_WORD[m]}`);
  };
  const act = canAct(viewer) && (viewer.role === "hr" ||
    viewer.role === "gm");
  const cur = settings.accrualMethod;
  const parsed = /^\d+(\.\d{1,2})?$/.test(fig.trim());
  return (
    <section className={s.card} aria-labelledby="ip-method">
      <div className={s.cardHead}>
        <h2 className={s.cardTitle} id="ip-method">Accrual method</h2>
        <Chip>{cur === null ? "Required: none chosen" : "Chosen"}</Chip>
      </div>
      {cur === null ? <p className={s.note}>{NO_METHOD}</p> : null}
      <div className={s.field}>
        <label htmlFor="ip-method-pick">Method</label>
        <select id="ip-method-pick" className={s.select} value={pick}
          disabled={!act} onChange={(e) => setPick(e.target.value as
            AccrualMethod | "")}>
          <option value="">Choose a method</option>
          {ACCRUAL_METHODS.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>))}
        </select>
        <span className={s.muted}>{ACCRUAL_METHODS.find((m) => m.id ===
          pick)?.text ?? "Your auditor decides which method the accounts use."}
        </span>
      </div>
      {pick === "actuarial-supplied" ? (
        <div className={s.field}>
          <label htmlFor="ip-act">Auditor's figure (AED)</label>
          <input id="ip-act" className={s.input} inputMode="decimal"
            value={fig} onChange={(e) => setFig(e.target.value)} />
        </div>) : null}
      <div className={s.actions}>
        <Btn kind="primary" label="Set method" disabled={!act || pick === ""
          || (pick === "actuarial-supplied" && !parsed)}
        onClick={() => {
          if (pick === "") return;
          if (pick === "actuarial-supplied") {
            step({ kind: "setting", change: { key: "actuarialFigure",
              value: typedFils(fig.trim()) } },
            "Auditor's figure saved");
          }
          set(pick);
        }} />
        <Btn label="Open the settings" href={ipHref("settings")} />
      </div>
    </section>
  );
}

function Forecast(p: { view: ReturnType<typeof buildTicker> }) {
  const day = useDay();
  const { view } = p;
  return (
    <Section id="ip-fc" title="Month by month, next 12 months"
      lede="The liability at each month end, how it moves, and the cash that
        would leave for planned leavers (their settlement is due within 14
        days of the last working day).">
      {view.blocked !== null ? <p className={s.note}>{view.blocked}</p> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Liability by month
            </caption>
            <thead><tr><th scope="col">Month end</th>
              <th scope="col" className={s.num}>Liability</th>
              <th scope="col" className={s.num}>Change</th>
              <th scope="col" className={s.num}>Cash out to leavers</th>
              <th scope="col">Who</th></tr></thead>
            <tbody>
              {view.flow.map((m) => (
                <tr key={m.month}>
                  <td>{day(m.monthEnd)}</td>
                  <td className={s.num}><Money value={m.liability}
                    size="sm" /></td>
                  <td className={s.num}><Money value={m.change}
                    size="sm" signed /></td>
                  <td className={s.num}>{m.outflow === 0n ? "None"
                    : <Money value={m.outflow} size="sm" />}</td>
                  <td>{m.payouts.map((x) => x.name).join(", ")}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      <h3 className={s.cardTitle}>Dated events</h3>
      <ul className={s.list}>
        {view.events.slice(0, 14).map((e) => (
          <li key={`${e.date}${e.employeeId}${e.kind}`} className={s.item}>
            <span>{e.text}</span><span className={s.muted}>{day(e.date)}
            </span></li>))}
      </ul>
    </Section>
  );
}

function Leavers(p: { view: ReturnType<typeof buildTicker> }) {
  const ip = useIp();
  const day = useDay();
  const [who, setWho] = useState("");
  const [on, setOn] = useState("");
  const [why, setWhy] = useState("");
  const staff = ip.c.employees.filter((e) => e.leavingDate === null);
  const ok = who !== "" && /^\d{4}-\d{2}-\d{2}$/.test(on) &&
    on > ip.today && why.trim() !== "";
  const mine = ofKind(ip.log, "leaver");
  return (
    <Section id="ip-leavers" title="Planned leavers"
      lede="Entered by HR. The forecast takes each person off the ticker
        after their last day and pays the settlement.">
      <ul className={s.list}>
        {p.view.leavers.map((l) => (
          <li key={`${l.employeeId}${l.lastDay}`} className={s.item}>
            <span>{ip.name(l.employeeId)}: {l.reason}</span>
            <span className={s.muted}>last day {day(l.lastDay)}
              {mine.some((m) => m.employeeId === l.employeeId &&
                m.lastDay === l.lastDay) ? (
                <>{" "}<Btn label="Undo" onClick={() => {
                  const e = mine.find((m) => m.employeeId === l.employeeId
                    && m.lastDay === l.lastDay);
                  if (e !== undefined) ip.undo(e.seq);
                }} /></>) : null}</span></li>))}
      </ul>
      {ip.viewer.role === "hr" ? (
        <div className={s.form}>
          <div className={s.field}><label htmlFor="ip-lv-who">Person</label>
            <select id="ip-lv-who" className={s.select} value={who}
              onChange={(e) => setWho(e.target.value)}>
              <option value="">Choose a person</option>
              {staff.map((e) => <option key={e.id} value={e.id}>
                {e.fullName}</option>)}
            </select></div>
          <div className={s.field}><label htmlFor="ip-lv-on">Last working
            day</label>
            <input id="ip-lv-on" className={s.input} type="date" value={on}
              onChange={(e) => setOn(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-lv-why">Reason
            </label>
            <input id="ip-lv-why" className={s.input} value={why}
              onChange={(e) => setWhy(e.target.value)} /></div>
          <Btn kind="primary" label="Add planned leaver" disabled={!ok}
            onClick={() => {
              ip.step({ kind: "leaver", employeeId: who, lastDay: on,
                reason: why.trim() }, "Planned leaver added");
              setWho(""); setOn(""); setWhy("");
            }} />
        </div>) : null}
    </Section>
  );
}

function Earmark(p: { view: ReturnType<typeof buildTicker> }) {
  const ip = useIp();
  const { settings, viewer, log } = ip;
  const day = useDay();
  const mask = useMaskText();
  const marks = ofKind(log, "earmark");
  const dec = ofKind(log, "earmark-decision");
  const can = settings.earmarkProposals && p.view.blocked === null;
  return (
    <Section id="ip-earmark" title="Earmark (a proposal)"
      lede="Setting money aside for this liability is a proposal. It needs
        sign-off and a bank connector, and this product never holds or moves
        money: an escrow of its own would need a licence. The named
        alternative scheme under Article 51(8) is a seam, not built; it was
        not read in full.">
      {!settings.earmarkProposals ? (
        <p className={s.note}>Earmark proposals are off. They are an
          optional setting; <a href={ipHref("settings")}>turn them on in the
          settings</a> if the company wants to record proposals.</p>) : null}
      {p.view.blocked !== null ? <p className={s.muted}>
        Blocked until a method is chosen.</p> : null}
      <ul className={s.list}>
        {marks.map((m) => {
          const d = dec.find((x) => x.earmarkSeq === m.seq);
          const word = d === undefined ? "Waiting for sign-off"
            : d.verdict === "signed" ? "Signed off; waiting for a bank " +
              "connector (not set up)" : "Declined";
          return (
            <li key={m.seq} className={s.item}>
              <span>{mask(`Proposal to earmark ${formatAed(m.amount)} as at ${
                day(m.asOf)}`)}: {word}</span>
              <span className={s.actions}>
                {d === undefined && canSign(viewer) ? (<>
                  <Btn kind="primary" label="Sign off" onClick={() => ip.step(
                    { kind: "earmark-decision", earmarkSeq: m.seq,
                      verdict: "signed" }, "Signed off. No money moved")} />
                  <Btn label="Decline" onClick={() => ip.step(
                    { kind: "earmark-decision", earmarkSeq: m.seq,
                      verdict: "declined" }, "Declined")} /></>) : null}
                {d !== undefined && canSign(viewer) ? (
                  <Btn label="Take back the decision"
                    onClick={() => ip.undo(d.seq)} />) : null}
                {d === undefined && viewer.role === "hr" ? (
                  <Btn label="Withdraw" onClick={() => ip.undo(m.seq)} />)
                  : null}
              </span></li>);
        })}
      </ul>
      {viewer.role === "hr" ? (
        <div className={s.actions}>
          <Btn kind="primary" label="Propose an earmark" disabled={!can}
            title={can ? "" : "Needs the setting on and a chosen method"}
            onClick={() => ip.step({ kind: "earmark",
              amount: p.view.day.total, asOf: ip.today },
            "Earmark proposed. It needs the General manager's sign-off")} />
        </div>) : null}
    </Section>
  );
}

function People(p: { view: ReturnType<typeof buildTicker> }) {
  const { name } = useIp();
  return (
    <Section id="ip-people" title="By person"
      lede="Each line is the engine's figure for that person today.">
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Liability by person
          </caption>
          <thead><tr><th scope="col">Person</th>
            <th scope="col" className={s.num}>End of service</th>
            <th scope="col" className={s.num}>Leave days</th>
            <th scope="col" className={s.num}>Leave value</th>
            <th scope="col" className={s.num}>Total</th></tr></thead>
          <tbody>
            {p.view.day.rows.map((r) => (
              <tr key={r.employeeId}>
                <td>{name(r.employeeId)}</td>
                <td className={s.num}>{r.gratuityCharge === null
                  ? <span className={s.muted}>{r.gratuity.outcome ===
                    "not-eligible" ? "Not yet eligible"
                    : r.gratuity.outcome === "not-applicable"
                      ? "Not applicable (UAE national)"
                      : "Not supported"}</span>
                  : <Money value={r.gratuityCharge} size="sm" />}</td>
                <td className={s.num}>{r.leaveHalves / 2}</td>
                <td className={s.num}><Money value={r.leaveValue}
                  size="sm" /></td>
                <td className={s.num}><Money value={r.total} size="sm" />
                </td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
