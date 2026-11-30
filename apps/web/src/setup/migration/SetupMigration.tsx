import { Suspense } from "react";
import { canSeePayRecords } from "../../pay/derive";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { PageHead } from "../../ui/templates";
import type { ViewProps } from "../../views";
import { CustomFields } from "./Fields";
import { ParallelRun } from "./Parallel";
import s from "../../pay/gate/gate.module.css";

/**
 * WP16's Setup screens under `#/setup/migration/<screen>`: the
 * parallel run against the old system, and custom fields. The parallel
 * run shows people's pay, so only HR and the General manager open it
 * (IT reaches every other Setup area HR reaches).
 */
export function SetupMigration(p: ViewProps) {
  const { state } = useDemo();
  const { t } = useLocale();
  const loading = <div className={s.page}>
    <p className={s.muted}>{t("swSetup.migWorking")}</p></div>;
  if (p.rest[1] === "fields") return <CustomFields />;
  if (!canSeePayRecords(state.role)) {
    return (
      <div className={s.page}>
        <PageHead title={t("swSetup.migOutside")}
          lede={t("swSetup.migOutsideLede")}
          back={{ label: t("swSetup.migBackHome"), href: hrefOf("home") }} />
      </div>
    );
  }
  return <Suspense fallback={loading}><ParallelRun /></Suspense>;
}
