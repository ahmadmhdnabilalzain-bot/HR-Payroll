import { useLocale } from "../../i18n/LocaleProvider";

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
/** The words of the bonus pool drafts. An Arabic key exists for every
 * English one, with the same {placeholders}. Nothing here says
 * "approved": a pool is signed off, declined, or waiting. */
export const EN: Record<string, string> = {
  "p.head": "Pool drafts by period",
  "p.lede": "Split one pool over departments or grades, then adjust " +
    "inside each envelope. The total of an envelope never changes. A " +
    "draft pays nothing; a signed-off pool goes to the bonus run as " +
    "inputs.",
  "p.untitled": "Pool draft",
  "p.name": "Name",
  "p.period": "Period",
  "p.by": "Split by",
  "p.byDept": "Department",
  "p.byGrade": "Grade",
  "p.rule": "Rule",
  "p.ruleEqual": "The same for everyone",
  "p.ruleRating": "In proportion to mid-year rating",
  "p.ruleSalary": "In proportion to basic pay",
  "p.pool": "Pool",
  "p.save": "Save pool draft",
  "p.errName": "Give the draft a name.",
  "p.errPool": "The pool must be more than zero.",
  "p.toastSaved": "Pool draft saved.",
  "p.toastSent": "Pool draft sent for sign-off.",
  "p.toastSign": "Pool draft signed off.",
  "p.toastDecline": "Pool draft declined.",
  "p.toastDiscard": "Pool draft discarded.",
  "p.toastAdjust": "Envelope adjusted.",
  "p.send": "Send for sign-off",
  "p.discard": "Discard",
  "p.sign": "Sign off",
  "p.decline": "Decline",
  "p.waiting": "Waiting for {name} to sign off",
  "p.handed": "Signed off. It is ready for the bonus run as inputs; " +
    "nothing is paid from this screen.",
  "p.empty": "No pool drafts yet",
  "p.emptyWhy": "Save a draft to split the pool by department or grade.",
  "p.meta": "{period}. {rule}, split by {by}. Saved {day} by {name}.",
  "p.metaDecided": "{state} on {day} by {name}.",
  "p.envelopes": "Envelopes",
  "p.colEnvelope": "Envelope",
  "p.colPeople": "People",
  "p.colAmount": "Envelope amount",
  "p.colPerson": "Person",
  "p.colMeasure": "Weight",
  "p.colShare": "Share",
  "p.adjust": "Adjust this envelope",
  "p.adjustSave": "Save the adjustment",
  "p.adjustCancel": "Cancel",
  "p.adjustHint": "The amounts must add up to the envelope exactly.",
  "p.adjustedBy": "Adjusted by hand",
  "p.errTotal": "The amounts do not add up to the envelope yet. Nothing " +
    "is saved until they do.",
  "p.errNegative": "No amount can be below zero.",
  "p.errOutside": "Only people in this envelope can be changed.",
  "p.noRating": "No mid-year rating",
  "p.measureRating": "Rating {n}",
  "p.measureBasic": "Basic pay {n}",
  "p.measureEqual": "One share",
  "p.stDraft": "A draft",
  "p.stSent": "Waiting for sign-off",
  "p.stSigned": "Signed off",
  "p.stDeclined": "Declined",
  "p.group.grade": "Grade {n}",
  "period.pool-2026": "Annual bonus pool 2026",
  "period.pool-mid-2026": "Mid-year pool 2026",
  "task.title": "Sign off the bonus pool: {name}",
  "task.note": "{name} saved a bonus pool draft: {rule}, split by {by}. " +
    "Open the pool to compare the envelopes, then sign it off or decline it.",
  "w.btn": "Why this figure",
  "w.btnFor": "Why this figure: {fig}",
  "w.title": "Why this figure: {fig}",
  "w.lede": "The inputs, the rule and the arithmetic, line by line.",
  "x.pool": "The pool is {pool}, as the draft was saved.",
  "x.ruleEqual": "Rule: the same for everyone, so each person weighs one.",
  "x.ruleRating": "Rule: in proportion to mid-year rating, so each person " +
    "weighs their rating from 1 to 5. No rating means no weight.",
  "x.ruleSalary": "Rule: in proportion to basic pay, so each person weighs " +
    "their monthly basic.",
  "x.env": "{group} weighs {w} of the {total} in all, so it gets {amount}.",
  "x.person": "{name} weighs {w} of the {total} in {group}, so {amount}.",
  "x.odd": "Odd fils go to the largest weight, so the parts add up exactly.",
  "x.sum": "Every envelope together is the pool exactly.",
  "x.none": "No weight, so nothing.",
  "x.adjusted": "This envelope was adjusted by hand. Its total still " +
    "equals the envelope.",
  "x.envNow": "The envelope is {amount}, set when the draft was saved.",
};

