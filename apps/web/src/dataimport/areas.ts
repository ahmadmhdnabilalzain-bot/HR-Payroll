// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { pendingOf } from "./state";

/** Setup, Data: file import with dry run and roll back. HR and the
 * General manager only; the IT manager sees no pay and cannot open it. */
export const AREAS: readonly Area[] = [
  { id: "setup.data-import", section: "setup", group: "data",
    label: { en: "People import", ar: "استيراد الموظفين" },
    status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "dimport" },
    count: (c) => c.state.role === "gm" ? pendingOf(c.state).length : 0,
    keywords: "import csv file dry run batch roll back opening balances " +
      "previous payroll year to date gratuity leave balance people " +
      "migration استيراد ملف أرصدة افتتاحية" },
];
