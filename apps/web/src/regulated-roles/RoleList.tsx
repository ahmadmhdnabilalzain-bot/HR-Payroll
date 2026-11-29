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
  const { lang } = useLocale();
  const toast = useToast();
  const ids = roleIds(state);
  const mayEdit = !state.readOnly;
  const groups: SettingsGroup[] = [
    { title: "The list", items: [{ key: "list",
      label: "Roles the company keeps records for",
      value: `${ids.length} ${ids.length === 1 ? "role" : "roles"}`,
      list: ids.map((id) => hasRecord(id)
        ? `${roleLabel(id)}, a record is on file` : roleLabel(id)),
      help: "The register holds the fact of a record, never its " +
        "contents." }] },
    { title: "Change the list", items: [
      { key: "add", label: "Add a role", value: "Type a name",
        editable: mayEdit, help: "For example, Head of risk. The role " +
          "shows in the register with no record until one is entered." },
      { key: "remove", label: "Take a role off the list",
        value: "Type a name", editable: mayEdit,
        help: "Type the role's name as the list shows it. A role with " +
          "a record on file cannot be taken off." },
    ] },
  ];
  const log: ChangeLogEntry[] = state.regRoleEdits.map((e) => ({
    when: formatDate(e.on, lang), who: `${data.employee(e.by).name.en}, ` +
      `${data.employee(e.by).role.en}`,
    what: e.undone ? `${e.what} (undone)` : e.what }));
  const onSave = (key: string, text: string): string | null => {
    const id = roleIdOf(text);
    if (id === "" || text.trim().length > MAX_NAME) {
      return `Type a role name of up to ${MAX_NAME} letters.`;
    }
    const add = key === "add";
    if (add && ids.includes(id)) return "That role is already on the list.";
    if (!add && !ids.includes(id)) {
      return "No role on the list has that name.";
    }
    if (!add && hasRecord(id)) {
      return "That role has a record on file, so it stays on the list.";
    }
    const what = `${roleLabel(id)} ${add ? "added to" : "taken off"} ` +
      "the list";
    const editId = state.nextRegRoleEdit;
    dispatch({ type: "regrole-list", edit: { kind: add ? "add" : "remove",
      roleId: id, what, by: personFor(data, state.role), role: state.role,
      on: data.people.asOf } });
    toast.show(`${what}.`, () => dispatch({ type: "regrole-list-undo",
      id: editId }));
    return null;
  };
  return (
    <SettingsPage title="Regulated role list"
      lede={"The roles the company keeps records for. HR and the " +
        "General manager change the list."}
      groups={groups} log={log}
      {...(mayEdit ? { onSave } : {})} />
  );
}
