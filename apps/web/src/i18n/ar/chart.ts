// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { chart as en } from "../en/chart";
import type { ArOf } from "../types";

export const chart: ArOf<typeof en> = {
  other: "أخرى",
  item: "البند",
  value: "القيمة",
  share: "النسبة",
  period: "الفترة",
  explore: "قيم الرسم. استخدم مفاتيح الأسهم للتنقل بينها.",
};

declare module "../types" {
  interface ArCatalogParts { chart: typeof chart }
}
