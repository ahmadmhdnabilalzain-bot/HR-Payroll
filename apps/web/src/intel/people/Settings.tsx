import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { canSettings } from "./access";
import { MODULES, PROFILE_WORD, PROFILES, type IntelSettings, type Profile }
  from "./modules";
import { css as s, NotAvailable, Notice } from "./parts";
import { useIntel } from "./useIntel";

/**
 * `#/intel/culture-settings`: the ten modules, each a switch with its gate
 * written beside it (LEDGER 24t: a feature with a residual legal risk
 * ships off for real tenants, with the risk next to the switch). The
 * client decides its own legal settings and stays the controller of its
 * data. HR and the General manager only.
 */
export function Settings() {
  const i = useIntel();
  const { t } = useLocale();
  if (!canSettings(i.viewer)) return <NotAvailable />;
  const st = i.is.settings;
  return (
    <section className={s.page} aria-labelledby="is-h">
      <PageHead id="is-h" title={t("swIntelPeople.settingsTitle")}
        state={{ word: t("swW2A.settingsStateOn", { n: MODULES.filter(
          (m) => st.flags[m.id]).length, total: MODULES.length }) }}
        lede={t("swIntelPeople.settingsLede")}
        back={{ label: t("swIntelPeople.settingsBackSetup"),
          href: "#/setup" }} />
      <Notice strong title={t("swIntelPeople.settingsDecisionTitle")}>
        {t("swIntelPeople.settingsDecisionBody")}</Notice>
      <Card container>
        <div className={s.cardHead}>
          <SectionHeader level={2}
            title={t("swIntelPeople.settingsDefaults")} />
          <span className={s.muted}>{t("swIntelPeople.settingsNow",
            { word: PROFILE_WORD[st.profile] })}</span>
        </div>
        <div className={s.row}>
          {PROFILES.map((p: Profile) => (
            <button key={p} type="button" aria-pressed={st.profile === p}
              className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                i.do({ type: "profile", profile: p });
                i.audit("setup.intel-profile", "People and culture " +
                  "modules", `The defaults of a ${PROFILE_WORD[p]} were ` +
                  "applied to the people and culture modules.");
              }}>{PROFILE_WORD[p]}</button>))}
        </div>
      </Card>
      {i.is.note !== null && <Notice strong
        title={t("swIntelPeople.settingsNotOn")}
        label={t("swIntelPeople.settingsRefusal")}>{i.is.note}</Notice>}
      <ul className={s.list}>
        {MODULES.map((m) => {
          const on = st.flags[m.id];
          return (
            <Card as="li" key={m.id} variant="flat" pad="md" container>
              <div className={s.cardHead}>
                <SectionHeader level={3} title={m.title} />
                <label className={s.check}>
                  <input type="checkbox" checked={on}
                    aria-label={t(on ? "swIntelPeople.settingsAriaOn"
                      : "swIntelPeople.settingsAriaOff", { title: m.title })}
                    onChange={() => {
                      i.do({ type: "flag", id: m.id, on: !on });
                      i.audit("setup.intel-module", m.title,
                        `The module "${m.title}" was switched ` +
                        `${on ? "off" : "on"}.`);
                    }} />
                  {on ? t("swIntelPeople.settingsOn")
                    : t("swIntelPeople.settingsOff")}
                </label>
              </div>
              <p className={s.body}>{m.job}</p>
              <p className={s.muted}>{m.gate}</p>
            </Card>);
        })}
      </ul>
      <Fields st={st} />
    </section>
  );
}

function Fields(p: { st: IntelSettings }) {
  const i = useIntel();
  const { t } = useLocale();
  const { st } = p;
  const [ref, setRef] = useState(st.securityReviewRef);
  const [imp, setImp] = useState(st.impactRef);
  const [esg, setEsg] = useState(st.esgSourcesRef);
  return (
    <Card container>
      <div className={s.form}>
        <SectionHeader level={2} title={t("swIntelPeople.settingsAddHead")} />
        <label className={s.field}>{t("swIntelPeople.settingsMinGroup")}
          <input className={s.input} type="number" min={5}
            value={st.minGroup} onChange={(e) => i.do({ type: "setting",
              patch: { minGroup: Math.max(5, Number(e.target.value)) } })} />
        </label>
        <label className={s.field}>{t("swIntelPeople.settingsKnowMonths")}
          <input className={s.input} type="number" min={0}
            value={st.retentionMonths} onChange={(e) => i.do({
              type: "setting", patch: { retentionMonths:
                Math.max(0, Number(e.target.value)) } })} />
        </label>
        <label className={s.field}>{t("swIntelPeople.settingsReviewer")}
          <select className={s.input} value={st.reviewerGrant}
            onChange={(e) => i.do({ type: "setting", patch: {
              reviewerGrant: e.target.value as IntelSettings[
                "reviewerGrant"] } })}>
            <option value="compliance_officer">
              {t("swIntelPeople.settingsComplianceOfficer")}</option>
            <option value="auditor_readonly">
              {t("swIntelPeople.settingsAuditor")}</option>
          </select></label>
        <label className={s.field}>{t("swIntelPeople.settingsSecurityRef")}
          <input className={s.input} value={ref}
            onChange={(e) => setRef(e.target.value)}
            onBlur={() => i.do({ type: "setting",
              patch: { securityReviewRef: ref } })} /></label>
        <label className={s.field}>{t("swIntelPeople.settingsImpactRef")}
          <input className={s.input} value={imp}
            onChange={(e) => setImp(e.target.value)}
            onBlur={() => i.do({ type: "setting",
              patch: { impactRef: imp } })} /></label>
        {st.profile !== "demo" && (
          <label className={s.field}>{t("swIntelPeople.settingsEsgRef")}
            <input className={s.input} value={esg}
              onChange={(e) => setEsg(e.target.value)}
              onBlur={() => i.do({ type: "setting",
                patch: { esgSourcesRef: esg } })} /></label>)}
        <label className={s.field}>{t("swIntelPeople.settingsLinkHours")}
          <input className={s.input} type="number" min={1}
            value={st.linkHours} onChange={(e) => i.do({ type: "setting",
              patch: { linkHours: Math.max(1, Number(e.target.value)) } })} />
        </label>
      </div>
    </Card>
  );
}
