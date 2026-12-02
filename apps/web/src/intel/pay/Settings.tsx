import { ACCRUAL_METHODS } from "./data";
import { useState } from "react";
import type { AccrualMethod, DayCount, WpsApplies }
  from "../../demo/intel-pay-state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { Avatar } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import { canAct } from "./access";
import { Basis, Btn, Guard, ipHref, Section, useDay } from "./parts";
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

const WPS_WORD: Record<WpsApplies, MessageKey> = {
  yes: "swIntelPay.setWpsYes", no: "swIntelPay.setWpsNo",
  unconfirmed: "swIntelPay.setWpsUnconfirmed" };

function Body() {
  const ip = useIp();
  const { t } = useLocale();
  const { settings: set, viewer, log } = ip;
  const day = useDay();
  const act = canAct(viewer);
  const changes = ofKind(log, "setting");
  return (
    <section className={s.page} aria-labelledby="ip-set">
      <PageHead id="ip-set" title={t("swIntelPay.pageSettings")}
        state={set.accrualMethod === null
          ? { word: t("swW2E.setMethodNeeded"), tone: "warning" }
          : changes.length === 0 ? { word: t("swW2E.setStarting") }
            : { word: t("swW2E.setChanged",
              { n: String(changes.length) }) }}
        lede={t("swIntelPay.setLede")}
        back={{ label: t("swIntelPay.hubTitle"), href: ipHref() }} />
      <Section id="ip-set-acc" title={t("swIntelPay.setAccrualTitle")}>
        <Method act={act} />
        <p className={s.muted}>{t("swIntelPay.setCurrent", {
          method: set.accrualMethod === null ? t("swIntelPay.setNoneChosen")
            : METHOD_WORD[set.accrualMethod] })}</p>
      </Section>
      <Section id="ip-set-ear" title={t("swIntelPay.setEarmarkTitle")}>
        <label className={s.row}>
          <input type="checkbox" checked={set.earmarkProposals}
            disabled={!act} onChange={(e) => ip.step({ kind: "setting",
              change: { key: "earmarkProposals", value: e.target.checked } },
            e.target.checked ? "Earmark proposals turned on"
              : "Earmark proposals turned off")} />
          {t("swIntelPay.setEarmarkAllow")}
        </label>
        <Basis>{t("swIntelPay.setEarmarkBasis")}</Basis>
      </Section>
      <Section id="ip-set-wps" title={t("swIntelPay.setWpsTitle")}>
        <Wps act={act} />
      </Section>
      <Section id="ip-set-hold" title={t("swIntelPay.pageHoldback")}>
        <Hold act={act} />
      </Section>
      <Section id="ip-set-other" title={t("swIntelPay.setOtherTitle")}>
        <Other act={act} />
      </Section>
      <Section id="ip-set-log" title={t("swIntelPay.setChangesTitle")}
        lede={t("swIntelPay.setChangesLede")}>
        {changes.length === 0 ? <Empty compact
          title={t("swW2E.setNoneTitle")}
          why={t("swW2E.setNoneWhy")} /> : (
          <ul className={s.list}>
            {changes.map((e) => (
              <li key={e.seq} className={s.item}>
                <span>{e.change.key} <span className={s.by}>
                  <Avatar id={e.by} name={ip.name(e.by)} size={24} />
                  {ip.name(e.by)}</span></span>
                <span className={s.muted}>{day(e.on)}{" "}
                  {act ? <Btn label={t("swIntelPay.undo")}
                    onClick={() => ip.undo(e.seq)} />
                    : null}</span></li>))}
          </ul>)}
      </Section>
    </section>
  );
}

