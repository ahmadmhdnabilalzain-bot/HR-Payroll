// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";
import type { XtraId } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** The two extras, in the order the Setup page lists them. */
export const XTRA_TITLE: Record<XtraId, Pair> = {
  polls: { en: "Polls", ar: "الاستطلاعات" },
  points: { en: "Recognition points and rewards",
    ar: "نقاط التقدير والمكافآت" },
};

export const XTRA_WHAT: Record<XtraId, Pair> = {
  polls: { en: "A one-question poll to a group you choose, single or " +
    "several choices, anonymous if you want, with results hidden until " +
    "enough people have voted.",
  ar: "استطلاع من سؤال واحد لمجموعة تختارها، باختيار واحد أو أكثر، " +
    "ومجهول إن أردت، مع إخفاء النتائج حتى يصوّت عدد كافٍ." },
  points: { en: "Public thanks between colleagues with a monthly " +
    "allowance of points to give, a small rewards catalogue that HR " +
    "keeps, and HR sign-off for every redemption. Points are not money.",
  ar: "شكر علني بين الزملاء مع رصيد شهري من النقاط للعطاء، وكتالوج " +
    "مكافآت صغير تديره الموارد البشرية، وموافقة الموارد البشرية على كل " +
    "استبدال. النقاط ليست مالًا." },
};

export const XTRA_W = {
  title: { en: "Engagement extras", ar: "إضافات المشاركة" },
  lede: { en: "Two optional features. Both are off until HR or the " +
    "General manager switches them on. Switching one off hides its pages.",
  ar: "ميزتان اختياريتان. الميزتان مغلقتان حتى تفعّلهما الموارد البشرية أو " +
    "المدير العام. إيقاف إحداهما يخفي صفحاتها." },
  on: { en: "On", ar: "مفعّل" },
  off: { en: "Off", ar: "متوقف" },
  turnOn: { en: "Switch on", ar: "تفعيل" },
  turnOff: { en: "Switch off", ar: "إيقاف" },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "الموارد البشرية والمدير العام فقط يغيّران هذه الإعدادات." },
  log: { en: "Changes", ar: "التغييرات" },
  noLog: { en: "No changes yet.", ar: "لا تغييرات بعد." },
  undo: { en: "Take back", ar: "تراجع" },
  undone: { en: "Taken back", ar: "تم التراجع" },
};
