import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import s from "./UaePassSetup.module.css";

/**
 * `#/setup/security/uae-pass`: a read-only status view. The UAE Pass
 * demo button on the sign-in screen is turned on or off in Setup, under
 * Feature switches (featureOn["uae-pass"]); this page says which, and
 * links there. Nothing on this page changes it.
 */
export function UaePassSetup() {
  const { t } = useLocale();
  const { state } = useDemo();
  const on = state.featureOn["uae-pass"];
  return (
    <main className={s.page}>
      <PageHead title={t("secUaePass.setupTitle")}
        lede={t("secUaePass.setupLede")} />
      <Card as="section" container>
        <div className={s.stack}>
          <p className={s.note}>{t("secUaePass.demoNote")}</p>
          <p className={s.status} aria-live="polite">
            {t("secUaePass.featureStatus", { state: t(on
              ? "secUaePass.on" : "secUaePass.off") })}</p>
          <p className={s.note}>{t("secUaePass.featureHelp")}</p>
          <p>
            <a className={buttonClass("secondary")}
              href={hrefOf("feature-switches")}>
              {t("secUaePass.featureLink")}</a>
          </p>
        </div>
      </Card>
    </main>
  );
}
