import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import s from "./SmsCodeSetup.module.css";

/**
 * `#/setup/security/sign-in-code`: a read-only status view. The
 * mobile-code step at sign-in is turned on or off in Setup, under
 * Feature switches (featureOn["sign-in-code"]); this page says which,
 * and links there. Nothing on this page changes it.
 */
export function SmsCodeSetup() {
  const { t } = useLocale();
  const { state } = useDemo();
  const on = state.featureOn["sign-in-code"];
  return (
    <div className={s.page}>
      <PageHead title={t("secSignCode.setupTitle")}
        lede={t("secSignCode.setupLede")} />
      <Card as="section" container labelledBy="sms-setup-head">
        <SectionHeader level={2} id="sms-setup-head"
          title={t("secSignCode.setupHead")} />
        <p className={s.muted}>
          {t("secSignCode.featureStatus", { state: t(on
            ? "secSignCode.setupOn" : "secSignCode.setupOff") })}</p>
        <p className={s.muted}>{t("secSignCode.featureHelp")}</p>
        <p>
          <a className={buttonClass("secondary")}
            href={hrefOf("feature-switches")}>
            {t("secSignCode.featureLink")}</a>
        </p>
      </Card>
    </div>
  );
}
