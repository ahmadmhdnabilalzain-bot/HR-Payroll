import { useState } from "react";
import { personaOf } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { seatOf } from "../nav/seats";
import { Outside } from "../shell/Outside";
import { Card, SectionHeader } from "../ui/kit";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import { newSsoNonce, parseDomains } from "./flow";
import { ssoPageOpen } from "./gate";
import { DemoIdp } from "./DemoIdp";
import { SsoLog } from "./SsoLog";
import type { SsoSetting } from "./state";
import s from "./sso.module.css";

/**
 * Setup: `#/setup/access/sso`. HR and the General manager only: any other
 * seat, and every seat while the Setup switch is off, gets the page's
 * "outside" answer (the same answer as a page that does not exist). The
 * shell's route guard refuses it by URL too. HR may change the settings;
 * the General manager reads them. No pay is shown.
 */
export function SsoSetup() {
  const { state } = useDemo();
  if (!ssoPageOpen(seatOf(state))) return <Outside />;
  return <SsoPage />;
}

function SsoPage() {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const toast = useToast();
  const set = state.sso.setting;
  const canEdit = state.role === "hr";
  const hrId = personaOf(data, "hr");
  const hrName = data.employee(hrId).name[lang];
  const [issuer, setIssuer] = useState(set.issuer);
  const [claim, setClaim] = useState(set.claim);
  const [domains, setDomains] = useState(set.domains.join(", "));
  const change = (c: Partial<SsoSetting>, msg?: MessageKey): void => {
    dispatch({ type: "sso-setting", change: c });
    if (msg !== undefined) toast.show(t(msg));
  };
  return (
    <div className={s.page}>
      <PageHead title={t("sso.setupTitle")} lede={t("sso.setupLede")} />
      <Card as="section" container pad="md"
        ariaLabel={t("sso.switchOn")}>
        <div className={s.body}>
          <SectionHeader level={2} title={t("sso.onTitle")} />
          <label className={s.check}>
            <input type="checkbox" checked={set.on} disabled={!canEdit}
              onChange={(e) => change({ on: e.target.checked },
                e.target.checked ? "sso.toastOn" : "sso.toastOff")} />
            <span>{t("sso.switchOn")}</span>
          </label>
          <p className={s.muted}>{set.on ? t("sso.switchOnHelp")
            : t("sso.switchOffHelp")}</p>
        </div>
      </Card>
      <Card as="section" container pad="md"
        ariaLabel={t("sso.idpSection")}>
        <div className={s.body}>
          <SectionHeader level={2} title={t("sso.idpSection")} />
          <form className={s.form} onSubmit={(e) => {
            e.preventDefault();
            change({ issuer: issuer.trim(), claim,
              domains: parseDomains(domains) }, "sso.saved");
          }}>
            <label className={s.field}>{t("sso.issuer")}
              <input value={issuer} dir="ltr" disabled={!canEdit}
                onChange={(e) => setIssuer(e.target.value)} /></label>
            <p className={s.muted}>{t("sso.clientRefHelp", {
              ref: set.clientRef })}</p>
            <label className={s.field}>{t("sso.claim")}
              <select value={claim} disabled={!canEdit} onChange={(e) =>
                setClaim(e.target.value === "upn" ? "upn" : "email")}>
                <option value="email">{t("sso.claimEmail")}</option>
                <option value="upn">{t("sso.claimUpn")}</option>
              </select></label>
            <p className={s.muted}>{t("sso.claimHelp")}</p>
            <label className={s.field}>{t("sso.domains")}
              <input value={domains} dir="ltr" disabled={!canEdit}
                onChange={(e) => setDomains(e.target.value)} /></label>
            <p className={s.muted}>{t("sso.domainsHelp")}</p>
            <div className={s.row}>
              <Button type="submit" variant="secondary"
                disabled={!canEdit}>{t("sso.save")}</Button>
            </div>
          </form>
        </div>
      </Card>
      <Card as="section" container pad="md"
        ariaLabel={t("sso.requireSection")}>
        <div className={s.body}>
          <SectionHeader level={2} title={t("sso.requireSection")} />
          <label className={s.field}>{t("sso.breakGlass")}
            <select value={set.breakGlassId ?? ""} disabled={!canEdit}
              onChange={(e) => change({ breakGlassId: e.target.value === ""
                ? null : e.target.value })}>
              <option value="">{t("sso.breakGlassNone")}</option>
              <option value={hrId}>{hrName}</option>
            </select></label>
          <p className={s.muted}>{t("sso.breakGlassHelp")}</p>
          <label className={s.check}>
            <input type="checkbox" checked={set.require}
              disabled={!canEdit || set.breakGlassId === null}
              onChange={(e) => change({ require: e.target.checked })} />
            <span>{t("sso.requireOn")}</span>
          </label>
          <p className={s.muted}>{t("sso.requireHelp")}</p>
        </div>
      </Card>
      <Card as="section" container pad="md"
        ariaLabel={t("sso.testSection")}>
        <div className={s.body}>
          <SectionHeader level={2} title={t("sso.testSection")} />
          {!set.on && <p className={s.muted}>{t("sso.testNeedsOn")}</p>}
          <div className={s.row}>
            <Button variant="primary" disabled={!canEdit || !set.on}
              onClick={() => dispatch({ type: "sso-start", origin: "setup",
                nonce: newSsoNonce() })}>
              {t("sso.test")}</Button>
          </div>
          <DemoIdp origin="setup" />
        </div>
      </Card>
      <Card as="section" informational pad="md"
        ariaLabel={t("sso.log")}>
        <div className={s.body}>
          <SectionHeader level={2} title={t("sso.log")} />
          <SsoLog />
        </div>
      </Card>
    </div>
  );
}
