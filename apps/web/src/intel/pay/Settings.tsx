import { ACCRUAL_METHODS } from "./data";
import { useState } from "react";
import type { AccrualMethod, DayCount, WpsApplies }
  from "../../demo/intel-pay-state";
import { Empty, PageHead } from "../../ui/templates";
import { canAct } from "./access";
import { Basis, Btn, Chip, Guard, ipHref, Section, useDay } from "./parts";
import { METHOD_WORD } from "./settings";
import { ofKind, useIp } from "./store";
import s from "./ip.module.css";

/**
 * `#/intel-pay/settings`: the settings this module adds to the tenant
 * configuration (spec section 10). Each change is a log entry with an
 * undo. The client decides its own legal settings and stays the
 * controller of its data; nothing here says a setting is lawful.
 */
export function Settings() {
  return <Guard page="settings"><Body /></Guard>;
}

const WPS_WORD: Record<WpsApplies, string> = { yes: "Applies",
  no: "Does not apply", unconfirmed: "Not confirmed" };

function Body() {
  const ip = useIp();
  const { settings: set, viewer, log } = ip;
  const day = useDay();
  const act = canAct(viewer);
  const changes = ofKind(log, "setting");
  return (
    <section className={s.page} aria-labelledby="ip-set">
      <PageHead id="ip-set" title="Pay intelligence settings"
        state={set.accrualMethod === null
          ? { word: "Method needed", tone: "warning" }
          : changes.length === 0 ? { word: "Starting values" }
            : { word: `${String(changes.length)} changed` }}
        lede="The choices this module adds to the company's configuration.
          The company decides its own legal settings and remains the
          controller of its data."
        back={{ label: "Pay intelligence", href: ipHref() }} />
      <Section id="ip-set-acc" title="Accrual method (required)">
        <Method act={act} />
        <p className={s.muted}>Current: {set.accrualMethod === null
          ? "none chosen" : METHOD_WORD[set.accrualMethod]}.</p>
      </Section>
      <Section id="ip-set-ear" title="Earmark proposals">
        <label className={s.row}>
          <input type="checkbox" checked={set.earmarkProposals}
            disabled={!act} onChange={(e) => ip.step({ kind: "setting",
              change: { key: "earmarkProposals", value: e.target.checked } },
            e.target.checked ? "Earmark proposals turned on"
              : "Earmark proposals turned off")} />
          Allow earmark proposals on the liability ticker
        </label>
        <Basis>Off by default. A proposal moves no money and needs sign-off
          and a bank connector; an escrow run by this product would need a
          licence, so it is not offered.</Basis>
      </Section>
      <Section id="ip-set-wps" title="Does the wage protection system apply?">
        <Wps act={act} />
      </Section>
      <Section id="ip-set-hold" title="Commission hold-back">
        <Hold act={act} />
      </Section>
      <Section id="ip-set-other" title="Other settings">
        <Other act={act} />
      </Section>
      <Section id="ip-set-log" title="Changes"
        lede="Newest last. Take one back and the earlier value returns.">
        {changes.length === 0 ? <Empty compact title="No change yet"
          why="The settings are the starting ones." /> : (
          <ul className={s.list}>
            {changes.map((e) => (
              <li key={e.seq} className={s.item}>
                <span>{e.change.key} <Chip>{ip.name(e.by)}</Chip></span>
                <span className={s.muted}>{day(e.on)}{" "}
                  {act ? <Btn label="Undo" onClick={() => ip.undo(e.seq)} />
                    : null}</span></li>))}
          </ul>)}
      </Section>
    </section>
  );
}

function Method(p: { act: boolean }) {
  const ip = useIp();
  return (
    <div className={s.field}>
      <label htmlFor="ip-s-method">Method</label>
      <select id="ip-s-method" className={s.select} disabled={!p.act}
        value={ip.settings.accrualMethod ?? ""}
        onChange={(e) => ip.step({ kind: "setting", change: {
          key: "accrualMethod", value: e.target.value === "" ? null
            : e.target.value as AccrualMethod } },
        "Accrual method saved")}>
        <option value="">None chosen</option>
        {ACCRUAL_METHODS.map((m) => (
          <option key={m.id} value={m.id}>{m.label}</option>))}
      </select>
    </div>
  );
}

