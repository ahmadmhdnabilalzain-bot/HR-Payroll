import { useEffect } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { itemHref } from "../item/href";
import { Outside } from "../shell/Outside";
import { FilterList, ReportPage, StatusPill } from "../ui/templates";
import type { StatusTone } from "../ui/templates";
import type { ViewProps } from "../views";
import { registerDoc } from "./docs";
import { RoleList } from "./RoleList";
import {
  holderName,
  retentionText,
  roleIds,
  roleRows,
  STATE_WORD,
  stateNote,
  type RoleRow,
  type RoleState,
} from "./source";

const TONE: Record<RoleState, StatusTone> = {
  "on-file": "done", expires: "warn", missing: "stop",
};

/**
 * `#/regulated-roles/register`: the roles the company lists, one row
 * each, with the fact of the record (On file, Expires, Missing).
 * `#/regulated-roles/report`: the same as a report. HR and the General
 * manager only; a role opens as an item page.
 */
export function RolesView(p: ViewProps) {
  const { state } = useDemo();
  const [page] = p.rest;
  const allowed = state.role === "hr" || state.role === "gm";
  useEffect(() => {
    if (page === undefined && allowed) navigate("regulated-roles",
      "register");
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "register": return <Register />;
    case "report": return <RolesReport />;
    case "list": return <RoleList />;
    default: return <Outside />;
  }
}

function Register() {
  const { data, state } = useDemo();
  const rows = roleRows(data.payCalendar().asOf, roleIds(state));
  return (
    <FilterList title="Regulated roles"
      lede={"The roles the company lists, who holds each and whether a " +
        "record is on file. The company enters the roles and the " +
        "records; this page holds the fact of a record, never its " +
        "contents. A sign-off means the record is complete as entered."}
      meta={<span>Retention of these records: {retentionText()}.</span>}
      rows={rows} rowKey={(r) => r.roleId} summary={[]}
      searchText={(r) => `${r.label} ${holderName(data, r)}`}
      rowHref={(r) => itemHref("regulated-role", r.roleId)}
      avatar={(r) => r.holderId === null ? undefined
        : { id: r.holderId, name: holderName(data, r) }}
      columns={[
        { key: "role", label: "Role", render: (r: RoleRow) => (
          <span>{r.label}<small>{holderName(data, r)}</small></span>) },
        { key: "ref", label: "Reference", render: (r) =>
          r.record?.reference ?? "None" },
        { key: "end", label: "Ends on", render: (r) =>
          r.record?.expiresOn ?? "No end date" },
        { key: "st", label: "Status", render: (r) => (
          <span><StatusPill tone={TONE[r.state]}>{STATE_WORD[r.state]}
          </StatusPill> <small>{stateNote(r)}</small></span>) },
        { key: "so", label: "Sign-off", render: (r) =>
          state.regRoleSignoffs[r.roleId] === undefined
            ? "Not signed off" : "Complete as entered" },
      ]}
      pdf={(shown) => registerDoc(data, shown, state.regRoleSignoffs)}
      empty="The company has not listed any role yet." />
  );
}

function RolesReport() {
  const { data, state } = useDemo();
  const rows = roleRows(data.payCalendar().asOf, roleIds(state));
  return (
    <ReportPage title="Regulated roles report"
      period={`As of ${data.payCalendar().asOf}`}
      columns={[{ label: "Role" }, { label: "Holder" },
        { label: "Status" }, { label: "Ends on" }]}
      rows={rows.map((r) => [r.label, holderName(data, r),
        `${STATE_WORD[r.state]}. ${stateNote(r)}`,
        r.record?.expiresOn ?? "No end date"])}
      note={"The fact of a record only, as the company entered it. No " +
        "result of any check is shown."}
      csvName="regulated-roles"
      crumbs={[{ label: "Regulated roles",
        href: "#/regulated-roles/register" }]} />
  );
}
