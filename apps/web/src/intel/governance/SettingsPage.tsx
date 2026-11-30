import { useId, useState } from "react";
import {
  GOV_MODULES,
  GOV_SETTINGS,
  mayEnable,
  settingValue,
} from "../../demo/data/governance";
import type { GovModuleId, GovSetting }
  from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { StatusPill } from "../../ui/templates";
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { Block, GovPage, NotOpen, SceneNote, govHref } from "./bits";
import { storedSettings } from "./model";
import { moduleOn, tenantNow } from "./modules";
import s from "./gov.module.css";

/**
 * `#/intel/governance-settings`: which modules this tenant has, the legal
 * gate next to each switch, and the settings each module adds (spec 0.1). The
 * client decides its own legal settings and remains the controller of its
 * data; nothing here states that a use is lawful.
 */
export function SettingsPage() {
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "settings");
  if (g !== "ok") return <NotOpen off={false} />;
  const t = tenantNow();
  const stored = storedSettings(state);
  return (
    <GovPage id="gset-h" title="Governance settings"
      state={{ word: `${String(GOV_MODULES.filter((m) => moduleOn(m.id))
        .length)} of ${String(GOV_MODULES.length)} on` }}
      lede="The modules this company has, what each one adds, and the
        numbers behind them."
      back={{ label: "Governance", href: govHref() }}>
      <p className={s.note}>{t.kind === "demo" ? "Demo tenant" :
        "Real tenant defaults"}, {t.sector} sector. The company decides its
        own legal settings and remains the controller of its data. Nothing
        on these pages says that a use is lawful. To see another tenant,
        add ?sector=insurer, ?sector=sme or ?tenant=real to the address.</p>
      <Block id="gset-modules" title="Modules">
        <ul className={s.list}>
          {GOV_MODULES.map((m) => {
            const on = moduleOn(m.id);
            const gateWhy = mayEnable(m.id, t.kind, stored);
            return (
              <li key={m.id} className={s.card} data-module={m.id}>
                <div className={s.cardHead}>
                  <h3 className={s.cardTitle}>{m.title}</h3>
                  <StatusPill tone={on ? "ok" : "neutral"}>
                    {on ? "Switched on" : "Switched off"}</StatusPill>
                </div>
                <p className={s.muted}>{m.job}</p>
                <p><strong>Risk that remains:</strong> {m.residual}</p>
                <p className={s.muted}>Register rows proposed:{" "}
                  {m.proposedRows.join(", ")}.{gateWhy === null ? ""
                    : ` ${gateWhy}`}</p>
              </li>);
          })}
        </ul>
      </Block>
      <Block id="gset-values" title="Numbers">
        <ul className={s.list}>
          {GOV_SETTINGS.filter((x) => x.realOnly !== true ||
            t.kind === "real").map((x) => <Setting key={x.key} x={x}
            now={settingValue(x.key, stored)} may={canAct(v, "settings")}
            on={moduleOn(x.module as GovModuleId)} />)}
        </ul>
      </Block>
      <SceneNote />
    </GovPage>
  );
}

function Setting(p: { x: GovSetting; now: number; may: boolean;
  on: boolean }) {
  const run = useGovDo();
  const id = useId();
  const [v, setV] = useState(String(p.now));
  const n = Number(v);
  const bad = v.trim() === "" || !Number.isFinite(n) || n < p.x.min ||
    n > p.x.max;
  const toggle = p.x.max === 1 && p.x.min === 0;
  return (
    <li className={s.card}>
      <label className={s.field} htmlFor={id}>
        <span>{p.x.label}{p.on ? "" : " (module off)"}</span>
        {toggle ? (
          <select id={id} className={s.input} value={v} disabled={!p.may}
            onChange={(e) => setV(e.target.value)}>
            <option value="0">Off</option><option value="1">On</option>
          </select>
        ) : (
          <input id={id} className={s.input} inputMode="numeric" value={v}
            disabled={!p.may} aria-invalid={bad}
            onChange={(e) => setV(e.target.value)} />)}
      </label>
      <p className={s.muted}>{p.x.note} {toggle ? "" : `Unit: ${p.x.unit}. `}
        Allowed {p.x.min} to {p.x.max}. Now {p.now}; starts at{" "}
        {p.x.default}.</p>
      {p.may && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={bad || n === p.now}
            onClick={() => run({ kind: "setting", key: p.x.key, value: n },
              "Setting saved.")}>Save</button>
          {bad && <span className={s.error} role="alert">Use a number from{" "}
            {p.x.min} to {p.x.max}.</span>}
        </div>)}
    </li>
  );
}
