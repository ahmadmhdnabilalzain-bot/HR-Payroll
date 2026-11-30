import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The words the D page template adds to the time, absence, leave
 * advance, documents and PRO screens: state words, empty titles and
 * verbs, in English and Arabic, here and not in the shared catalogue.
 * No amount is written into a word. Decisions are never "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude, not yet
// confirmed by a native speaker.
const W = {
  "st.upToDate": ["Up to date", "محدّث"],
  "st.waiting": ["{n} waiting", "{n} بانتظار القرار"],
  "st.open": ["{n} open", "{n} مفتوحة"],
  "st.none": ["Nothing open", "لا شيء مفتوح"],
  "st.people": ["{n} people", "{n} أشخاص"],
  "st.draft": ["Draft", "مسودة"],
  "st.drafts": ["{n} drafts", "{n} مسودات"],
  "st.noDrafts": ["No drafts", "لا مسودات"],
  "st.requests": ["{n} requests", "{n} طلبات"],
  "st.noRequests": ["No requests", "لا طلبات"],
  "st.present": ["Present", "حاضر"],
  "st.notIn": ["Not clocked in", "لم يسجّل الحضور"],
  "st.in": ["Clocked in", "سجّل الحضور"],
  "st.out": ["Clocked out", "سجّل الانصراف"],
  "st.clear": ["All explained", "كل شيء موضَّح"],
  "st.unexplained": ["{n} unexplained", "{n} غير موضَّحة"],
  "st.saved": ["Saved", "محفوظ"],
  "st.set": ["Set up", "مُعدّ"],
  "st.notSet": ["Not set up", "غير مُعدّ"],
  "st.ready": ["Ready", "جاهز"],
  "st.shifts": ["{n} shifts", "{n} نوبات"],
  "st.noShifts": ["No shifts", "لا نوبات"],
  "st.rows": ["{n} in the list", "{n} في القائمة"],
  "st.none0": ["Empty", "فارغ"],
  "st.link": ["Link needed", "يلزم الرابط"],
  "st.toSign": ["{n} to sign", "{n} للتوقيع"],
  "st.signed": ["All signed", "كلها موقّعة"],
  "st.cases": ["{n} cases", "{n} ملفات"],
  "st.noCases": ["No cases", "لا ملفات"],
  "st.estimate": ["Estimate", "تقدير"],
  "st.live": ["Live", "مباشر"],
  "st.planned": ["Planned", "مخطَّط"],
  "st.leaves": ["{n} on leave", "{n} في إجازة"],
  "pro.save": ["Save PRO", "احفظ جهة العلاقات الحكومية"],
} as const;

export type UiKey = keyof typeof W;
export type Ui = (key: UiKey, vars?: Record<string, string | number>) =>
  string;

/** A word of these screens, in the page's language. */
export function useUi(): Ui {
  const { lang } = useLocale();
  return useCallback((key, vars) => {
    const pair = W[key];
    let out: string = lang === "ar" ? pair[1] : pair[0];
    for (const [k, v] of Object.entries(vars ?? {})) {
      out = out.split(`{${k}}`).join(String(v));
    }
    return out;
  }, [lang]);
}
