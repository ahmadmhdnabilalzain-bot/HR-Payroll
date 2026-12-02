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
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, StatusChip } from "../../ui/kit";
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
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "settings");
  if (g !== "ok") return <NotOpen off={false} />;
  const tn = tenantNow();
  const stored = storedSettings(state);
  return (
    <GovPage id="gset-h" title={t("swIntelGov.setTitle")}
      state={{ word: t("swW2B.setModulesOn", {
        n: String(GOV_MODULES.filter((m) => moduleOn(m.id)).length),
        total: String(GOV_MODULES.length) }) }}
      lede={t("swIntelGov.setLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      <Card variant="tinted" informational pad="none">
        <p className={s.note}>{t("swIntelGov.setNote", {
        kind: tn.kind === "demo" ? t("swIntelGov.setDemoTenant")
          : t("swIntelGov.setRealTenant"), sector: tn.sector,
        a: "?sector=insurer", b: "?sector=sme", c: "?tenant=real" })}</p>
      </Card>
      <Block id="gset-modules" title={t("swIntelGov.setModules")}>
        <ul className={s.list}>
          {GOV_MODULES.map((m) => {
            const on = moduleOn(m.id);
            const gateWhy = mayEnable(m.id, tn.kind, stored);
            return (
              <li key={m.id} data-module={m.id}>
                <Card as="div" variant="flat" pad="md" informational>
                  <div className={s.cardHead}>
                    <h3 className={s.cardTitle}>{m.title}</h3>
                    <StatusChip tone={on ? "positive" : "neutral"}>
                      {on ? t("swIntelGov.setOn") : t("swIntelGov.setOff")}
                    </StatusChip>
                  </div>
                  <p className={s.muted}>{m.job}</p>
                  <p><strong>{t("swIntelGov.setRisk")}</strong> {m.residual}
                  </p>
                  <p className={s.muted}>{t("swIntelGov.setRows", {
                    rows: m.proposedRows.join(", ") })}{gateWhy === null ? ""
                    : ` ${gateWhy}`}</p>
                </Card>
              </li>);
          })}
        </ul>
      </Block>
      <Block id="gset-values" title={t("swIntelGov.setNumbers")}>
        <ul className={s.list}>
          {GOV_SETTINGS.filter((x) => x.realOnly !== true ||
            tn.kind === "real").map((x) => <Setting key={x.key} x={x}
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
  const { t } = useLocale();
  const run = useGovDo();
  const id = useId();
  const [v, setV] = useState(String(p.now));
  const n = Number(v);
  const bad = v.trim() === "" || !Number.isFinite(n) || n < p.x.min ||
    n > p.x.max;
  const toggle = p.x.max === 1 && p.x.min === 0;
  return (
    <Card as="li" variant="flat" pad="md" container={p.may}
      informational={!p.may}>
      <label className={s.field} htmlFor={id}>
        <span>{p.x.label}{p.on ? "" : ` ${t("swIntelGov.setModuleOff")}`}</span>
        {toggle ? (
          <select id={id} className={s.input} value={v} disabled={!p.may}
            onChange={(e) => setV(e.target.value)}>
            <option value="0">{t("swIntelGov.setSelOff")}</option>
            <option value="1">{t("swIntelGov.setSelOn")}</option>
          </select>
        ) : (
          <input id={id} className={s.input} inputMode="numeric" value={v}
            disabled={!p.may} aria-invalid={bad}
            onChange={(e) => setV(e.target.value)} />)}
      </label>
      <p className={s.muted}>{p.x.note}{" "}
        {toggle ? "" : `${t("swIntelGov.setUnit", { unit: p.x.unit })} `}
        {t("swIntelGov.setRange", { min: p.x.min, max: p.x.max,
          now: p.now, def: p.x.default })}</p>
      {p.may && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={bad || n === p.now}
            onClick={() => run({ kind: "setting", key: p.x.key, value: n },
              t("swIntelGov.setToast"))}>{t("swIntelGov.setSave")}</button>
          {bad && <span className={s.error} role="alert">
            {t("swIntelGov.setUseNumber", { min: p.x.min, max: p.x.max })}
          </span>}
        </div>)}
    </Card>
  );
}