export const AR: Record<string, string> = {
  "p.head": "مسودات مجمع المكافآت حسب الفترة",
  "p.lede": "وزّع مجمعاً واحداً على الإدارات أو الدرجات، ثم عدّل داخل كل " +
    "مظروف. لا يتغير إجمالي المظروف أبداً. المسودة لا تدفع شيئاً؛ والمجمع " +
    "المعتمد بالتوقيع ينتقل إلى تشغيل المكافآت مدخلات.",
  "p.untitled": "مسودة مجمع",
  "p.name": "الاسم",
  "p.period": "الفترة",
  "p.by": "التوزيع حسب",
  "p.byDept": "الإدارة",
  "p.byGrade": "الدرجة",
  "p.rule": "القاعدة",
  "p.ruleEqual": "المبلغ نفسه للجميع",
  "p.ruleRating": "بنسبة التقييم في منتصف العام",
  "p.ruleSalary": "بنسبة الراتب الأساسي",
  "p.pool": "المجمع",
  "p.save": "حفظ مسودة المجمع",
  "p.errName": "أعطِ المسودة اسماً.",
  "p.errPool": "يجب أن يكون المجمع أكبر من صفر.",
  "p.toastSaved": "تم حفظ مسودة المجمع.",
  "p.toastSent": "أُرسلت مسودة المجمع للتوقيع.",
  "p.toastSign": "تم توقيع مسودة المجمع.",
  "p.toastDecline": "تم رفض مسودة المجمع.",
  "p.toastDiscard": "تم حذف مسودة المجمع.",
  "p.toastAdjust": "تم تعديل المظروف.",
  "p.send": "إرسال للتوقيع",
  "p.discard": "حذف",
  "p.sign": "توقيع",
  "p.decline": "رفض",
  "p.waiting": "في انتظار توقيع {name}",
  "p.handed": "موقّع. هو جاهز لتشغيل المكافآت مدخلاً؛ ولا يُدفع شيء من " +
    "هذه الشاشة.",
  "p.empty": "لا توجد مسودات مجمع بعد",
  "p.emptyWhy": "احفظ مسودة لتوزيع المجمع على الإدارات أو الدرجات.",
  "p.meta": "{period}. {rule}، موزّع حسب {by}. حُفظ {day} بواسطة {name}.",
  "p.metaDecided": "{state} في {day} بواسطة {name}.",
  "p.envelopes": "المظاريف",
  "p.colEnvelope": "المظروف",
  "p.colPeople": "الأشخاص",
  "p.colAmount": "مبلغ المظروف",
  "p.colPerson": "الشخص",
  "p.colMeasure": "الوزن",
  "p.colShare": "الحصة",
  "p.adjust": "تعديل هذا المظروف",
  "p.adjustSave": "حفظ التعديل",
  "p.adjustCancel": "إلغاء",
  "p.adjustHint": "يجب أن تجمع المبالغ إلى المظروف تماماً.",
  "p.adjustedBy": "معدّل يدوياً",
  "p.errTotal": "المبالغ لا تجمع إلى المظروف بعد. لا يُحفظ شيء حتى تجمع.",
  "p.errNegative": "لا يمكن أن يكون أي مبلغ أقل من صفر.",
  "p.errOutside": "يمكن تغيير الأشخاص الموجودين في هذا المظروف فقط.",
  "p.noRating": "لا يوجد تقييم في منتصف العام",
  "p.measureRating": "التقييم {n}",
  "p.measureBasic": "الراتب الأساسي {n}",
  "p.measureEqual": "حصة واحدة",
  "p.stDraft": "مسودة",
  "p.stSent": "في انتظار التوقيع",
  "p.stSigned": "موقّع",
  "p.stDeclined": "مرفوض",
  "p.group.grade": "الدرجة {n}",
  "period.pool-2026": "مجمع المكافآت السنوي 2026",
  "period.pool-mid-2026": "مجمع منتصف 2026",
  "task.title": "توقيع مجمع المكافآت: {name}",
  "task.note": "حفظ {name} مسودة مجمع مكافآت: {rule}، موزّع حسب {by}. " +
    "افتح المجمع لمقارنة المظاريف، ثم وقّعه أو ارفضه.",
  "w.btn": "لماذا هذا الرقم",
  "w.btnFor": "لماذا هذا الرقم: {fig}",
  "w.title": "لماذا هذا الرقم: {fig}",
  "w.lede": "المدخلات والقاعدة والحساب، سطراً سطراً.",
  "x.pool": "المجمع {pool}، كما حُفظت المسودة.",
  "x.ruleEqual": "القاعدة: المبلغ نفسه للجميع، فوزن كل شخص واحد.",
  "x.ruleRating": "القاعدة: بنسبة التقييم في منتصف العام، فوزن كل شخص " +
    "تقييمه من 1 إلى 5. لا تقييم يعني لا وزن.",
  "x.ruleSalary": "القاعدة: بنسبة الراتب الأساسي، فوزن كل شخص راتبه " +
    "الأساسي الشهري.",
  "x.env": "{group} وزنه {w} من {total} في المجموع، فيأخذ {amount}.",
  "x.person": "{name} وزنه {w} من {total} في {group}، فيأخذ {amount}.",
  "x.odd": "تذهب الفلوس الزائدة إلى أكبر وزن، فتجمع الأجزاء تماماً.",
  "x.sum": "كل المظاريف معاً تساوي المجمع تماماً.",
  "x.none": "لا وزن، فلا شيء.",
  "x.adjusted": "عُدّل هذا المظروف يدوياً. وإجماليه ما زال يساوي المظروف.",
  "x.envNow": "المظروف {amount}، كما حُدد عند حفظ المسودة.",
};

/** The page's words in the page's language. */
export function useWords(): Say {
  const { lang } = useLocale();
  const dict = lang === "ar" ? AR : EN;
  return (k, v = {}) => (dict[k] ?? k).replace(/\{(\w+)\}/g, (all, n: string)
    => v[n] === undefined ? all : String(v[n]));
}
