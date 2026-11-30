import { Suspense } from "react";
import { useExtras } from "../../demo/data/payroll-extras-load";
import { useLocale } from "../../i18n/LocaleProvider";
import { SettingsPage } from "../../ui/templates";
import s from "../../pay/gate/gate.module.css";
import { SalaryFile } from "../../tenant/say";

function FieldsPage() {
  const x = useExtras();
  const { t } = useLocale();
  return (
    <SettingsPage title={t("swSetup.fieldsTitle")}
      lede={t("swSetup.fieldsLede")}
      groups={[{ title: t("swSetup.fieldsGroup"), items: x.fields.map((f) =>
        ({ key: f.id, label: f.label, value: f.shownOn.join(", "),
          help: t("swSetup.fieldsHelp", { type: f.typeText,
            need: f.required ? t("swSetup.fieldsRequired")
              : t("swSetup.fieldsOptional"), help: f.help }) })) },
      { title: t("swSetup.fieldsNever"), items: [{ key: "limits",
        label: t("swSetup.fieldsNeverLabel", { file: SalaryFile() }),
        value: t("swSetup.fieldsNeverValue"),
        help: x.fieldLimits }] }]}
      log={[]} />
  );
}

/** S08: the list of extra employee fields and where each shows. */
export function CustomFields() {
  const { t } = useLocale();
  return (
    <Suspense fallback={<div className={s.page}>
      <p className={s.muted}>{t("swSetup.fieldsLoading")}</p></div>}>
      <FieldsPage />
    </Suspense>
  );
}
