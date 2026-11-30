import { fils, formatAed } from "@payroll/engine";
import { useState } from "react";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import { isHr } from "./access";
import { WORKFORCE_MODULES } from "./modules";
import { Closed } from "./parts";
import { Nav } from "./Nav";
import {
  PROFILE_DEFAULTS,
  type CountingRule,
  type IntelSettings,
  type Profile,
  type Regime,
} from "./types";
import { useIntel } from "./useIntel";
import { fromAed } from "./WhatIf";
import s from "./intel.module.css";

const PROFILES: [Profile, string][] = [["bank", "Bank"],
  ["insurer", "Insurer"], ["sme", "Other employer"]];

/**
 * `#/intel/settings` (HR): the tenant switches and the settings the
 * modules add. A target without its source is not saved: a figure with no
 * source is not counted. The client decides its own settings and stays
 * responsible for them; nothing here says a setting is lawful.
 */
export function Settings() {
  const { intel, who, run } = useIntel();
  const st = intel.settings;
  const [draft, setDraft] = useState<IntelSettings>(st);
  const [pct, setPct] = useState(st.targetBps === null ? ""
    : String(st.targetBps / 100));
  const [fee, setFee] = useState(st.permitFeeFils === null ? ""
    : formatAed(fils(st.permitFeeFils)).replace("AED ", ""));
  if (!isHr(who)) return <Closed off={false} />;
  const bps = pct.trim() === "" ? null : Math.round(Number(pct) * 100);
  const bad = bps !== null && (Number.isNaN(bps) || bps < 0 || bps > 10000);
  const needsSource = bps !== null && draft.targetSource.trim() === "";
  const feeFils = fromAed(fee);
  const badFee = fee.trim() !== "" && feeFils === null;
  const needsFeeSource = feeFils !== null &&
    draft.permitFeeSource.trim() === "";
  const blocked = bad || needsSource || badFee || needsFeeSource;
  const preset = (pr: Profile): void => {
    const d = PROFILE_DEFAULTS[pr];
    setDraft(d);
    setPct(d.targetBps === null ? "" : String(d.targetBps / 100));
    setFee("");
  };
  const save = (): void => run({ op: "settings", patch: { ...draft,
    targetBps: bps, permitFeeFils: feeFils === null ? null
      : fils(feeFils) } }, "Settings saved.", { op: "settings",
    patch: st });
  return (
    <section className={s.page} aria-labelledby="st-h">
      <PageHead id="st-h" title="Workforce intelligence settings"
        state={{ word: `${String(WORKFORCE_MODULES.filter((m) =>
          intel.flags[m.id]).length)} of ${String(
          WORKFORCE_MODULES.length)} on` }}
        lede={"Switch the modules on or off for your company and enter the " +
          "figures they need, each with its source. A module that is off " +
          "disappears from the menus and search; its data stays."}
        back={{ label: "Setup", href: "#/setup" }} />
      <Nav current="settings" />
      <p className={s.note}>Your company decides its own settings and stays
        responsible for them. The product states no setting is lawful.</p>
      <div className={s.section}>
        <h2 className={s.h2}>Modules</h2>
        <ul className={s.list}>
          {WORKFORCE_MODULES.map((m) => (
            <li key={m.id} className={s.item}>
              <span><strong>{m.title}</strong>
                <span className={s.muted}> Default for a real company:{" "}
                  {m.defaults.real ? "on" : "off"}. {m.gate}</span><br />
                <span className={s.muted}>Risk: {m.risk}</span></span>
              <label className={s.check}>
                <input type="checkbox" checked={intel.flags[m.id]}
                  onChange={(e) => run({ op: "flag", id: m.id,
                    on: e.target.checked }, e.target.checked
                    ? `${m.title} is on.` : `${m.title} is off.`,
                  { op: "flag", id: m.id, on: !e.target.checked })} />
                {intel.flags[m.id] ? "On" : "Off"}</label>
            </li>))}
        </ul>
      </div>
      <form className={`${s.card} ${s.form}`} aria-label="Settings"
        onSubmit={(e) => { e.preventDefault(); if (!blocked) save(); }}>
        <h2 className={s.cardTitle}>Emiratisation and regulated roles</h2>
        <div className={s.row}>
          {PROFILES.map(([pr, label]) => (
            <button key={pr} type="button" className={`${b.btn} ${
              b.secondary}`} aria-pressed={draft.sectorProfile === pr}
            onClick={() => preset(pr)}>Use the {label.toLowerCase()}{" "}
              defaults</button>))}
        </div>
        <label className={s.field}><span>Which rules apply</span>
          <select className={s.input} value={draft.regime}
            onChange={(e) => setDraft({ ...draft,
              regime: e.target.value as Regime })}>
            <option value="CBUAE_SECTOR">CBUAE sector target (banks and
              insurers)</option>
            <option value="MOHRE_50">MOHRE (50 or more staff): shows the
              contribution as read</option>
          </select></label>
        <label className={s.field}><span>Target Emirati share, per cent
          (blank: not entered)</span>
          <input className={s.input} inputMode="decimal" value={pct}
            aria-invalid={bad} onChange={(e) => setPct(e.target.value)} />
        </label>
        <label className={s.field}><span>Where the target comes from
          (required with a target)</span>
          <textarea className={s.input} rows={2}
            value={draft.targetSource} aria-invalid={needsSource}
            onChange={(e) => setDraft({ ...draft,
              targetSource: e.target.value })} /></label>
        <label className={s.field}><span>Who is counted</span>
          <select className={s.input} value={draft.countingRule}
            onChange={(e) => setDraft({ ...draft,
              countingRule: e.target.value as CountingRule })}>
            <option value="all-staff">All staff</option>
            <option value="skilled-only">Skilled posts only</option>
          </select></label>
        <label className={s.field}><span>Work-permit fee per post, AED
          (not found in the text read; blank: none)</span>
          <input className={s.input} inputMode="decimal" value={fee}
            aria-invalid={badFee} onChange={(e) => setFee(e.target.value)} />
        </label>
        {fee.trim() !== "" && (
          <label className={s.field}><span>Where that fee comes from
            (required)</span>
            <input className={s.input} value={draft.permitFeeSource}
              aria-invalid={needsFeeSource} onChange={(e) => setDraft({
                ...draft, permitFeeSource: e.target.value })} /></label>)}
        <label className={s.check}>
          <input type="checkbox" checked={draft.regulatedRolesOn}
            onChange={(e) => setDraft({ ...draft,
              regulatedRolesOn: e.target.checked })} />
          Show the regulator's steps for authorised individuals (CBUAE
          Fitness and Propriety). Residual risk: which roles count is the
          company's to confirm.</label>
        {blocked && (
          <p className={s.warn} role="alert">{bad
            ? "The share must be between 0 and 100."
            : badFee ? "The fee is not an amount."
              : "A figure needs its source before it can be saved."}</p>)}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={blocked}>Save settings</button>
        </div>
      </form>
    </section>
  );
}
