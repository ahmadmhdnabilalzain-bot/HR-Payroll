import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { SettingsPage } from "../ui/templates";
import { usePay } from "./load";

/** Pay groups: who is paid together, and when (read-only here). */
export function PayGroups() {
  const pay = usePay();
  const { t } = useLocale();
  return (
    <SettingsPage title={t("swPay.grpTitle")} lede={t("swPay.grpLede")}
      groups={pay.groups.map((g) => ({ title: g.label, items: [
        { key: `${g.id}-n`, label: t("swPay.grpPeople"),
          value: String(g.names.length), href: hrefOf("people"),
          list: g.names.slice(0, 6),
          ...(g.names.length > 6
            ? { help: t("swPay.grpMore",
              { count: g.names.length - 6 }) } : {}) },
        { key: `${g.id}-day`, label: t("swPay.grpPayday"),
          value: g.payday },
      ] }))}
      log={[]} />
  );
}

/** Pay elements: every line a payslip can carry, and how it is set. */
export function PayElements() {
  const pay = usePay();
  const { t } = useLocale();
  const of = (type: "earning" | "deduction") => pay.elements
    .filter((e) => e.type === type).map((e) => ({ key: e.code,
      label: e.label, value: e.salaryFile, help: e.howSet }));
  return (
    <SettingsPage title={t("swPay.elTitle")} lede={t("swPay.elLede")}
      groups={[{ title: t("swPay.elEarnings"), items: of("earning") },
        { title: t("swPay.shDeductions"), items: of("deduction") }]}
      log={[]} />
  );
}
