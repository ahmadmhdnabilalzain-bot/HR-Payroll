import type { Lang } from "../i18n/types";

/** Words of the Configuration versions pages: English and Arabic side
 * by side, same placeholders. NEEDS NATIVE REVIEW (Arabic by Claude). */
export interface Pair { en: string; ar: string }

export const C = {
  title: { en: "Configuration versions",
    ar: "إصدارات الإعدادات" },
  lede: { en: "Each change made on the Setup rule pages (leave, working " +
    "hours, pay and holiday pay) is kept as a numbered version. Nothing " +
    "is overwritten or deleted. Other Setup changes are in the audit " +
    "trail only. This page is read only.",
  ar: "كل تغيير يُجرى في صفحات قواعد الإعداد (الإجازات وساعات العمل " +
    "والرواتب وأجر العطلات) محفوظ كإصدار مرقّم. لا يُستبدل شيء ولا يُحذف. " +
    "التغييرات الأخرى في الإعداد مسجّلة في سجل المراجعة فقط. هذه الصفحة " +
    "للقراءة فقط." },
  chainNote: { en: "Each version is linked to the one before by a " +
    "hash, so a changed or missing version is found. The versions are " +
    "not signed.", ar: "كل إصدار مرتبط بالذي قبله برمز تجزئة، فيُكتشف " +
    "أي إصدار تغيّر أو فُقد. الإصدارات غير موقّعة." },
  version: { en: "Version", ar: "الإصدار" },
  when: { en: "When", ar: "التاريخ" },
  who: { en: "Who", ar: "من" },
  reason: { en: "Reason", ar: "السبب" },
  hash: { en: "Hash", ar: "رمز التجزئة" },
  current: { en: "Current", ar: "الحالي" },
  restores: { en: "Restores version {n}", ar: "يعيد الإصدار {n}" },
  chainOk: { en: "The chain of {n} versions is sound.",
    ar: "سلسلة الإصدارات ({n}) سليمة." },
  chainBad: { en: "The chain is broken: {why}",
    ar: "السلسلة مكسورة: {why}" },
  changes: { en: "What changed from version {a} to version {b}",
    ar: "ما تغيّر من الإصدار {a} إلى الإصدار {b}" },
  none: { en: "Nothing differs.", ar: "لا فرق بينهما." },
  first: { en: "This is the first version.",
    ar: "هذا هو الإصدار الأول." },
  compare: { en: "Compare with the current version",
    ar: "قارن مع الإصدار الحالي" },
  back: { en: "All versions", ar: "كل الإصدارات" },
  rollback: { en: "Going back to this version",
    ar: "العودة إلى هذا الإصدار" },
  rbNow: { en: "This is the current version.",
    ar: "هذا هو الإصدار الحالي." },
  rbOk: { en: "Going back would add a new version equal to version " +
    "{n}. Nothing is deleted. The General manager proposes it and HR " +
    "signs it off; that step is not built in this demo.",
  ar: "العودة تضيف إصدارًا جديدًا مطابقًا للإصدار {n}. لا يُحذف " +
    "شيء. يقترحها المدير العام ويعتمدها الموارد البشرية بالتوقيع؛ " +
    "هذه الخطوة غير مبنية في هذا العرض." },
  rbNo: { en: "Going back is not allowed: {why}",
    ar: "العودة غير مسموحة: {why}" },
  outside: { en: "This page is for HR, the General manager and the IT " +
    "manager.", ar: "هذه الصفحة للموارد البشرية والمدير العام ومدير " +
    "تقنية المعلومات." },
  explain: { en: "How to read this", ar: "كيف تقرأ هذه الصفحة" },
  explainBody: { en: "The hash is a short fingerprint of the settings " +
    "at that version: if one setting changes, the fingerprint changes. " +
    "Locked and legal settings are never rolled back across; they are " +
    "changed forward with their own sign-off.",
  ar: "رمز التجزئة بصمة قصيرة للإعدادات في ذلك الإصدار: إذا تغيّر " +
    "إعداد واحد تتغيّر البصمة. لا تُعاد الإعدادات المقفلة أو " +
    "القانونية إلى الوراء؛ تُغيَّر إلى الأمام بتوقيعها الخاص." },
  on: { en: "on", ar: "مفعّل" },
  off: { en: "off", ar: "معطّل" },
  modOn: { en: "Module {m} switched on.", ar: "تم تفعيل الوحدة {m}." },
  modOff: { en: "Module {m} switched off.",
    ar: "تم تعطيل الوحدة {m}." },
  word: { en: "Word {k}: \"{a}\" to \"{b}\".",
    ar: "الكلمة {k}: «{a}» إلى «{b}»." },
  setting: { en: "Setting {k}: {a} to {b}.",
    ar: "الإعداد {k}: {a} إلى {b}." },
  added: { en: "Setting {k} added: {b}.", ar: "أُضيف الإعداد {k}: {b}." },
  removed: { en: "Setting {k} removed (it was {a}).",
    ar: "أُزيل الإعداد {k} (كان {a})." },
} satisfies Record<string, Pair>;

export function say(p: Pair, lang: Lang,
  v: Record<string, string | number> = {}): string {
  return p[lang].replace(/\{(\w+)\}/g, (all, k: string) =>
    v[k] === undefined ? all : String(v[k]));
}
