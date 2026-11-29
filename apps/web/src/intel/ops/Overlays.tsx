import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { isOffice } from "./access";
import { housingExpiryRows } from "./housing";
import { enabled } from "./ops-modules";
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
  if (!isOffice(c.viewer)) return null;
  const kit = enabled(c.set, "ppe") ? kitExpiryRows(c).filter((r) =>
    r.daysLeft <= 90) : [];
  const home = enabled(c.set, "housing") ? housingExpiryRows(c).filter((r) =>
    r.daysLeft <= 90) : [];
  if (kit.length + home.length === 0) return null;
  return (
    <section className={s.section} aria-labelledby="ops-ren">
      <h2 className={s.h2} id="ops-ren">Kit and housing dates</h2>
      <p className={s.muted}>From the kit and housing modules. They are not
        papers, so they are not counted above.</p>
      <ul className={s.list}>
        {kit.map((r) => (
          <li key={r.id} className={s.cardHead}>
            <a href={hrefOf("intel", "ppe")}>{r.label}, {c.name(r.employeeId)}
            </a>
            <span className={s.meta}>{`Runs out ${r.expiresOn}`}</span>
          </li>))}
        {home.map((r) => (
          <li key={r.id} className={s.cardHead}>
            <a href={hrefOf("intel", "housing")}>{r.label}</a>
            <span className={s.meta}>{`Due ${r.dueOn}`}</span>
          </li>))}
      </ul>
    </section>
  );
}

export interface KitTab { id: string; label: string;
  render: () => ReactNode }

/** The leaver's kit tab, or null when the module is off or none held. */
export function useKitTab(employeeId: string): KitTab | null {
  const c = useLiteOps();
  if (!enabled(c.set, "ppe") || !isOffice(c.viewer)) return null;
  const held = unreturnedFor(c, employeeId);
  if (held.length === 0) return null;
  return { id: "kit", label: `Kit and uniform (${String(held.length)})`,
    render: () => (
      <ul className={s.list} aria-label="Kit not returned">
        {held.map((i) => (
          <li key={i.id} className={s.cardHead}>
            <span>{i.typeName}, size {i.size}</span>
            <span className={s.meta}>Issued {i.issuedOn}. Not returned.
            </span>
          </li>))}
        <li><a href={hrefOf("intel", "ppe")}>Mark items returned</a></li>
      </ul>) };
}
