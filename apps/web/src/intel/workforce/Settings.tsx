import { fils, formatAed } from "@payroll/engine";
import { useState } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { amountsHidden, MONEY_MASK } from "../../ui/mask";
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

const PROFILES: [Profile, MessageKey][] = [
  ["bank", "swIntelGov.wsUseBank"], ["insurer", "swIntelGov.wsUseInsurer"],
  ["sme", "swIntelGov.wsUseOther"]];

/**
 * `#/intel/settings` (HR): the tenant switches and the settings the
 * modules add. A target without its source is not saved: a figure with no
 * source is not counted. The client decides its own settings and stays
 * responsible for them; nothing here says a setting is lawful.
 */
export function Settings() {
  const { t } = useLocale();
  const { intel, who, run } = useIntel();
  const st = intel.settings;
  const hidden = amountsHidden(useDemo().state);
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
      : fils(feeFils) } }, t("swIntelGov.wsSaved"), { op: "settings",
    patch: st });
  return (
    <section className={s.page} aria-labelledby="st-h">
      <PageHead id="st-h" title={t("swIntelGov.wsTitle")}
        state={{ word: t("swW2B.setModulesOn", {
          n: String(WORKFORCE_MODULES.filter((m) =>
            intel.flags[m.id]).length),
          total: String(WORKFORCE_MODULES.length) }) }}
        lede={t("swIntelGov.wsLede")}
        back={{ label: t("swIntelGov.wsSetup"), href: "#/setup" }} />
      <Nav current="settings" />
      <Card variant="flat" informational pad="sm">
        <p className={s.infoText}>{t("swIntelGov.wsNote")}</p>
      </Card>
      <Card as="section" labelledBy="st-mods" pad="md" container>
        <SectionHeader level={2} id="st-mods"
          title={t("swIntelGov.setModules")} />
        <ul className={s.lines}>
          {WORKFORCE_MODULES.map((m) => (
            <li key={m.id} className={s.line}>
              <span><strong>{m.title}</strong>
                <span className={s.muted}> {t("swIntelGov.wsDefault", {
                  state: m.defaults.real ? t("swIntelGov.wsOn")
                    : t("swIntelGov.wsOff") })} {m.gate}</span><br />
                <span className={s.muted}>
                  {t("swIntelGov.wsRisk", { risk: m.risk })}</span></span>
              <label className={s.check}>
                <input type="checkbox" checked={intel.flags[m.id]}
                  onChange={(e) => run({ op: "flag", id: m.id,
                    on: e.target.checked }, e.target.checked
                    ? t("swIntelGov.wsIsOn", { title: m.title })
                    : t("swIntelGov.wsIsOff", { title: m.title }),
                  { op: "flag", id: m.id, on: !e.target.checked })} />
                {intel.flags[m.id] ? t("swIntelGov.setSelOn")
                  : t("swIntelGov.setSelOff")}</label>
            </li>))}
        </ul>
      </Card>
      <Card as="section" labelledBy="st-em" pad="md" container>
        <SectionHeader level={2} id="st-em"
          title={t("swIntelGov.wsEmHead")} />
      <form className={s.form}
        aria-label={t("swIntelGov.navSettings")}
        onSubmit={(e) => { e.preventDefault(); if (!blocked) save(); }}>
        <div className={s.row}>
          {PROFILES.map(([pr, label]) => (
            <button key={pr} type="button" className={`${b.btn} ${
              b.secondary}`} aria-pressed={draft.sectorProfile === pr}
            onClick={() => preset(pr)}>{t(label)}</button>))}
        </div>
        <label className={s.field}><span>{t("swIntelGov.wsWhich")}</span>
          <select className={s.input} value={draft.regime}
            onChange={(e) => setDraft({ ...draft,
              regime: e.target.value as Regime })}>
            <option value="CBUAE_SECTOR">{t("swIntelGov.wsCbuae")}</option>
            <option value="MOHRE_50">{t("swIntelGov.wsMohre")}</option>
          </select></label>
        <label className={s.field}><span>
          {t("swIntelGov.wsTarget")}</span>
          <input className={s.input} inputMode="decimal" value={pct}
            aria-invalid={bad} onChange={(e) => setPct(e.target.value)} />
        </label>
        <label className={s.field}><span>
          {t("swIntelGov.wsTargetSrc")}</span>
          <textarea className={s.input} rows={2}
            value={draft.targetSource} aria-invalid={needsSource}
            onChange={(e) => setDraft({ ...draft,
              targetSource: e.target.value })} /></label>
        <label className={s.field}><span>{t("swIntelGov.wsCounted")}</span>
          <select className={s.input} value={draft.countingRule}
            onChange={(e) => setDraft({ ...draft,
              countingRule: e.target.value as CountingRule })}>
            <option value="all-staff">{t("swIntelGov.emAllStaff")}</option>
            <option value="skilled-only">
              {t("swIntelGov.emSkilledOnly")}</option>
          </select></label>
        <label className={s.field}><span>
          {t("swIntelGov.wsFee")}</span>
          <input className={s.input} inputMode="decimal" dir="ltr"
            value={hidden ? MONEY_MASK : fee} readOnly={hidden}
            aria-invalid={badFee} onChange={(e) => setFee(e.target.value)} />
        </label>
        {fee.trim() !== "" && (
          <label className={s.field}><span>
            {t("swIntelGov.wsFeeSrc")}</span>
            <input className={s.input} value={draft.permitFeeSource}
              aria-invalid={needsFeeSource} onChange={(e) => setDraft({
                ...draft, permitFeeSource: e.target.value })} /></label>)}
        <label className={s.check}>
          <input type="checkbox" checked={draft.regulatedRolesOn}
            onChange={(e) => setDraft({ ...draft,
              regulatedRolesOn: e.target.checked })} />
          {t("swIntelGov.wsRegulated")}</label>
        {blocked && (
          <Card variant="tinted" tone="attention" pad="sm">
            <p role="alert" className={s.infoText}>{bad
              ? t("swIntelGov.wsErrShare")
              : badFee ? t("swIntelGov.wsErrFee")
                : t("swIntelGov.wsErrSource")}</p>
          </Card>)}
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={blocked}>{t("swIntelGov.wsSave")}</button>
        </div>
      </form>
      </Card>
    </section>
  );
}
