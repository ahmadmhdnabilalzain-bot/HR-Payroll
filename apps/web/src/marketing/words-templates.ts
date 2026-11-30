// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/**
 * Marketing words for the templates screens (keys start "tpl."). Same
 * keys and {placeholders} in both languages.
 */
export const EN_TPL = {
  "tpl.intro": "Templates are starting texts for campaigns. Pick one " +
    "when you write a campaign and the subject and text are filled in.",
  "tpl.new": "New template",
  "tpl.back": "Back to templates",
  "tpl.missing": "This template does not exist.",
  "tpl.use": "Use this template",
  "tpl.useFor": "Use this template: {name}",
  "tpl.edit": "Open and edit",
  "tpl.view": "Open",
  "tpl.empty": "No template for this channel yet.",
  "tpl.noSubject": "No subject",
  "tpl.readOnly": "This seat reads templates but cannot change them.",
  "tpl.form.new": "New template",
  "tpl.form.edit": "Template: {name}",
  "tpl.l.channel": "Channel",
  "tpl.l.name": "Name (English)",
  "tpl.l.nameAr": "Name (Arabic)",
  "tpl.l.subject": "Subject",
  "tpl.l.body": "Text (English)",
  "tpl.l.bodyAr": "Text (Arabic)",
  "tpl.help": "Write {first_name} for the person's first name and " +
    "{company} for their company. They are filled in for each person " +
    "when a campaign is run.",
  "tpl.keep": "Saving a template that came with the demo keeps your " +
    "changed copy. Campaigns already written are not changed.",
  "tpl.err.name": "Give the template a name.",
  "tpl.err.body": "Write the text.",
  "tpl.err.title": "Fix these before saving:",
  "tpl.save": "Save template",
  "tpl.saved": "Saved.",
  "tpl.preview": "Preview",
  "tpl.count": "{n} templates",
} as const;

export const AR_TPL: Record<keyof typeof EN_TPL, string> = {
  "tpl.intro": "القوالب نصوص بداية للحملات. اختاروا واحداً عند كتابة " +
    "حملة فيُملأ العنوان والنص.",
  "tpl.new": "قالب جديد",
  "tpl.back": "العودة إلى القوالب",
  "tpl.missing": "هذا القالب غير موجود.",
  "tpl.use": "استخدام هذا القالب",
  "tpl.useFor": "استخدام هذا القالب: {name}",
  "tpl.edit": "فتح وتعديل",
  "tpl.view": "فتح",
  "tpl.empty": "لا يوجد قالب لهذه القناة بعد.",
  "tpl.noSubject": "بلا عنوان",
  "tpl.readOnly": "يقرأ هذا المقعد القوالب لكنه لا يستطيع تغييرها.",
  "tpl.form.new": "قالب جديد",
  "tpl.form.edit": "القالب: {name}",
  "tpl.l.channel": "القناة",
  "tpl.l.name": "الاسم (بالإنجليزية)",
  "tpl.l.nameAr": "الاسم (بالعربية)",
  "tpl.l.subject": "العنوان",
  "tpl.l.body": "النص (بالإنجليزية)",
  "tpl.l.bodyAr": "النص (بالعربية)",
  "tpl.help": "اكتبوا {first_name} للاسم الأول للشخص و{company} لشركته. " +
    "يُملآن لكل شخص عند تشغيل الحملة.",
  "tpl.keep": "حفظ قالب جاء مع العرض التجريبي يُبقي نسختكم المعدّلة. " +
    "الحملات المكتوبة سابقاً لا تتغير.",
  "tpl.err.name": "أعطوا القالب اسماً.",
  "tpl.err.body": "اكتبوا النص.",
  "tpl.err.title": "صحّحوا هذا قبل الحفظ:",
  "tpl.save": "حفظ القالب",
  "tpl.saved": "تم الحفظ.",
  "tpl.preview": "معاينة",
  "tpl.count": "{n} قالباً",
};
