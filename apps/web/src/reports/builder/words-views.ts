// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { Words } from "./types";

/** The words of the views panel and the gate; `{name}` style holes are
 * the same in both languages (a test holds it). */
export const WV = {
  title: { en: "Saved views", ar: "العروض المحفوظة" },
  nameLabel: { en: "Name of this view", ar: "اسم هذا العرض" },
  save: { en: "Save as view", ar: "حفظ كعرض" },
  saved: { en: "Saved {name}", ar: "تم حفظ {name}" },
  already: { en: "A view called {name} is already saved",
    ar: "يوجد عرض باسم {name} محفوظ مسبقًا" },
  none: { en: "No saved views yet. Save the report you built and it " +
    "waits here.", ar: "لا توجد عروض محفوظة بعد. احفظ التقرير الذي بنيته " +
    "ليبقى هنا." },
  open: { en: "Open", ar: "فتح" },
  opened: { en: "Opened {name}", ar: "تم فتح {name}" },
  remove: { en: "Remove", ar: "إزالة" },
  removed: { en: "Removed {name}", ar: "تمت إزالة {name}" },
  share: { en: "Share with", ar: "مشاركة مع" },
  shareOn: { en: "Shared {name} with {who}", ar: "تمت مشاركة {name} مع {who}" },
  shareOff: { en: "Stopped sharing {name}",
    ar: "أُوقفت مشاركة {name}" },
  owner: { en: "Saved by {who}", ar: "حفظه {who}" },
  sharedBy: { en: "Shared with your seat by {who}",
    ar: "مشارك مع مقعدك من {who}" },
  mine: { en: "Yours", ar: "لك" },
  onlyOwner: { en: "Only the seat that saved a view can share or remove " +
    "it.", ar: "المقعد الذي حفظ العرض وحده يمكنه مشاركته أو إزالته." },
  seatHr: { en: "HR", ar: "الموارد البشرية" },
  seatGm: { en: "General manager", ar: "المدير العام" },
  seatOther: { en: "This seat", ar: "هذا المقعد" },
  // The gate.
  gateTitle: { en: "{title} is not switched on",
    ar: "{title} غير مفعّل" },
  gateLede: { en: "The report builder is off for your company. Nothing " +
    "here has been deleted.", ar: "منشئ التقارير متوقف في شركتك. لم يُحذف " +
    "شيء هنا." },
  gateAsk: { en: "HR or the General manager can switch it on.",
    ar: "يمكن للموارد البشرية أو المدير العام تفعيله." },
  gateSwitch: { en: "Switch on the report builder",
    ar: "تفعيل منشئ التقارير" },
  gateDone: { en: "The report builder is on",
    ar: "منشئ التقارير مفعّل" },
  gateHome: { en: "Go to Home", ar: "الانتقال إلى الرئيسية" },
} as const satisfies Record<string, Words>;

export type WVKey = keyof typeof WV;
type Vars = Readonly<Record<string, string | number>>;

export function sayWV(lang: "en" | "ar", key: WVKey, vars: Vars = {})
  : string {
  return WV[key][lang].replace(/\{(\w+)\}/g, (all, k: string) =>
    vars[k] === undefined ? all : String(vars[k]));
}

export type SayWV = (key: WVKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useWV(): SayWV {
  const { lang } = useLocale();
  return useCallback((key, vars) => sayWV(lang, key, vars), [lang]);
}
