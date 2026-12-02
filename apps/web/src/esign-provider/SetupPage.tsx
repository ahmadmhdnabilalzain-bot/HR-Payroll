import { FeatureRow } from "../feature-switch/FeatureRow";
import { Outside } from "../shell/Outside";
import { Card, SectionHeader } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { canSee, useEp } from "./Parts";
import css from "./esignProvider.module.css";

/**
 * `#/esign-provider/setup`: the provider registry and the switch. The
 * Demo signature provider is listed as a Demo connector: it reaches no
 * service. The switch is the shared feature row, off until HR or the
 * General manager turns it on.
 */
export function SetupPage() {
  const { t, state } = useEp();
  if (!canSee(state.role)) return <Outside />;
  return (
    <div className={css.page}>
      <PageHead title={t("esignProvider.setupTitle")}
        lede={t("esignProvider.setupLede")} />
      <Card as="section" informational pad="md"
        ariaLabel={t("esignProvider.registryTitle")}>
        <SectionHeader level={2} title={t("esignProvider.registryTitle")} />
        <p className={css.note}>{t("esignProvider.registryLede")}</p>
        <ul className={css.list}>
          <li className={css.item}>
            <div className={css.grow}>
              <strong>{t("esignProvider.providerName")}</strong>
              <span className={css.muted}>
                {t("esignProvider.connectorName")}</span>
              <p className={css.note}>{t("esignProvider.providerNote")}</p>
            </div>
          </li>
        </ul>
      </Card>
      <Card container pad="md">
        <ul className={css.list}>
          <FeatureRow feature="esign-provider" />
        </ul>
      </Card>
      <PageFoot />
    </div>
  );
}
