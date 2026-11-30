import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import {
  SettingsPage,
  type ChangeLogEntry,
  type SettingsGroup,
} from "../ui/templates";
import { useToast } from "../ui/Toast";
import { configuredWindow, windowDays } from "./source";
import { useSay } from "./words";

const KEY = "clawbackWindowDays";

/**
 * `#/commissions/settings`: the module's one setting, the number of
 * days after a policy starts within which a cancellation gives its
 * commission back. HR and the General manager change it; the change
 * is stored, shown in the log, audited and can be undone. The window
 * is the company's own entry: the product states no rule of any
 * regulator.
 */
export function CommissionSettings() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const say = useSay();
  const days = windowDays(state);
  const mayEdit = !state.readOnly;
  const groups: SettingsGroup[] = [{ title: t("swMisc.comCancelled"), items: [{
    key: KEY, label: t("swMisc.comSetDays"),
    value: t("swMisc.comSetValue", { days }), editable: mayEdit,
    help: t("swMisc.comSetHelp", { days: configuredWindow() }) }] }];
  const log: ChangeLogEntry[] = state.agentSettings.map((e) => ({
    when: formatDate(e.on, lang), who: `${data.employee(e.by).name.en}, ` +
      `${data.employee(e.by).role.en}`,
    what: e.undone ? `${e.what} (undone)` : e.what }));
  const onSave = (_key: string, text: string): string | null => {
    const n = Number(text.trim().split(/\s+/)[0]);
    if (!Number.isInteger(n) || n < 1 || n > 365) {
      return t("swMisc.comSetBad");
    }
    if (n === days) return t("swMisc.comSetSame");
    const what = "Days a cancelled policy gives commission back set " +
      `to ${n}`;
    const id = state.nextAgentSetting;
    dispatch({ type: "agentcom-setting", edit: { key: KEY, value: n, what,
      by: personFor(data, state.role), role: state.role,
      on: data.people.asOf } });
    toast.show(`${what}.`, () => dispatch({ type: "agentcom-setting-undo",
      id }));
    return null;
  };
  return (
    <SettingsPage title={t("swMisc.comSettingsTitle")}
      lede={t("swMisc.comSettingsLede")}
      groups={groups} log={log}
      {...(mayEdit ? { onSave } : {})} />
  );
}
