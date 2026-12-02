import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import { Outside } from "../../shell/Outside";
import { hrefOf } from "../../demo/route";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { Card } from "../../ui/kit";
import type { AccessData, PermissionView } from "./data";
import { EXTERNAL_ID } from "../auditor/external";
import { useExternalUsers } from "../auditor/useExternal";
import { Status } from "./ui";
import s from "./access.module.css";

const AREAS = ["Self-service", "People", "Operations", "Pay", "Reports",
  "Setup"];
const AREA_KEY: Record<string, MessageKey> = {
  "Self-service": "swSetup.areaSelf", People: "swSetup.areaPeople",
  Operations: "swSetup.areaOps", Pay: "swSetup.areaPay",
  Reports: "swSetup.areaReports", Setup: "swSetup.areaSetup" };
const areaText = (a: string, t: T): string => {
  const k = AREA_KEY[a];
  return k === undefined ? a : t(k);
};
const mfaShown = (m: string, t: T): string =>
  m === "On" ? t("swSetup.mfaOn") : m === "Off" ? t("swSetup.mfaOff") : m;
const base = (...r: string[]): string => hrefOf("setup", "access", ...r);

const isAdmin = (d: AccessData, rolesText: string): boolean =>
  d.roles.some((r) => r.admin && rolesText.split(", ").includes(r.label));

/** The permissions a list of ids holds, grouped under their area. */
function ByArea(p: { d: AccessData; ids: string[] }) {
  const { t } = useLocale();
  return (
    <div className={s.group}>
      {AREAS.map((area) => {
        const rows = p.d.permissions.filter((x) => x.area === area &&
          p.ids.includes(x.id));
        return rows.length === 0 ? null : (
          <section key={area} aria-label={areaText(area, t)}>
            <h2 className={s.blockTitle}>{areaText(area, t)}</h2>
            <Card pad="none" variant="flat" informational>
              <ul className={s.list}>
                {rows.map((x) => (
                  <li key={x.id} className={s.item}>{x.label}</li>
                ))}
              </ul></Card>
          </section>
        );
      })}
    </div>
  );
}

/** S20: the people who can sign in with more than the Employee role. */
export function UsersList(p: { d: AccessData }) {
  const { d } = p;
  const { t } = useLocale();
  const outside = useExternalUsers();
  const rows = [...d.users, ...outside];
  return (
    <FilterList title={t("swSetup.usersTitle")}
      lede={t("swSetup.usersLede", { count: d.users.length,
        rest: d.matrix.employeeOnlyText, outside: outside.length === 0 ? ""
          : t("swSetup.usersOutside") })}
      rows={rows} rowKey={(u) => u.id}
      searchText={(u) => `${u.name} ${u.jobText} ${u.rolesText} ${u.email}`}
      rowHref={(u) => u.id === EXTERNAL_ID ? hrefOf("setup", "auditor")
        : base("users", u.id)}
      segments={[{ id: "all", label: t("swSetup.usersSegEveryone"),
        match: () => true },
        { id: "admin", label: t("swSetup.usersSegAdmin"),
          match: (u) => isAdmin(d, u.rolesText) },
        { id: "nostep", label: t("swSetup.usersSegNoStep"),
          match: (u) => u.mfaText !== "On" }]}
      columns={[{ key: "n", label: t("swSetup.shPerson"),
          render: (u) => u.name },
        { key: "r", label: t("swSetup.shRole"),
          render: (u) => u.rolesText },
        { key: "m", label: t("swSetup.shSecondStep"), render: (u) => (
          <Status tone={u.mfaText === "On" ? "ok"
            : isAdmin(d, u.rolesText) ? "danger" : "warn"}>
            {mfaShown(u.mfaText, t)}
          </Status>) },
        { key: "l", label: t("swSetup.shLastSignIn"), end: true,
          render: (u) => u.lastSignInText }]}
      empty={t("swSetup.usersEmpty")} />
  );
}

export function UserRecord(p: { d: AccessData; id: string; tab: string;
  onTab(t: string): void }) {
  const { d } = p;
  const { t } = useLocale();
  const u = d.users.find((x) => x.id === p.id);
  if (u === undefined) return <NotFound back={base("users")} />;
  return (
    <RecordTabs title={u.name} lede={`${u.jobText}, ${u.email}`}
      back={{ label: t("swSetup.usersTitle"), href: base("users") }}
      stats={[{ label: t("swSetup.shRole"), value: u.rolesText },
        { label: t("swSetup.shSecondStep"),
          value: mfaShown(u.mfaText, t) },
        { label: t("swSetup.shLastSignIn"), value: u.lastSignInText }]}
      tab={p.tab === "signin" ? "signin" : "can"} onTab={p.onTab}
      tabs={[{ id: "can", label: t("swSetup.userTabCan"), render: () => (
        <ByArea d={d} ids={d.userPermissions[u.id] ?? []} />) },
      { id: "signin", label: t("swSetup.userTabSignin"), render: () => (
        <KeyValues items={[{ label: t("swSetup.userWorkEmail"),
          value: u.email },
          { label: t("swSetup.userSecondStep"),
            value: mfaShown(u.mfaText, t) },
          { label: t("swSetup.shAdded"), value: u.createdText },
          { label: t("swSetup.shLastSignIn"), value: u.lastSignInText },
          { label: t("swSetup.userRecord"), value: (
            <a href={hrefOf("people", u.employeeId)}>
              {t("swSetup.userOpenRecord")}</a>)
          }]} />) }]} />
  );
}

