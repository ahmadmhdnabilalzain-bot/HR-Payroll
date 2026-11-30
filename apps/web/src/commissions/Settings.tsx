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
  const { lang } = useLocale();
  const toast = useToast();
  const say = useSay();
  const days = windowDays(state);
  const mayEdit = !state.readOnly;
  const groups: SettingsGroup[] = [{ title: "Cancelled policies", items: [{
    key: KEY, label: "Days a cancelled policy gives commission back",
    value: `${days} days`, editable: mayEdit,
    help: "A policy cancelled within this many days of its start gives " +
      "its commission back. The company's own entry; the setting on " +
      `file is ${configuredWindow()} days. Type a number of days.` }] }];
  const log: ChangeLogEntry[] = state.agentSettings.map((e) => ({
    when: formatDate(e.on, lang), who: `${data.employee(e.by).name.en}, ` +
      `${data.employee(e.by).role.en}`,
    what: e.undone ? `${e.what} (undone)` : e.what }));
  const onSave = (_key: string, text: string): string | null => {
    const n = Number(text.trim().split(/\s+/)[0]);
    if (!Number.isInteger(n) || n < 1 || n > 365) {
      return "Type a whole number of days from 1 to 365.";
    }
    if (n === days) return "That is already the setting.";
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
    <SettingsPage title="Commission settings"
      lede={"How agent and broker commission is worked out. HR and the " +
        "General manager change it. " + say("not.line")}
      groups={groups} log={log}
      {...(mayEdit ? { onSave } : {})} />
  );
}
