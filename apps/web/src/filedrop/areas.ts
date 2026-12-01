// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The three Setup pages of Reports by SFTP, for HR and the General
 * manager only (the IT manager is outside: `noIt`). They sit under
 * Connections; the switch in Finance features (finswitch) hides them
 * while the feature is off, through `finAreaOn` (its "filedrop." prefix).
 */
export const AREAS: readonly Area[] = [
  { id: "filedrop.destinations", section: "setup", group: "connections",
    label: { en: "Destinations", ar: "الوجهات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "filedrop", rest: ["destinations"] },
    keywords: "sftp report drop destination host folder key demo " +
      "التقارير SFTP وجهة مضيف مجلد مفتاح" },
  { id: "filedrop.schedules", section: "setup", group: "connections",
    label: { en: "Schedules", ar: "الجداول" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "filedrop", rest: ["schedules"] },
    keywords: "sftp report schedule daily monthly send demo " +
      "التقارير SFTP جدول يومي شهري إرسال" },
  { id: "filedrop.log", section: "setup", group: "connections",
    label: { en: "Delivery log", ar: "سجل التسليم" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "filedrop", rest: ["log"] },
    keywords: "sftp report delivery log outbox inbox demo " +
      "التقارير SFTP سجل تسليم صندوق الصادر" },
];
