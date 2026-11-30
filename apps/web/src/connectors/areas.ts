// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The connectors page, in Setup under Connections. HR and the General
 * manager only: a journal file holds pay, so the IT manager is outside
 * (`noIt`, and the view's own guard).
 */
export const AREAS: readonly Area[] = [
  { id: "setup.connectors", section: "setup", group: "connections",
    label: { en: "Named connectors", ar: "الموصّلات المسماة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "setup", rest: ["connectors"] },
    blurb: "Demo adapters: journal files in the layout of eight generic " +
      "accounting packages and ERP systems, and supplier and customer " +
      "file checks.",
    keywords: "connectors named integrations demo adapter accounting " +
      "package erp system journal export import supplier customer chart " +
      "of accounts mapping demo run error log layout" },
];