export function RolesList(p: { d: AccessData }) {
  const { d } = p;
  const { t } = useLocale();
  return (
    <FilterList title={t("swSetup.shRoles")}
      lede={t("swSetup.rolesLede")}
      rows={d.roles} rowKey={(r) => r.id}
      searchText={(r) => `${r.label} ${r.description}`}
      rowHref={(r) => base("roles", r.id)}
      columns={[{ key: "n", label: t("swSetup.shRole"),
          render: (r) => r.label },
        { key: "d", label: t("swSetup.rolesColShort"),
          render: (r) => r.description },
        { key: "m", label: t("swSetup.shSecondStep"), render: (r) => (
          r.admin ? t("swSetup.rolesRequired")
            : t("swSetup.rolesOptional")) },
        { key: "c", label: t("swSetup.shPeople"), end: true,
          render: (r) => r.userCount }]}
      empty={t("swSetup.rolesEmpty")} />
  );
}

export function RoleRecord(p: { d: AccessData; id: string; tab: string;
  onTab(t: string): void }) {
  const { d } = p;
  const { t } = useLocale();
  const r = d.roles.find((x) => x.id === p.id);
  if (r === undefined) return <NotFound back={base("roles")} />;
  const everyone = r.id === "employee";
  return (
    <RecordTabs title={r.label} lede={r.description}
      back={{ label: t("swSetup.shRoles"), href: base("roles") }}
      stats={[{ label: t("swSetup.shPeople"), value: r.userCount },
        { label: t("swSetup.roleActions"),
          value: t("swSetup.roleActionsOf", {
            count: r.permissionIds.length, total: d.permissions.length }) },
        { label: t("swSetup.shSecondStep"), value: r.admin
          ? t("swSetup.rolesRequired") : t("swSetup.rolesOptional") }]}
      tab={p.tab === "people" ? "people" : "can"} onTab={p.onTab}
      tabs={[{ id: "can", label: t("swSetup.roleTabCan"), render: () => (
        <ByArea d={d} ids={r.permissionIds} />) },
      { id: "people", label: t("swSetup.shPeople"), render: () => everyone ? (
        <p className={s.note}>{t("swSetup.roleEveryone")}</p>
      ) : r.holders.length === 0 ? (
        <p className={s.note}>{t("swSetup.roleNoOne")}</p>
      ) : (
        <Card pad="none" variant="flat" container>
          <ul className={s.list}>
            {r.holders.map((u) => (
              <li key={u.id}>
                <a className={s.item} href={base("users", u.id)}>
                  <span className={s.itemMain}>
                    <span>{u.name}</span><small>{u.jobText}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul></Card>) }]} />
  );
}

/** Who can do what: answers "who can approve a pay run?". */
export function WhoList(p: { d: AccessData }) {
  const { d } = p;
  const { t } = useLocale();
  return (
    <FilterList title={t("swSetup.whoTitle")}
      lede={t("swSetup.whoLede")}
      rows={d.permissions} rowKey={(x) => x.id}
      searchText={(x) => `${x.label} ${x.area} ${x.roleLabels.join(" ")}`}
      rowHref={(x) => base("who", x.id)}
      segments={[{ id: "all", label: t("swSetup.shAll"), match: () => true },
        ...["Pay", "People", "Setup"].map((a) => ({ id: a,
          label: areaText(a, t),
          match: (x: PermissionView) => x.area === a }))]}
      columns={[{ key: "n", label: t("swSetup.whoColAction"),
          render: (x) => x.label },
        { key: "a", label: t("swSetup.whoColArea"),
          render: (x) => areaText(x.area, t) },
        { key: "r", label: t("swSetup.shRoles"), render: (x) =>
          x.roleLabels.length > 2
            ? t("swSetup.whoRolesN", { count: x.roleLabels.length })
            : x.roleLabels.join(", ") },
        { key: "p", label: t("swSetup.shPeople"), end: true, render: (x) =>
          x.id === "self.view-own" ? t("swSetup.whoEveryone")
            : x.people.length }]}
      empty={t("swSetup.whoEmpty")} />
  );
}

export function PermissionRecord(p: { d: AccessData; id: string }) {
  const { t } = useLocale();
  const x = p.d.permissions.find((y) => y.id === p.id);
  if (x === undefined) return <NotFound back={base("who")} />;
  const all = x.id === "self.view-own";
  return (
    <RecordTabs title={x.label} lede={t("swSetup.whoArea",
      { area: areaText(x.area, t) })}
      back={{ label: t("swSetup.whoTitle"), href: base("who") }}
      stats={[{ label: t("swSetup.shPeople"),
        value: all ? t("swSetup.whoEveryone") : x.people.length },
        { label: t("swSetup.shRoles"), value: x.roleLabels.length }]}
      tabs={[{ id: "people", label: t("swSetup.shPeople"), render: () => all ? (
        <p className={s.note}>{t("swSetup.whoSelf")}</p>
      ) : (
        <Card pad="none" variant="flat" container>
          <ul className={s.list}>
            {x.people.map((w) => (
              <li key={w.employeeId}>
                <a className={s.item} href={base("users", `usr-${
                  w.employeeId.slice(4)}`)}>
                  <span className={s.itemMain}>
                    <span>{w.name}</span><small>{w.rolesText}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul></Card>) },
      { id: "roles", label: t("swSetup.shRoles"), render: () => (
        <Card pad="none" variant="flat" informational>
          <ul className={s.list}>
            {x.roleLabels.map((l) => <li key={l} className={s.item}>{l}</li>)}
          </ul></Card>) }]} />
  );
}

/** A page or record that is not there: the shell's not-found page. */
export function NotFound(p: { back: string }) {
  const { t } = useLocale();
  return <Outside missing back={{ label: t("swSetup.shSetup"),
    href: p.back }} />;
}
