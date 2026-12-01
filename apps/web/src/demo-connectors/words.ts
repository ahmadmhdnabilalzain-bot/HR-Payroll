// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The Demo connectors' words, English and Arabic together. The two
 * labels are fixed. Nothing here names a vendor or says one certified
 * or endorses a connector. A test holds both languages and the same
 * placeholders.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  // Fixed labels.
  "label.sales": ["Sales system (Demo connector)",
    "نظام المبيعات (موصّل تجريبي)"],
  "label.tracker": ["Issue tracker (Demo connector)",
    "متتبّع المشكلات (موصّل تجريبي)"],
  "tag": ["Demo connector", "موصّل تجريبي"],
  // The list.
  "l.title": ["Demo connectors", "الموصّلات التجريبية"],
  "l.lede": ["Two connectors on one interface. Each makes its own " +
    "fictional records, brings them in, and keeps a log of every run.",
  "موصّلان على واجهة واحدة. يُنشئ كل منهما سجلات خيالية خاصة به، " +
    "ويُدخلها، ويحتفظ بسجل لكل تشغيل."],
  "l.notice": ["Demo connector: the records are made up inside this app. " +
    "Nothing is sent to any system and nothing is fetched from one.",
  "موصّل تجريبي: السجلات مُختلقة داخل هذا التطبيق. لا يُرسل شيء إلى أي " +
    "نظام ولا يُجلب شيء من أي نظام."],
  "l.col.name": ["Connector", "الموصّل"],
  "l.col.target": ["Feeds", "يغذّي"],
  "l.col.status": ["Last run", "آخر تشغيل"],
  "l.col.when": ["Run on", "تاريخ التشغيل"],
  "l.target.pipe": ["Opportunities in the CRM", "الفرص في إدارة العملاء"],
  "l.target.tasks": ["Tasks linked to projects",
    "مهام مرتبطة بالمشاريع"],
  "l.st.never": ["Not run yet", "لم يُشغَّل بعد"],
  "l.st.ok": ["Ran with no problems", "اكتمل بلا مشكلات"],
  "l.st.problems": ["Ran with {n} problem rows",
    "اكتمل مع {n} من الصفوف ذات المشكلات"],
  "l.when.none": ["No run", "لا تشغيل"],
  "l.open": ["Open {name}", "افتح {name}"],
  "l.unknown": ["There is no connector with that name.",
    "لا يوجد موصّل بهذا الاسم."],
  "l.outside": ["You cannot open this page.",
    "لا يمكنك فتح هذه الصفحة."],
  // One connector.
  "c.back": ["All Demo connectors", "كل الموصّلات التجريبية"],
  "c.lede.pipe": ["Brings fictional opportunities into the CRM. An " +
    "external id maps to one opportunity, so a second run updates or " +
    "skips and never duplicates.",
  "يُدخل فرصًا خيالية إلى إدارة العملاء. كل معرّف خارجي يقابل فرصة " +
    "واحدة، فالتشغيل الثاني يحدّث أو يتخطى ولا يكرّر."],
  "c.lede.tasks": ["Links fictional issues to project tasks and keeps " +
    "the status in step both ways: done on one side is done on the " +
    "other at the next run.",
  "يربط مشكلات خيالية بمهام المشاريع ويُبقي الحالة متزامنة في الاتجاهين: " +
    "ما أُنجز في جهة يُنجز في الأخرى عند التشغيل التالي."],
  "c.mapLink": ["Field mapping", "ربط الحقول"],
  "c.runsLink": ["Run log", "سجل التشغيل"],
  "c.run": ["Run now", "شغّل الآن"],
  "c.runTitle": ["Run this connector", "شغّل هذا الموصّل"],
  "c.runLede": ["The run makes the batch for today's date in the demo, " +
    "works out what to create, update or skip, applies it and logs it.",
  "ينشئ التشغيل دفعة بتاريخ اليوم في العرض التجريبي، ويحدّد ما يُنشأ " +
    "أو يُحدَّث أو يُتخطى، ثم يطبّقه ويسجّله."],
  "c.readOnly": ["Your seat can read this page but not run it.",
    "يمكن لمقعدك قراءة هذه الصفحة دون تشغيلها."],
  "c.done": ["Run logged: {created} created, {updated} updated, " +
    "{skipped} skipped, {failed} failed.",
  "سُجّل التشغيل: {created} أُنشئ، {updated} حُدّث، {skipped} تُخطّي، " +
    "{failed} فشل."],
  "c.lastTitle": ["Last run", "آخر تشغيل"],
  "c.lastNone": ["This connector has not been run yet.",
    "لم يُشغَّل هذا الموصّل بعد."],
  "c.lastOn": ["Run on {date} by {name}.",
    "شُغّل في {date} بواسطة {name}."],
  "c.nextTitle": ["What the next run would do", "ما سيفعله التشغيل التالي"],
  "c.nextLede": ["Worked out now, from the batch of today's date. " +
    "Nothing changes until you run.",
  "يُحسب الآن من دفعة تاريخ اليوم. لا يتغير شيء حتى تُشغّل."],
  "t.created": ["Created", "أُنشئ"],
  "t.updated": ["Updated", "حُدّث"],
  "t.skipped": ["Skipped", "تُخطّي"],
  "t.failed": ["Failed", "فشل"],
  "t.rows": ["{n} rows", "{n} صفًا"],
  "c.keptTitle.pipe": ["Opportunities brought in", "الفرص المُدخلة"],
  "c.keptTitle.tasks": ["Issues linked to tasks", "مشكلات مرتبطة بمهام"],
  "c.keptNone": ["Nothing is linked yet. Run the connector.",
    "لا شيء مرتبط بعد. شغّل الموصّل."],
  "c.keptOpen.pipe": ["Open opportunity {ref}", "افتح الفرصة {ref}"],
  "c.keptOpen.tasks": ["Open task {ref}", "افتح المهمة {ref}"],
  "c.keptTotal": ["Value of the opportunities brought in",
    "قيمة الفرص المُدخلة"],
  "c.stage": ["Stage: {stage}", "المرحلة: {stage}"],
  "c.taskDone": ["Task done", "المهمة منجزة"],
  "c.taskOpen": ["Task open", "المهمة مفتوحة"],
  "c.issueIs": ["Issue {status}", "المشكلة {status}"],
  "s.open": ["open", "مفتوحة"],
  "s.in-progress": ["in progress", "قيد التنفيذ"],
  "s.done": ["done", "منجزة"],
  "s.unknown": ["not shown", "غير معروضة"],
  // Mapping.
  "m.title": ["Field mapping", "ربط الحقول"],
  "m.lede": ["Read only in this demo. You can switch a row off, and " +
    "every change is audited. A row that is off is not copied.",
  "للقراءة فقط في هذا العرض. يمكنك إيقاف صف، وكل تغيير يُدقَّق. الصف " +
    "الموقوف لا يُنسخ."],
  "m.from": ["External field", "الحقل الخارجي"],
  "m.to": ["Our field", "حقلنا"],
  "m.state": ["Row", "الصف"],
  "m.on": ["On", "يعمل"],
  "m.off": ["Off", "موقوف"],
  "m.switch": ["{from} to {to}: {state}", "{from} إلى {to}: {state}"],
  "m.offNote": ["A row that is off is left alone: a new record takes a " +
    "plain default for it and an existing record keeps what it has.",
  "الصف الموقوف يُترك: السجل الجديد يأخذ قيمة افتراضية بسيطة والسجل " +
    "القائم يحتفظ بما لديه."],
  "m.readOnly": ["Your seat can read the mapping but not change it.",
    "يمكن لمقعدك قراءة الربط دون تغييره."],
  "f.sales.name.from": ["Deal name", "اسم الصفقة"],
  "f.sales.name.to": ["Opportunity name", "اسم الفرصة"],
  "f.sales.value.from": ["Deal value", "قيمة الصفقة"],
  "f.sales.value.to": ["Opportunity value", "قيمة الفرصة"],
  "f.sales.stage.from": ["Deal stage", "مرحلة الصفقة"],
  "f.sales.stage.to": ["Pipeline stage", "مرحلة المسار"],
  "f.sales.closeBy.from": ["Expected close", "الإغلاق المتوقع"],
  "f.sales.closeBy.to": ["Close by", "الإغلاق بحلول"],
  "f.sales.owner.from": ["Sales owner", "مسؤول المبيعات"],
  "f.sales.owner.to": ["Owner", "المالك"],
  "f.tracker.title.from": ["Issue title", "عنوان المشكلة"],
  "f.tracker.title.to": ["Task title", "عنوان المهمة"],
  "f.tracker.status.from": ["Issue status", "حالة المشكلة"],
  "f.tracker.status.to": ["Task done", "المهمة منجزة"],
  "f.tracker.project.from": ["Project", "المشروع"],
  "f.tracker.project.to": ["Linked project", "المشروع المرتبط"],
  "f.tracker.assignee.from": ["Assignee", "المكلَّف"],
  "f.tracker.assignee.to": ["Task assignee", "المكلَّف بالمهمة"],
  "f.tracker.due.from": ["Due date", "تاريخ الاستحقاق"],
  "f.tracker.due.to": ["Task due date", "تاريخ استحقاق المهمة"],
  // Run log.
  "r.title": ["Run log", "سجل التشغيل"],
  "r.lede": ["Every run, newest first. The log is only ever added to: " +
    "nothing in it can be changed or removed.",
  "كل تشغيل، الأحدث أولًا. يُضاف إلى السجل فقط: لا يمكن تغيير أي شيء " +
    "فيه أو حذفه."],
  "r.none": ["No run yet.", "لا تشغيل بعد."],
  "r.row": ["Run {n} on {date} by {name}",
    "التشغيل {n} في {date} بواسطة {name}"],
  "r.counts": ["{created} created, {updated} updated, {skipped} " +
    "skipped, {failed} failed",
  "{created} أُنشئ، {updated} حُدّث، {skipped} تُخطّي، {failed} فشل"],
  "r.problems": ["Problems", "المشكلات"],
  "r.noProblems": ["No problems.", "لا مشكلات."],
  "r.problem": ["Row {ext}: {text}", "الصف {ext}: {text}"],
  "r.open": ["Open {name}", "افتح {name}"],
  // Problems.
  "p.id-missing": ["The row has no external id.",
    "الصف بلا معرّف خارجي."],
  "p.duplicate": ["The same external id came twice in the batch.",
    "جاء المعرّف الخارجي نفسه مرتين في الدفعة."],
  "p.name-missing": ["The deal has no name.", "الصفقة بلا اسم."],
  "p.value-bad": ["The deal value is not a whole number of fils.",
    "قيمة الصفقة ليست عددًا صحيحًا من الفلس."],
  "p.date-bad": ["The date is not a real day.", "التاريخ ليس يومًا فعليًا."],
  "p.stage-unknown": ["The stage is not in the CRM template.",
    "المرحلة غير موجودة في قالب إدارة العملاء."],
  "p.owner-unknown": ["The owner is not a known person.",
    "المالك ليس شخصًا معروفًا."],
  "p.title-missing": ["The issue has no title.", "المشكلة بلا عنوان."],
  "p.status-unknown": ["The issue status is not one we know.",
    "حالة المشكلة غير معروفة لدينا."],
  "p.project-missing": ["The issue names no project.",
    "المشكلة لا تحدد مشروعًا."],
  "p.gone": ["The linked record is no longer there.",
    "السجل المرتبط لم يعد موجودًا."],
  // NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
  "p.pipeline-unavailable": ["The sales pipeline is not available.",
    "خط المبيعات غير متاح."],
  "p.refused": ["The target refused the change.", "رفضت الجهة الهدف التغيير."],
  "p.stage-refused": ["The record was made but its stage rules refused " +
    "the move, so it stayed at the first stage.",
  "أُنشئ السجل لكن قواعد المرحلة رفضت النقل، فبقي في المرحلة الأولى."],
  // Why this figure.
  "x.link": ["Why this figure", "لماذا هذا الرقم"],
  "x.title": ["Why this figure: {what}", "لماذا هذا الرقم: {what}"],
  "x.subject": ["Connector: {name}", "الموصّل: {name}"],
  "x.sum": ["Every row of the batch ends in one of four places: created, " +
    "updated, skipped or failed. The four add up to the rows fetched.",
  "كل صف في الدفعة ينتهي في واحد من أربعة: أُنشئ أو حُدّث أو تُخطّي " +
    "أو فشل. ومجموعها يساوي الصفوف المجلوبة."],
  "x.rows": ["Rows fetched", "الصفوف المجلوبة"],
  "x.from.batch": ["The batch of the run", "دفعة التشغيل"],
  "x.from.plan": ["The plan of the run", "خطة التشغيل"],
  "x.rule": ["A row whose external id is already linked is updated or " +
    "skipped; a new one is created; one that cannot be taken is listed " +
    "as a problem.",
  "الصف الذي معرّفه الخارجي مرتبط من قبل يُحدَّث أو يُتخطى؛ والجديد " +
    "يُنشأ؛ وما لا يمكن أخذه يُدرج كمشكلة."],
  "x.rulePlace": ["This connector's own rule", "قاعدة هذا الموصّل"],
  "x.notComputed": ["Nothing here is sent to any system.",
    "لا يُرسل أي شيء هنا إلى أي نظام."],
  "x.scope": ["Demo connector: fictional data", "موصّل تجريبي: بيانات خيالية"],
  "x.valueSummary": ["The current value of every opportunity this " +
    "connector brought in, added up from the CRM.",
  "القيمة الحالية لكل فرصة أدخلها هذا الموصّل، مجموعة من إدارة العملاء."],
  "x.valueInputs": ["Opportunities brought in", "الفرص المُدخلة"],
  "x.from.pipe": ["The CRM", "إدارة العملاء"],
  "x.valueRule": ["The value is the one the CRM holds now, in whole fils.",
    "القيمة هي ما تحتفظ به إدارة العملاء الآن، بالفلس كاملًا."],
  "x.valueTotal": ["Total value", "القيمة الإجمالية"],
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
