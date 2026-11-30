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
import { hasRecord, roleIdOf, roleIds, roleLabel } from "./source";

const MAX_NAME = 60;

/**
 * `#/regulated-roles/list`: the roles the company keeps records for.
 * HR and the General manager add a role or take one off; each change
 * is stored, shown in the log, audited and can be undone. A role with
 * a record on file stays on the list, so a record is never dropped by
 * a click. The company decides what its list holds; the product ships
 * no list of its own and says nothing about what any regulator wants.
 */
export function RoleList() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const ids = roleIds(state);
  const mayEdit = !state.readOnly;
  const groups: SettingsGroup[] = [
    { title: t("swMisc.rrListTitle"), items: [{ key: "list",
      label: t("swMisc.rrListLabel"),
      value: t("swMisc.rrRoles", { count: ids.length }),
      list: ids.map((id) => hasRecord(id)
        ? t("swMisc.rrOnFile", { role: roleLabel(id) }) : roleLabel(id)),
      help: t("swMisc.rrListHelp") }] },
    { title: t("swMisc.rrChange"), items: [
      { key: "add", label: t("swMisc.rrAdd"),
        value: t("swMisc.rrTypeName"), editable: mayEdit,
        help: t("swMisc.rrAddHelp") },
      { key: "remove", label: t("swMisc.rrRemove"),
        value: t("swMisc.rrTypeName"), editable: mayEdit,
        help: t("swMisc.rrRemoveHelp") },
    ] },
  ];
  const log: ChangeLogEntry[] = state.regRoleEdits.map((e) => ({
    when: formatDate(e.on, lang), who: `${data.employee(e.by).name.en}, ` +
      `${data.employee(e.by).role.en}`,
    what: e.undone ? `${e.what} (undone)` : e.what }));
  const onSave = (key: string, text: string): string | null => {
    const id = roleIdOf(text);
    if (id === "" || text.trim().length > MAX_NAME) {
      return t("swMisc.rrNameLength", { max: MAX_NAME });
    }
    const add = key === "add";
    if (add && ids.includes(id)) return t("swMisc.rrAlready");
    if (!add && !ids.includes(id)) {
      return t("swMisc.rrNoRole");
    }
    if (!add && hasRecord(id)) {
      return t("swMisc.rrHasRecord");
    }
    const what = t(add ? "swMisc.rrAddedTo" : "swMisc.rrTakenOff",
      { role: roleLabel(id) });
    const editId = state.nextRegRoleEdit;
    dispatch({ type: "regrole-list", edit: { kind: add ? "add" : "remove",
      roleId: id, what, by: personFor(data, state.role), role: state.role,
      on: data.people.asOf } });
    toast.show(`${what}.`, () => dispatch({ type: "regrole-list-undo",
      id: editId }));
    return null;
  };
  return (
    <SettingsPage title={t("swMisc.rrListPage")}
      lede={t("swMisc.rrListLede")}
      groups={groups} log={log}
      {...(mayEdit ? { onSave } : {})} />
  );
}
