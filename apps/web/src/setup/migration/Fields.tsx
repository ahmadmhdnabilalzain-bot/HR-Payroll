import { Suspense } from "react";
import { useExtras } from "../../demo/data/payroll-extras-load";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, SectionHeader } from "../../ui/kit";
import { maskNode, useMaskText } from "../../ui/mask";
import { Empty, PageFoot, PageHead } from "../../ui/templates";
import { SalaryFile } from "../../tenant/say";
import s from "./migration.module.css";

function FieldsPage() {
  const x = useExtras();
  const { t, lang } = useLocale();
  const mask = useMaskText();
  const groups = [{ title: t("swSetup.fieldsGroup"),
    items: x.fields.map((f) => ({ key: f.id, label: f.label,
      value: f.shownOn.join(", "),
      help: t("swSetup.fieldsHelp", { type: f.typeText,
        need: f.required ? t("swSetup.fieldsRequired")
          : t("swSetup.fieldsOptional"), help: f.help[lang] }) })) },
  { title: t("swSetup.fieldsNever"), items: [{ key: "limits",
    label: t("swSetup.fieldsNeverLabel", { file: SalaryFile() }),
    value: t("swSetup.fieldsNeverValue"),
    help: x.fieldLimits }] }];
  return (
    <div className={s.page}>
      <PageHead title={t("swSetup.fieldsTitle")}
        lede={t("swSetup.fieldsLede")}
        state={{ word: t("tpl.stateSaved") }} />
      {groups.map((g, gi) => {
        const titleId = `fields-group-${gi}`;
        return (
          <Card key={g.title} as="section" labelledBy={titleId}
            pad="none" informational>
            <div className={s.cardHead}>
              <SectionHeader level={2} id={titleId} title={g.title} />
            </div>
            <ul className={s.list}>
              {g.items.map((it) => (
                <li key={it.key} className={s.row}>
                  <span className={s.text}>
                    <span>{maskNode(mask, it.label)}</span>
                    {it.help !== undefined && (
                      <small>{maskNode(mask, it.help)}</small>)}
                  </span>
                  <span className={s.value}>{maskNode(mask, it.value)}</span>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      <Card as="section" labelledBy="fields-changes" pad="none"
        informational>
        <div className={s.cardHead}>
          <SectionHeader level={2} id="fields-changes"
            title={t("tpl.changes")} />
        </div>
        <Empty compact title={t("tpl.noChanges")} />
      </Card>
      <PageFoot />
    </div>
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
