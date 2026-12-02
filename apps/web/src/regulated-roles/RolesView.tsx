import { useEffect } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Outside } from "../shell/Outside";
import { StatusChip, type KitTone } from "../ui/kit";
import { FilterList, ReportPage } from "../ui/templates";
import type { ViewProps } from "../views";
import s from "./regulated-roles.module.css";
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

const TONE: Record<RoleState, KitTone> = {
  "on-file": "positive", expires: "attention", missing: "critical",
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
  const { t } = useLocale();
  const rows = roleRows(data.payCalendar().asOf, roleIds(state));
  return (
    <FilterList title={t("swMisc.rrTitle")}
      lede={t("swMisc.rrRegisterLede")}
      meta={<span>{t("swMisc.rrRetention",
        { text: retentionText() })}</span>}
      rows={rows} rowKey={(r) => r.roleId} summary={[]}
      searchText={(r) => `${r.label} ${holderName(data, r)}`}
      rowHref={(r) => itemHref("regulated-role", r.roleId)}
      avatar={(r) => r.holderId === null ? undefined
        : { id: r.holderId, name: holderName(data, r) }}
      columns={[
        { key: "role", label: t("swMisc.rrColRole"), render: (r: RoleRow) => (
          <span className={s.cell}>{r.label}
            <small>{holderName(data, r)}</small></span>) },
        { key: "ref", label: t("swMisc.rrReference"), render: (r) =>
          r.record?.reference ?? t("swMisc.rrNone") },
        { key: "end", label: t("swMisc.rrEndsOn"), render: (r) =>
          r.record?.expiresOn ?? t("swMisc.rrNoEnd") },
        { key: "st", label: t("swMisc.rrStatus"), render: (r) => (
          <span><StatusChip tone={TONE[r.state]}>{STATE_WORD[r.state]}
          </StatusChip> <small>{stateNote(r)}</small></span>) },
        { key: "so", label: t("swMisc.rrSignoff"), render: (r) =>
          state.regRoleSignoffs[r.roleId] === undefined
            ? t("swMisc.rrNotSigned") : t("swMisc.rrComplete") },
      ]}
      pdf={(shown) => registerDoc(data, shown, state.regRoleSignoffs)}
      empty={t("swMisc.rrEmpty")} />
  );
}

function RolesReport() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const rows = roleRows(data.payCalendar().asOf, roleIds(state));
  return (
    <ReportPage title={t("swMisc.rrReportTitle")}
      period={t("swMisc.rrAsOf", { date: data.payCalendar().asOf })}
      columns={[{ label: t("swMisc.rrColRole") },
        { label: t("swMisc.rrHolder") }, { label: t("swMisc.rrStatus") },
        { label: t("swMisc.rrEndsOn") }]}
      rows={rows.map((r) => [r.label, holderName(data, r),
        `${STATE_WORD[r.state]}. ${stateNote(r)}`,
        r.record?.expiresOn ?? t("swMisc.rrNoEnd")])}
      note={t("swMisc.rrReportNote")}
      csvName="regulated-roles"
      crumbs={[{ label: t("swMisc.rrTitle"),
        href: "#/regulated-roles/register" }]} />
  );
}
