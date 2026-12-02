import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { isOffice } from "./access";
import { housingExpiryRows } from "./housing";
import { enabled } from "./ops-modules";
import { Card, SectionHeader } from "../../ui/kit";
import { kitExpiryRows, unreturnedFor } from "./ppe";
import { useLiteOps } from "./ui";
import s from "./ops.module.css";

/**
 * Small overlays other pages show while a module is on (never a change
 * to the shared lists or the package's views, so counts elsewhere hold):
 *   - `OpsRenewals`: kit expiry and lease and utility dates, under
 *     Documents expiring, for HR and the General manager;
 *   - `useKitTab`: a "Kit and uniform" tab on a leaver's record that
 *     lists what is not back.
 */
export function OpsRenewals() {
  const c = useLiteOps();
  const { t } = useLocale();
  if (!isOffice(c.viewer)) return null;
  const kit = enabled(c.set, "ppe") ? kitExpiryRows(c).filter((r) =>
    r.daysLeft <= 90) : [];
  const home = enabled(c.set, "housing") ? housingExpiryRows(c).filter((r) =>
    r.daysLeft <= 90) : [];
  if (kit.length + home.length === 0) return null;
  return (
    <Card as="section" labelledBy="ops-ren" container>
      <SectionHeader level={2} id="ops-ren" title={t("swIntelOps.ovTitle")} />
      <p className={s.muted}>{t("swIntelOps.ovNote")}</p>
      <ul className={s.list}>
        {kit.map((r) => (
          <li key={r.id} className={s.cardHead}>
            <a href={hrefOf("intel", "ppe")}>{t("swIntelOps.ovKitRow",
              { label: r.label, name: c.name(r.employeeId) })}</a>
            <span className={s.meta}>{t("swIntelOps.ovRunsOut",
              { date: r.expiresOn })}</span>
          </li>))}
        {home.map((r) => (
          <li key={r.id} className={s.cardHead}>
            <a href={hrefOf("intel", "housing")}>{r.label}</a>
            <span className={s.meta}>{t("swIntelOps.ovDue",
              { date: r.dueOn })}</span>
          </li>))}
      </ul>
    </Card>
  );
}

export interface KitTab { id: string; label: string;
  render: () => ReactNode }

/** The leaver's kit tab, or null when the module is off or none held. */
export function useKitTab(employeeId: string): KitTab | null {
  const c = useLiteOps();
  const { t } = useLocale();
  if (!enabled(c.set, "ppe") || !isOffice(c.viewer)) return null;
  const held = unreturnedFor(c, employeeId);
  if (held.length === 0) return null;
  return { id: "kit", label: t("swIntelOps.ovTabLabel",
    { n: String(held.length) }),
    render: () => (
      <ul className={s.list} aria-label={t("swIntelOps.ovAria")}>
        {held.map((i) => (
          <li key={i.id} className={s.cardHead}>
            <span>{t("swIntelOps.ovItem",
              { type: i.typeName, size: i.size })}</span>
            <span className={s.meta}>{t("swIntelOps.ovIssued",
              { date: i.issuedOn })}</span>
          </li>))}
        <li><a href={hrefOf("intel", "ppe")}>
          {t("swIntelOps.ovMarkReturned")}</a></li>
      </ul>) };
}
