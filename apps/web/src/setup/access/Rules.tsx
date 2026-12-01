import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { SettingsPage } from "../../ui/templates";
import type { AccessData } from "./data";

/** S21: who decides each kind of request (read only in the demo). */
export function ApprovalRules(p: { d: AccessData }) {
  const { t } = useLocale();
  return (
    <SettingsPage title={t("swSetup.rulesTitle")}
      lede={t("swSetup.rulesLede")}
      groups={[{ title: t("swSetup.rulesGroup"), items: p.d.rules.map((r) => ({
        key: r.id, label: r.label, value: r.roleLabel,
        help: r.text })) }]}
      log={[]} />
  );
}

const permLabel = (d: AccessData, id: string): string =>
  d.permissions.find((x) => x.id === id)?.label ?? id;

/** S22: pairs of actions no one should hold together, checked today. */
export function Separation(p: { d: AccessData }) {
  const { d } = p;
  const { t } = useLocale();
  return (
    <SettingsPage title={t("swSetup.sepTitle")}
      lede={t("swSetup.sepLede", { count: d.users.length })}
      groups={[{ title: t("swSetup.sepGroup"), items: d.checks.map((c) => ({
        key: c.id, label: c.label,
        value: c.breaches.length === 0 ? t("swSetup.sepHolds")
          : t("swSetup.sepToFix", { count: c.breaches.length }),
        help: t("swSetup.sepHelp", {
          a: permLabel(d, c.permissions[0]),
          b: permLabel(d, c.permissions[1]).toLowerCase(),
          tail: c.breaches.length === 0 ? t("swSetup.sepNone")
            : t("swSetup.sepHeld", { names: c.breaches.map((b) =>
              d.names[b]).join(", ") }) }) })) }]}
      log={[]} />
  );
}

/** S23: the second sign-in step and single sign-on. */
export function SignIn(p: { d: AccessData }) {
  const { d } = p;
  const { t } = useLocale();
  const without = d.users.filter((u) => u.mfaText !== "On");
  const { state } = useDemo();
  // While the Single sign-on switch is off the row reads as before.
  const ssoOn = state.featureOn.sso;
  const set = state.sso.setting;
  const ssoKey: MessageKey = !set.on ? "sso.stateOff"
    : set.require ? "sso.stateRequired" : "sso.stateDemo";
  return (
    <SettingsPage title={t("swSetup.signinTitle")}
      lede={t("swSetup.signinLede")}
      groups={[{ title: t("swSetup.signinGroup"), items: [
        { key: "mfa", label: t("swSetup.signinAdmin"),
          value: t("swSetup.signinRequired"),
          help: d.settings.mfaText },
        { key: "without", label: t("swSetup.signinWithout"),
          value: without.length === 0 ? t("swSetup.signinNone")
            : String(without.length),
          help: without.length === 0 ? t("swSetup.signinEvery")
            : t("swSetup.signinNoAdmin", {
              names: without.map((u) => u.name).join(", ") }) }] },
      { title: t("swSetup.signinSso"), items: [{ key: "sso",
        label: t("swSetup.signinCompany"),
        value: ssoOn ? t(ssoKey) : t("swSetup.signinNotSet"),
        help: d.settings.ssoText,
        ...(ssoOn ? { href: hrefOf("setup", "access", "sso") } : {}) }] }]}
      log={[]} />
  );
}
