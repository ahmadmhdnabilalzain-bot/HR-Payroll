import { SettingsPage } from "../../ui/templates";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { StructureData } from "./data";

/** S02: which papers are tracked, and when a reminder goes out. */
export function Documents(p: { d: StructureData }) {
  const { lang, t } = useLocale();
  const { d } = p;
  const day = (iso: string): string => formatDate(iso, lang);
  // The demo strings carry both languages; the page shows the chosen one.
  return (
    <SettingsPage title={t("swSetup.dcTitle")}
      lede={t("swSetup.dcLede")}
      groups={[
        { title: t("swSetup.dcTypes"), items: d.docTypes.map((ty) => ({
          key: ty.id, label: ty.label,
          value: ty.display.reminders[lang],
          help: t("swSetup.dcHelp", { applies: ty.appliesTo[lang],
            onFile: ty.display.onFile[lang] }) +
            (ty.expiringSoon > 0 ? t("swSetup.dcEnding",
              { count: ty.expiringSoon }) : "") })) },
        { title: t("swSetup.dcComing"), items: d.docsSoon.map((x) => ({
          key: x.id,
          label: t("swSetup.dcWhoLabel", { who: x.who, label: x.label }),
          value: t("swSetup.dcEnds", { date: day(x.expiresOn) }),
          help: t("swSetup.dcRemindersOn", { dates: x.reminders.map(day)
            .join(t("swSetup.dcAnd")) }) +
            (x.reminders[1]! <= d.asOf ? t("swSetup.dcBothDue")
              : "") })) }]}
      log={[]} />
  );
}