function Method(p: { act: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
  return (
    <div className={s.field}>
      <label htmlFor="ip-s-method">{t("swIntelPay.setMethod")}</label>
      <select id="ip-s-method" className={s.select} disabled={!p.act}
        value={ip.settings.accrualMethod ?? ""}
        onChange={(e) => ip.step({ kind: "setting", change: {
          key: "accrualMethod", value: e.target.value === "" ? null
            : e.target.value as AccrualMethod } },
        "Accrual method saved")}>
        <option value="">{t("swIntelPay.setNoneChosenCap")}</option>
        {ACCRUAL_METHODS.map((m) => (
          <option key={m.id} value={m.id}>{m.label}</option>))}
      </select>
    </div>
  );
}

function Wps(p: { act: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
  const [ev, setEv] = useState(ip.settings.wpsEvidence);
  const [val, setVal] = useState<WpsApplies>(ip.settings.wpsApplies);
  return (
    <>
      <p className={s.muted}>{t("swIntelPay.setWpsNote")}</p>
      <div className={s.form}>
        <div className={s.field}><label
          htmlFor="ip-s-wps">{t("swIntelPay.setApplies")}</label>
          <select id="ip-s-wps" className={s.select} value={val}
            disabled={!p.act}
            onChange={(e) => setVal(e.target.value as WpsApplies)}>
            {(Object.keys(WPS_WORD) as WpsApplies[]).map((k) => (
              <option key={k} value={k}>{t(WPS_WORD[k])}</option>))}
          </select></div>
        <div className={s.field}><label htmlFor="ip-s-ev">
          {t("swIntelPay.setEvidence")}</label>
          <input id="ip-s-ev" className={s.input} value={ev}
            disabled={!p.act} onChange={(e) => setEv(e.target.value)} />
        </div>
        <Btn kind="primary" label={t("swIntelPay.save")} disabled={!p.act ||
          ev.trim() === ""} onClick={() => ip.step({ kind: "setting",
          change: { key: "wpsApplies", value: val, evidence: ev.trim() } },
        "Saved")} />
      </div>
    </>
  );
}

function Hold(p: { act: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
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
      <p className={s.muted}>{t("swIntelPay.setHoldNote")}</p>
      <div className={s.form}>
        <div className={s.field}><label htmlFor="ip-s-pct">
          {t("swIntelPay.setShareHeld")}</label>
          <input id="ip-s-pct" className={s.input} inputMode="decimal"
            value={pct} disabled={!p.act}
            onChange={(e) => setPct(e.target.value)} /></div>
        <div className={s.field}><label htmlFor="ip-s-clause">
          {t("swIntelPay.setPlanClause")}</label>
          <input id="ip-s-clause" className={s.input} value={clause}
            disabled={!p.act} onChange={(e) => setClause(e.target.value)} />
        </div>
        <div className={s.field}><label htmlFor="ip-s-acc">
          {t("swIntelPay.setAcceptedOn")}</label>
          <input id="ip-s-acc" className={s.input} type="date" value={on}
            disabled={!p.act} onChange={(e) => setOn(e.target.value)} /></div>
        <Btn kind="primary" label={cur === null
          ? t("swIntelPay.setHoldOn") : t("swIntelPay.setHoldSave")}
        disabled={!p.act || !ok}
        onClick={() => ip.step({ kind: "setting", change: { key: "holdBack",
          value: { bps: Math.round(n * 100), clause: clause.trim(),
            acceptedOn: on } } }, "Hold-back rule saved")} />
        {cur === null ? null : <Btn label={t("swIntelPay.setHoldOff")}
          disabled={!p.act}
          onClick={() => ip.step({ kind: "setting", change: {
            key: "holdBack", value: null } }, "Hold-back turned off")} />}
      </div>
    </>
  );
}

function Other(p: { act: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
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
      <div className={s.field}><label htmlFor="ip-s-jump">
        {t("swIntelPay.setPriceJump")}</label>
        <input id="ip-s-jump" className={s.input} inputMode="decimal"
          defaultValue={set.priceJumpBps / 100} disabled={!p.act}
          onBlur={(e) => num("priceJumpBps", e.target.value)} /></div>
      <div className={s.field}><label htmlFor="ip-s-lead">
        {t("swIntelPay.setRenewalLead")}</label>
        <input id="ip-s-lead" className={s.input} inputMode="numeric"
          defaultValue={set.renewalLeadDays} disabled={!p.act}
          onBlur={(e) => num("renewalLeadDays", e.target.value)} /></div>
      <div className={s.field}><label htmlFor="ip-s-days">
          {t("swIntelPay.setPerDiemCount")}</label>
        <select id="ip-s-days" className={s.select} value={set.perDiemDayCount}
          disabled={!p.act} onChange={(e) => ip.step({ kind: "setting",
            change: { key: "perDiemDayCount",
              value: e.target.value as DayCount } }, "Saved")}>
          <option value="inclusive">{t("swIntelPay.setDayEach")}</option>
          <option value="nights">{t("swIntelPay.setDayNights")}</option>
        </select></div>
    </div>
  );
}
