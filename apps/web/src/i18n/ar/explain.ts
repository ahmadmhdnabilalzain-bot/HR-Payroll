// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { explain as en } from "../en/explain";
import type { ArOf } from "../types";

export const explain: ArOf<typeof en> = {
  open: "طريقة الحساب: {title}",
  limit: "الحد",
  limitOf: "من",
  close: "إغلاق",
  working: "طريقة الحساب",
  inputs: "المدخلات",
  rules: "القواعد المستخدمة",
  notDone: "غير محسوب هنا",
  official: "مصدر رسمي",
  secondary: "مصدر ثانوي",
  convention: "قاعدة عمل لدينا",
  unsourced: "بلا مصدر بعد",
  scope: "{scope}. بيانات وهمية.",
  how: "طريقة الحساب",
};

declare module "../types" {
  interface ArCatalogParts { explain: typeof explain }
}
