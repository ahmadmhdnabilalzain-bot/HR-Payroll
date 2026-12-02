// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";
import type { FinFeature } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** The three features, in the order the page lists them. */
export const FEATURE: Record<FinFeature, { title: Pair; what: Pair }> = {
  connectors: {
    title: { en: "Accounting connectors",
      ar: "موصّلات المحاسبة" },
    what: { en: "Demo connectors that write journal files in one generic " +
      "layout for eight demo accounting packages and ERP systems, and " +
      "check supplier and customer files. No live system is called.",
    ar: "موصّلات تجريبية تكتب ملفات القيود بتخطيط عام واحد " +
      "لثماني حزم " +
      "محاسبة وأنظمة تخطيط تجريبية، وتتحقق من ملفات " +
      "الموردين والعملاء. " +
      "لا يُستدعى أي نظام حيّ." },
  },
  filedrop: {
    title: { en: "Reports by SFTP", ar: "التقارير عبر SFTP" },
    what: { en: "A demo drop folder that sends report files to a demo SFTP " +
      "server on a schedule. Nothing leaves the demo.",
    ar: "مجلد إرسال تجريبي يرسل ملفات التقارير إلى خادم " +
      "SFTP تجريبي وفق " +
      "جدول. لا شيء يغادر العرض التجريبي." },
  },
  einvx: {
    title: { en: "E-invoicing exchange",
      ar: "تبادل الفواتير الإلكترونية" },
    what: { en: "A demo exchange that packs invoices for the demo network " +
      "and tracks each one's status. No live network is called.",
    ar: "تبادل تجريبي يجهّز الفواتير للشبكة التجريبية " +
      "ويتابع حالة كل فاتورة. " +
      "لا تُستدعى أي شبكة حيّة." },
  },
};

export const W = {
  title: { en: "Finance features", ar: "ميزات المالية" },
  lede: { en: "Three optional finance features. Each is off until HR or " +
    "the General manager switches it on. Switching one off hides its " +
    "pages and keeps everything entered.",
  ar: "ثلاث ميزات مالية اختيارية. كل ميزة متوقفة " +
    "حتى تشغّلها الموارد " +
    "البشرية أو المدير العام. إيقافها يخفي صفحاتها " +
    "ويُبقي ما أُدخل." },
  on: { en: "On", ar: "مفعّلة" },
  off: { en: "Off", ar: "متوقفة" },
  turnOn: { en: "Switch on", ar: "تشغيل" },
  turnOff: { en: "Switch off", ar: "إيقاف" },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "الموارد البشرية والمدير العام " +
      "فقط يمكنهم التغيير." },
  log: { en: "Changes", ar: "التغييرات" },
  none: { en: "No changes yet.", ar: "لا توجد تغييرات بعد." },
  undo: { en: "Undo", ar: "تراجع" },
  undone: { en: "undone", ar: "تم التراجع" },
  switchedOn: { en: "switched on", ar: "تم تشغيلها" },
  switchedOff: { en: "switched off", ar: "تم إيقافها" },
} as const satisfies Record<string, Pair>;
