import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { SettingsPage, type ChangeLogEntry,
  type SettingsGroup } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { monthsText, usePrivacyView } from "./common";

/**
 * S26: how long each kind of record is kept, and the days to answer a
 * request. Company choices, shown as samples to confirm with counsel.
 */
export function Settings() {
  const v = usePrivacyView();
  const toast = useToast();
  const { t } = useLocale();
  const { src, state, dispatch, lang, canEdit } = v;
  const confirm = t("swSetup.setToConfirm");
  const groups: SettingsGroup[] = [
    { title: t("swSetup.setGroupKept"), items: src.categories.map((c) => ({
      key: `months:${c.id}`, label: c.name,
      value: monthsText(v.months[c.id]!, t),
      help: t("swSetup.setHelpMonths", { holds: c.holds, confirm }),
      editable: canEdit })) },
    { title: t("swSetup.setGroupStaff"), items: [{ key: "days",
      label: t("swSetup.setDaysLabel"),
      value: t("swSetup.setDaysValue", { days: v.days }),
      help: t("swSetup.setDaysHelp", { confirm }),
      editable: canEdit }] },
  ];
  const labels = new Map(groups.flatMap((g) => g.items)
    .map((i) => [i.key, i.label]));
  const log: ChangeLogEntry[] = state.privacyEdits.map((e) => ({
    when: formatDate(e.on, lang), who: `${e.who}, ${e.role}`,
    what: e.undone ? t("swSetup.setUndone", { what: e.what })
      : e.what }));
  const onSave = (key: string, text: string): string | null => {
    const n = Number(text.trim().split(/\s+/)[0]);
    const isDays = key === "days";
    const max = isDays ? 90 : 180;
    if (!Number.isInteger(n) || n < (isDays ? 1 : 0) || n > max) {
      return t("swSetup.setWhole", { min: isDays ? 1 : 0, max });
    }
    const now = isDays ? v.days : v.months[key.slice(7)];
    if (now === n) return t("swSetup.setAlready");
    const label = labels.get(key) ?? key;
    const what = isDays ? t("swSetup.setWhatDays", { n })
      : n === 0 ? t("swSetup.setWhatUntil", { label })
        : t("swSetup.setWhatAfter", { label, n });
    const nextId = state.nextPrivacy;
    dispatch({ type: "privacy-edit", edit: { key, value: n, what,
      ...v.stamp() } });
    toast.show(t("swSetup.setToast", { what }),
      () => dispatch({ type: "privacy-undo",
      id: nextId }));
    return null;
  };
  return (
    <SettingsPage title={t("swSetup.setTitle")}
      lede={src.notice + (canEdit ? "" : t("swSetup.privReadOnly"))}
        groups={groups}
      log={log} {...(canEdit ? { onSave } : {})} />
  );
}
