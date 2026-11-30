// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The accountant workspace's words, English and Arabic together. A test
 * holds that every key has both, that the placeholders agree and that
 * no English text uses a banned word or makes a claim.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  "title": ["Accountant workspace", "مساحة المحاسب"],
  "lede": ["Share closed periods, journals and reports with an outside " +
    "accountant for a set time. The accountant reads and comments; " +
    "nothing can be changed.",
  "شارك الفترات المقفلة والقيود والتقارير مع محاسب خارجي لمدة محددة. " +
    "يقرأ المحاسب ويعلّق، ولا يمكنه تغيير أي شيء."],
  "ledeRead": ["Only the finance officer, HR and the General manager " +
    "manage this workspace; you can read it here.",
  "يدير هذه المساحة مسؤول المالية والموارد البشرية والمدير العام فقط؛ " +
    "يمكنك قراءتها هنا."],
  "status": ["Status", "الحالة"],
  "st.none": ["Access not given", "الوصول غير ممنوح"],
  "st.upcoming": ["Starts {date}", "تبدأ في {date}"],
  "st.active": ["Active", "فعّالة"],
  "st.ended": ["Ended", "انتهت"],
  "st.revoked": ["Ended by a person", "أنهاها شخص"],
  "ends": ["Window ends", "تنتهي المدة"],
  "notSet": ["Not set", "غير محدد"],
  "sharedCount": ["Shared items", "العناصر المشاركة"],
  "openCount": ["Open comments", "التعليقات المفتوحة"],
  "tab.shared": ["Shared items", "العناصر المشاركة"],
  "tab.time": ["Time box", "المدة"],
  "tab.log": ["View log", "سجل الاطلاع"],
  "give": ["Give access", "منح الوصول"],
  "share": ["Share an item", "مشاركة عنصر"],
  "extend": ["Extend", "تمديد"],
  "revoke": ["Revoke now", "إنهاء الآن"],
  "undoRevoke": ["Undo revoking", "تراجع عن الإنهاء"],
  "openRoom": ["Open the accountant's view", "افتح عرض المحاسب"],
  "fill": ["Fill from letter", "تعبئة من الخطاب"],
  "cancel": ["Cancel", "إلغاء"],
  "save": ["Save", "حفظ"],
  "back": ["Accountant workspace", "مساحة المحاسب"],
  "f.name": ["Accountant's name", "اسم المحاسب"],
  "f.firm": ["Firm", "المكتب"],
  "f.email": ["E-mail", "البريد الإلكتروني"],
  "f.from": ["Access starts", "يبدأ الوصول"],
  "f.to": ["Access ends", "ينتهي الوصول"],
  "f.toNew": ["New end date", "تاريخ الانتهاء الجديد"],
  "f.max": ["Required. At most 180 days from the start.",
    "مطلوب. بحد أقصى 180 يومًا من البداية."],
  "f.role": ["The accountant can read what is shared and comment on it, " +
    "never change.", "يقرأ المحاسب ما تتم مشاركته ويعلّق عليه، ولا " +
    "يغيّر أي شيء."],
  "t.give": ["Give accountant access", "منح المحاسب حق الوصول"],
  "t.extend": ["Extend the time box", "تمديد المدة"],
  "e.name": ["Enter the accountant's name.", "أدخل اسم المحاسب."],
  "e.email": ["Enter the accountant's e-mail, for example " +
    "name@firm.example.", "أدخل بريد المحاسب، مثل name@firm.example."],
  "w.no-start": ["Choose a start date.", "اختر تاريخ البداية."],
  "w.no-end": ["The window must end on a date.",
    "يجب أن تنتهي المدة بتاريخ."],
  "w.backwards": ["The end date is before the start date.",
    "تاريخ الانتهاء قبل تاريخ البداية."],
  "w.in-past": ["The end date has already passed.",
    "تاريخ الانتهاء قد مضى."],
  "w.too-long": ["The window is longer than 180 days.",
    "المدة أطول من 180 يومًا."],
  "w.not-later": ["The new end date must be later than the current one.",
    "يجب أن يكون التاريخ الجديد بعد التاريخ الحالي."],
  "tb.person": ["Person", "الشخص"],
  "tb.window": ["Window", "المدة"],
  "tb.windowText": ["{from} to {to}", "من {from} إلى {to}"],
  "tb.givenBy": ["Given by", "منحها"],
  "tb.changes": ["Changes", "التغييرات"],
  "tb.empty": ["The time box starts when access is given",
    "تبدأ المدة حين يُمنح الوصول"],
  "tb.emptyWhy": ["Access for an outside accountant is always for a " +
    "named person and for a set time, and it ends on its own.",
  "الوصول للمحاسب الخارجي دائمًا لشخص مسمّى ولمدة محددة، وينتهي من " +
    "تلقاء نفسه."],
  "tb.emptyS1": ["Choose Give access above.", "اختر منح الوصول أعلاه."],
  "tb.emptyS2": ["Enter the person's name, firm, email and end date.",
    "أدخل اسم الشخص وشركته وبريده وتاريخ الانتهاء."],
  "tb.emptyS3": ["The window, and every change to it, shows here.",
    "تظهر المدة وكل تغيير عليها هنا."],
  "ch.given": ["Access given", "مُنح الوصول"],
  "ch.extended": ["Extended to {date}", "تم التمديد إلى {date}"],
  "ch.revoked": ["Revoked now", "أُنهي الآن"],
  "ch.line": ["{what}: {by}, {role}, {on}", "{what}: {by}، {role}، {on}"],
  "sh.title": ["Share an item", "مشاركة عنصر"],
  "sh.submit": ["Share", "مشاركة"],
  "sh.kind": ["What to share", "ما الذي تشاركه"],
  "sh.item": ["Item", "العنصر"],
  "sh.note": ["Note for the accountant (optional)",
    "ملاحظة للمحاسب (اختيارية)"],
  "sh.pick": ["Choose an item.", "اختر عنصرًا."],
  "sh.again": ["That item is already shared.", "هذا العنصر مشارك بالفعل."],
  "sh.none": ["Nothing to share here yet.", "لا شيء للمشاركة هنا بعد."],
  "sh.needAccess": ["Give access to an accountant first.",
    "امنح محاسبًا حق الوصول أولًا."],
  "k.period": ["Closed period", "فترة مقفلة"],
  "k.journal": ["Journal", "قيد"],
  "k.report": ["Report", "تقرير"],
  "col.item": ["Item", "العنصر"],
  "col.kind": ["Kind", "النوع"],
  "col.on": ["Shared on", "تاريخ المشاركة"],
  "col.note": ["Note", "الملاحظة"],
  "col.open": ["Open comments", "التعليقات المفتوحة"],
  "col.account": ["Account", "الحساب"],
  "col.debit": ["Debit", "مدين"],
  "col.credit": ["Credit", "دائن"],
  "col.journal": ["Journal", "القيد"],
  "col.source": ["Source", "المصدر"],
  "col.amount": ["Amount", "المبلغ"],
  "col.total": ["Total", "الإجمالي"],
  "sh.empty": ["Shared items appear here once something is shared",
    "تظهر العناصر المشاركة هنا حين تتم مشاركة أول عنصر"],
  "sh.emptyWhy": ["The outside accountant sees only what is shared with " +
    "them: a closed period, a journal or a report.",
  "لا يرى المحاسب الخارجي إلا ما شُورك معه: فترة مقفلة أو قيدًا أو " +
    "تقريرًا."],
  "sh.emptyS1": ["Give access to a named accountant with an end date.",
    "امنح الوصول لمحاسب مسمّى مع تاريخ انتهاء."],
  "sh.emptyS2": ["Choose a closed period, a journal or a report.",
    "اختر فترة مقفلة أو قيدًا أو تقريرًا."],
  "sh.emptyS3": ["Share it, and it is listed here with its comments.",
    "شاركه فيُدرج هنا مع تعليقاته."],
  "sh.withdrawn": ["Taken back", "تم سحبه"],
  "sh.takeBack": ["Take back", "سحب"],
  "sh.by": ["Shared by {name} on {date}", "شاركه {name} في {date}"],
  "sh.done": ["Shared with the accountant.", "تمت المشاركة مع المحاسب."],
  "sh.undone": ["Taken back from the accountant.",
    "تم سحبه من المحاسب."],
  "c.title": ["Comments", "التعليقات"],
  "c.empty": ["No comments yet.", "لا تعليقات بعد."],
  "c.box": ["Your comment", "تعليقك"],
  "c.add": ["Add comment", "إضافة تعليق"],
  "c.reply": ["Reply", "رد"],
  "c.replyBox": ["Your reply", "ردك"],
  "c.empty2": ["Write a comment first.", "اكتب تعليقًا أولًا."],
  "c.long": ["The comment is longer than 600 characters.",
    "التعليق أطول من 600 حرف."],
  "c.accountant": ["Accountant", "المحاسب"],
  "c.finance": ["Finance", "المالية"],
  "c.line": ["{by}, {side}, {on}", "{by}، {side}، {on}"],
  "c.resolved": ["Resolved", "تم الحل"],
  "c.open": ["Open", "مفتوح"],
  "c.resolve": ["Mark resolved", "تعليم كمحلول"],
  "c.reopen": ["Reopen", "إعادة فتح"],
  "c.added": ["Comment added.", "تمت إضافة التعليق."],
  "c.count": ["{n} open", "{n} مفتوح"],
  "c.readOnly": ["Read only. You can comment; nothing here changes.",
    "للقراءة فقط. يمكنك التعليق، ولا يتغير شيء هنا."],
  "r.title": ["Accountant's view", "عرض المحاسب"],
  "r.lede": ["{name}, {firm}. Read only, with comments. Access ends " +
    "{date}. Every item opened is written to the view log.",
  "{name}، {firm}. للقراءة فقط مع إمكانية التعليق. ينتهي الوصول في " +
    "{date}. كل عنصر يُفتح يُسجَّل في سجل الاطلاع."],
  "r.ended": ["This workspace has ended", "انتهت مساحة العمل هذه"],
  "r.sees": ["The accountant sees nothing until access is active.",
    "لا يرى المحاسب شيئًا حتى يصبح الوصول فعّالًا."],
  "r.none": ["No accountant has access.", "لا يملك أي محاسب حق الوصول."],
  "r.upcoming": ["Access has not started yet.", "لم يبدأ الوصول بعد."],
  "r.openSetup": ["Open the workspace", "افتح المساحة"],
  "r.choose": ["Choose an item to open. Each one is logged.",
    "اختر عنصرًا لفتحه. كل عنصر يُسجَّل."],
  "r.nothing": ["Nothing has been shared yet.",
    "لم تتم مشاركة أي شيء بعد."],
  "r.close": ["Back to the list", "العودة إلى القائمة"],
  "lg.empty": ["The view log fills when an item is opened",
    "يمتلئ سجل الاطلاع حين يُفتح أول عنصر"],
  "lg.emptyWhy": ["Each time the accountant opens a shared item, it is " +
    "logged with who opened it and when.",
  "كلما فتح المحاسب عنصرًا مشاركًا سُجِّل مع من فتحه ومتى."],
  "lg.emptyS1": ["Share an item with the accountant.",
    "شارك عنصرًا مع المحاسب."],
  "lg.emptyS2": ["Open the accountant's own view to see what they see.",
    "افتح عرض المحاسب لترى ما يراه."],
  "lg.emptyS3": ["Each item opened is logged here.",
    "يُسجَّل هنا كل عنصر يُفتح."],
  "lg.line": ["View {n}, {on}", "الاطلاع {n}، {on}"],
  "lg.by": ["Opened by {by}", "فتحه {by}"],
  "i.gone": ["This item can no longer be found.",
    "لم يعد العثور على هذا العنصر ممكنًا."],
  "i.status": ["Status", "الحالة"],
  "i.posted": ["Posted", "مرحَّل"],
  "i.period": ["Period", "الفترة"],
  "i.source": ["Source", "المصدر"],
  "i.entry": ["Posting date", "تاريخ الترحيل"],
  "i.periodState": ["Period status", "حالة الفترة"],
  "i.open": ["Open", "مفتوحة"],
  "i.soft-closed": ["Soft closed", "إقفال مبدئي"],
  "i.closed": ["Closed", "مقفلة"],
  "i.journals": ["Journals in this period", "قيود هذه الفترة"],
  "i.reportNote": ["Shared as a reference. The figures stay in the " +
    "company's own reports.",
  "تُشارَك كمرجع. تبقى الأرقام في تقارير الشركة نفسها."],
  "i.noJournals": ["No payroll journals are posted in this period.",
    "لا توجد قيود رواتب مرحَّلة في هذه الفترة."],
  "x.journal": ["Journal {n}", "القيد {n}"],
  "x.journalSum": ["The total is the sum of the debit lines of the " +
    "posted journal.", "الإجمالي هو مجموع بنود المدين في القيد المرحَّل."],
  "x.periodSum": ["The total is the sum of the payroll journals posted " +
    "in the month.", "الإجمالي هو مجموع قيود الرواتب المرحَّلة في الشهر."],
  "x.line": ["Posted journal line", "بند في قيد مرحَّل"],
  "x.from": ["Posted journal", "قيد مرحَّل"],
  "x.scope": ["Posted payroll journals", "قيود الرواتب المرحَّلة"],
  "x.subject": ["Whole company", "الشركة كلها"],
  "loading": ["Loading the workspace", "جارٍ تحميل المساحة"],
  "g.done": ["Access given to {name} until {date}.",
    "تم منح {name} الوصول حتى {date}."],
  "g.extended": ["The window now ends {date}.",
    "تنتهي المدة الآن في {date}."],
  "g.revoked": ["Access ended.", "انتهى الوصول."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

/** One word in one language. */
export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type Say = (key: WordKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}
