// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The Demo connectors page, in Setup under Connections. HR and the
 * General manager only: a deal's value is money, so the IT manager is
 * outside (`noIt`, and the view's own guard). It is off until the module
 * is switched on (`?on=demo-connectors`).
 */
export const AREAS: readonly Area[] = [
  { id: "setup.demo-connectors", section: "setup", group: "connections",
    label: { en: "Demo connectors", ar: "الموصّلات التجريبية" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "demo-connectors" },
    blurb: "Two Demo connectors: a sales system that brings fictional " +
      "opportunities into the CRM, and an issue tracker kept in step " +
      "with project tasks.",
    keywords: "demo connector sales system issue tracker crm " +
      "opportunities import tasks project mapping run log idempotent " +
      "sync fictional" },
];