function Wps(p: { act: boolean }) {
  const ip = useIp();
  const [ev, setEv] = useState(ip.settings.wpsEvidence);
  const [val, setVal] = useState<WpsApplies>(ip.settings.wpsApplies);
  return (
    <>
      <p className={s.muted}>Banks are excluded under Ministerial
        Resolution 340 of 2026, Art 4(10) (read in the English and the
        Arabic text). Whether an insurer is covered was not found, so an
        insurer starts at "not confirmed" and is treated as in scope until
        a person records the evidence.</p>
      <div className={s.form}>
        <div className={s.field}><label htmlFor="ip-s-wps">Applies</label>
          <select id="ip-s-wps" className={s.select} value={val}
            disabled={!p.act}
            onChange={(e) => setVal(e.target.value as WpsApplies)}>
            {(Object.keys(WPS_WORD) as WpsApplies[]).map((k) => (
              <option key={k} value={k}>{WPS_WORD[k]}</option>))}
          </select></div>
        <div className={s.field}><label htmlFor="ip-s-ev">Evidence (who
          confirmed it, and where)</label>
          <input id="ip-s-ev" className={s.input} value={ev}
            disabled={!p.act} onChange={(e) => setEv(e.target.value)} />
        </div>
        <Btn kind="primary" label="Save the choice" disabled={!p.act ||
          ev.trim() === ""} onClick={() => ip.step({ kind: "setting",
          change: { key: "wpsApplies", value: val, evidence: ev.trim() } },
        "Saved")} />
      </div>
    </>
  );
}

function Hold(p: { act: boolean }) {
  const ip = useIp();
  const cur = ip.settings.holdBack;
  const [pct, setPct] = useState(cur === null ? "20"
    : String(cur.bps / 100));
  const [clause, setClause] = useState(cur?.clause ?? "");
  const [on, setOn] = useState(cur?.acceptedOn ?? "");
  const n = Number(pct);
  const ok = Number.isFinite(n) && n > 0 && n <= 50 &&
    clause.trim() !== "" && /^\d{4}-\d{2}-\d{2}$/.test(on);
  return (
    <>
      <p className={s.muted}>A wage that is due cannot be held back. This is
        only for a commission plan whose written terms say commission is
        earned when the client pays. It cannot be turned on without the
        clause and the date the people on the plan accepted it. Off by
        default.</p>
      <div className={s.form}>
        <div className={s.field}><label htmlFor="ip-s-pct">Share held (%)
          </label>
          <input id="ip-s-pct" className={s.input} inputMode="decimal"
            value={pct} disabled={!p.act}
            onChange={(e) => setPct(e.target.value)} /></div>
        <div className={s.field}><label htmlFor="ip-s-clause">Plan clause
          (reference and wording)</label>
          <input id="ip-s-clause" className={s.input} value={clause}
            disabled={!p.act} onChange={(e) => setClause(e.target.value)} />
        </div>
        <div className={s.field}><label htmlFor="ip-s-acc">Accepted on
          </label>
          <input id="ip-s-acc" className={s.input} type="date" value={on}
            disabled={!p.act} onChange={(e) => setOn(e.target.value)} /></div>
        <Btn kind="primary" label={cur === null ? "Turn hold-back on"
          : "Save hold-back"} disabled={!p.act || !ok}
        onClick={() => ip.step({ kind: "setting", change: { key: "holdBack",
          value: { bps: Math.round(n * 100), clause: clause.trim(),
            acceptedOn: on } } }, "Hold-back rule saved")} />
        {cur === null ? null : <Btn label="Turn it off" disabled={!p.act}
          onClick={() => ip.step({ kind: "setting", change: {
            key: "holdBack", value: null } }, "Hold-back turned off")} />}
      </div>
    </>
  );
}

function Other(p: { act: boolean }) {
  const ip = useIp();
  const set = ip.settings;
  const num = (key: "priceJumpBps" | "renewalLeadDays", v: string): void => {
    const n = Number(v);
    const value = key === "priceJumpBps" ? Math.round(n * 100) : n;
    if (Number.isFinite(n) && n > 0 && (key === "priceJumpBps"
      || Number.isInteger(n))) {
      ip.step({ kind: "setting", change: { key, value } }, "Saved");
    }
  };
  return (
    <div className={s.form}>
      <div className={s.field}><label htmlFor="ip-s-jump">Price jump flagged
        above (percent)</label>
        <input id="ip-s-jump" className={s.input} inputMode="decimal"
          defaultValue={set.priceJumpBps / 100} disabled={!p.act}
          onBlur={(e) => num("priceJumpBps", e.target.value)} /></div>
      <div className={s.field}><label htmlFor="ip-s-lead">Dependants'
        renewal starts this many days early</label>
        <input id="ip-s-lead" className={s.input} inputMode="numeric"
          defaultValue={set.renewalLeadDays} disabled={!p.act}
          onBlur={(e) => num("renewalLeadDays", e.target.value)} /></div>
      <div className={s.field}><label htmlFor="ip-s-days">Per-diem days
          count</label>
        <select id="ip-s-days" className={s.select} value={set.perDiemDayCount}
          disabled={!p.act} onChange={(e) => ip.step({ kind: "setting",
            change: { key: "perDiemDayCount",
              value: e.target.value as DayCount } }, "Saved")}>
          <option value="inclusive">Each calendar day away</option>
          <option value="nights">Nights away</option>
        </select></div>
    </div>
  );
}
