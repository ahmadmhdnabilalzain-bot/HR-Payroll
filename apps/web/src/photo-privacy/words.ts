// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude.
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

type Pair = readonly [en: string, ar: string];

/** The Photo privacy words, English and Arabic together. */
export const WORDS = {
  "title": ["Photo privacy", "خصوصية الصور"],
  "lede": ["A picture from a phone can carry the place it was taken, " +
    "the camera and the time. Before a picture is stored here, those " +
    "details are removed on your own device. Try it below: nothing " +
    "is stored or sent.",
  "قد تحمل الصورة من الهاتف مكان التقاطها والكاميرا والوقت. قبل حفظ " +
    "أي صورة هنا تُزال هذه التفاصيل على جهازك. جرّب أدناه: لا شيء " +
    "يُحفظ أو يُرسل."],
  "alwaysOn": ["This protection is always on. It is not a setting.",
    "هذه الحماية مفعّلة دائمًا. وليست إعدادًا."],
  "pick": ["Choose a picture", "اختر صورة"],
  "pickHelp": ["JPEG or PNG, from your own device.",
    "JPEG أو PNG من جهازك."],
  "readOnly": ["You can read this page. HR, the General manager and " +
    "employees can try a picture.",
  "يمكنك قراءة هذه الصفحة. الموارد البشرية والمدير العام والموظفون " +
    "يمكنهم تجربة صورة."],
  "notPicture": ["That file is not a JPEG or PNG, so it is left as it " +
    "is.", "هذا الملف ليس JPEG أو PNG، لذلك يُترك كما هو."],
  "none": ["The result shows here once a picture is tried",
    "تظهر النتيجة هنا عند تجربة صورة"],
  "noneWhy": ["Pick a picture on your own device and what it held is " +
    "listed, with a note that it is gone.",
    "اختر صورة من جهازك فيُعرض ما كانت تحمله مع ملاحظة بأنه أُزيل."],
  "noneS1": ["Pick a JPEG or PNG on your own device.",
    "اختر صورة JPEG أو PNG من جهازك."],
  "noneS2": ["Its place, camera and time are removed there.",
    "يُزال منها المكان والكاميرا والوقت هناك."],
  "noneS3": ["Only a count is logged: no name, no picture.",
    "يُسجَّل العدد فقط: لا اسم ولا صورة."],
  "result": ["What was found", "ما وُجد"],
  "camera": ["Camera details found", "بيانات الكاميرا"],
  "time": ["Time taken found", "وقت الالتقاط"],
  "other": ["Notes and other tags found", "ملاحظات ووسوم أخرى"],
  "yes": ["yes", "نعم"],
  "no": ["no", "لا"],
  "gpsGone": ["Location found: yes, removed.",
    "الموقع: نعم، أُزيل."],
  "gpsNone": ["Location found: no.", "الموقع: لا."],
  "before": ["Before", "قبل"],
  "after": ["After", "بعد"],
  "sizes": ["Size before {before} bytes, after {after} bytes.",
    "الحجم قبل {before} بايت، وبعد {after} بايت."],
  "pixels": ["The picture itself is not touched.",
    "الصورة نفسها لا تُمس."],
  "explain": ["How is this worked out?", "كيف حُسب هذا؟"],
  "why": ["Why these sizes", "لماذا هذه الأحجام"],
  "whyText": ["The size before is the file you chose. The size after " +
    "is the same file with its metadata blocks left out; the picture " +
    "data is copied unchanged. The difference is what was removed.",
  "الحجم قبل هو الملف الذي اخترته. والحجم بعد هو الملف نفسه بدون كتل " +
    "البيانات الوصفية؛ وتُنسخ بيانات الصورة دون تغيير. الفرق هو ما أُزيل."],
  "removedBytes": ["Removed: {n} bytes.", "المُزال: {n} بايت."],
  "log": ["Pictures tried", "الصور المجرَّبة"],
  "logTable": ["Table of pictures tried", "جدول الصور المجرَّبة"],
  "logLede": ["A count only: no file name and no picture is kept.",
    "عدّ فقط: لا يُحفظ اسم ملف ولا صورة."],
  "logTotal": ["{n} tried, {gps} with a location removed",
    "{n} مجرَّبة، منها {gps} أُزيل موقعها"],
  "colNo": ["No.", "الرقم"],
  "colDay": ["Day", "اليوم"],
  "colRole": ["Role", "الدور"],
  "colLoc": ["Location", "الموقع"],
  "colBefore": ["Before", "قبل"],
  "colAfter": ["After", "بعد"],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;
export type Say = (key: WordKey, vars?: Vars) => string;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}
