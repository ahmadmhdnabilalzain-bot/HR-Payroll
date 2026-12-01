// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { runkey as en } from "../en/runkey";
import type { ArOf } from "../types";

export const runkey: ArOf<typeof en> = {
  title: "بدء مسيّر رواتب",
  lede: "مسيّر واحد لكل شهر. اطلبه مرتين أو اضغط مرتين، وسيبقى " +
    "مسيّر واحد.",
  outside: "بدء مسيّر الرواتب للموارد البشرية والمدير العام.",
  readOnly: "هذا المقعد للاطلاع فقط ولا يبدأ مسيّراً.",
  month: "شهر الرواتب",
  start: "ابدأ مسيّر {month}",
  starting: "جارٍ بدء المسيّر",
  keyLabel: "مفتاح الطلب",
  keyHelp: "يُرسل المفتاح نفسه مع كل إعادة محاولة، فلا تُنتج إعادة " +
    "المحاولة مسيّراً ثانياً.",
  created: "بدأ مسيّر {month}. رقمه {id}.",
  repeat: "هذا المسيّر موجود بالفعل. فتحناه لك.",
  exists: "يوجد مسيّر لشهر {month} بالفعل. فتحناه لك.",
  conflict: "استُخدم هذا المفتاح من قبل لطلب مختلف، فلم يُنشأ شيء. " +
    "ابدأ المسيّر من جديد من هذه الصفحة.",
  open: "افتح المسيّر",
  absorbed: "التكرارات التي تم استيعابها حتى الآن: {n}",
  void: "إلغاء هذه المسودة",
  voided: "تم الإلغاء. شهر {month} متاح لمسيّر جديد.",
  none: "تُدرج هنا المسيّرات التي بدأت من هذه الصفحة.",
  listHead: "المسيّرات التي بدأت هنا",
  monthsHead: "أشهر الرواتب",
  monthFree: "{month}: لم يبدأ أي مسيّر بعد",
  monthHas: "{month}: بدأ مسيّر بالفعل",
};

declare module "../types" {
  interface ArCatalogParts { runkey: typeof runkey }
}
