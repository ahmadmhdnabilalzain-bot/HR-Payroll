import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the Data residency page, in English and Arabic, here
 * and not in the shared catalogue. The page records what the company
 * says; it moves no data and says nothing about any provider. Decisions
 * are "book" and "decline", never "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "title": "Data residency",
  "lede": "This records where the company says its data is kept. It " +
    "does not move data and it is not a statement about any provider.",
  "does.title": "What this setting does and does not do",
  "does.yes": "It keeps the company's own statement of where its data " +
    "is kept, who recorded it and when, with every change.",
  "does.no": "It does not move data, check a place, or say anything " +
    "about a hosting provider or a law.",
  "now.title": "Current setting",
  "now.value": "Setting",
  "now.note": "Where it runs",
  "now.none": "Nothing written.",
  "now.by": "Recorded by",
  "now.unset": "Not recorded yet.",
  "v.not-stated": "Not stated",
  "v.uae-hosting": "Hosted in the UAE by the company's chosen provider",
  "v.client-server": "On the company's own server",
  "form.title": "Record the setting",
  "form.value": "Where the company says its data is kept",
  "form.note": "Where it runs (your own words)",
  "form.noteHelp": "Free text, up to 300 characters. It is kept as " +
    "typed and is not checked as a place.",
  "form.first": "Record the setting",
  "form.propose": "Propose the change",
  "form.book": "Record the change",
  "form.same": "Choose a different setting or note first.",
  "form.hrNote": "After the first time, HR proposes a change and the " +
    "General Manager books it.",
  "form.itRead": "You can read this setting. HR and the General " +
    "Manager change it.",
  "form.blocked": "A proposal is waiting. Settle it first.",
  "p.title": "Proposed change",
  "p.text": "{name} proposed: {value}, on {date}.",
  "p.book": "Book the change",
  "p.decline": "Decline",
  "p.declineTitle": "Decline the proposed change",
  "p.withdraw": "Withdraw the proposal",
  "p.wait": "Waiting for the General Manager.",
  "t.set": "Setting recorded.", "t.proposed": "Change proposed.",
  "t.booked": "Change booked.", "t.declined": "Change declined.",
  "t.withdrawn": "Proposal withdrawn.",
  "host.title": "Hosting notes",
  "host.demo": "The demonstration host is not for client data. Do not " +
    "enter real company or staff records into it.",
  "host.shapes": "A client runs the product in one of two ways: hosted " +
    "in the UAE by the provider the client chooses, or on the client's " +
    "own server.",
  "host.needs": "Either way the product needs Postgres 16, its database " +
    "roles, a list of outbound hosts, and a place for backups. The " +
    "ops notes list them.",
  "host.none": "This page claims no provider's location or " +
    "certification.",
  "h.title": "History",
  "h.none": "No changes yet.",
  "h.set": "{name} recorded: {value}.",
  "h.proposed": "{name} proposed: {value}.",
  "h.booked": "{name} booked: {value}.",
  "h.declined": "{name} declined: {value}.",
  "h.withdrawn": "{name} withdrew: {value}.",
  "h.when": "{date}",
};

export const AR: Record<keyof typeof EN, string> = {
  "title": "موقع البيانات",
  "lede": "يسجّل هذا ما تذكره الشركة عن مكان حفظ بياناتها. لا ينقل " +
    "بيانات، وليس إفادة عن أي مزوّد.",
  "does.title": "ما يفعله هذا الإعداد وما لا يفعله",
  "does.yes": "يحفظ إفادة الشركة عن مكان حفظ بياناتها، ومن سجّلها " +
    "ومتى، مع كل تغيير.",
  "does.no": "لا ينقل بيانات، ولا يتحقق من مكان، ولا يقول شيئاً عن " +
    "مزوّد استضافة أو عن نظام قانوني.",
  "now.title": "الإعداد الحالي",
  "now.value": "الإعداد",
  "now.note": "أين يعمل",
  "now.none": "لا شيء مكتوب.",
  "now.by": "سجّله",
  "now.unset": "لم يُسجَّل بعد.",
  "v.not-stated": "غير مذكور",
  "v.uae-hosting": "مستضاف في الإمارات لدى المزوّد الذي اختارته الشركة",
  "v.client-server": "على خادم الشركة نفسها",
  "form.title": "سجّل الإعداد",
  "form.value": "المكان الذي تذكر الشركة أن بياناتها محفوظة فيه",
  "form.note": "أين يعمل (بكلماتك)",
  "form.noteHelp": "نص حر حتى 300 حرف. يُحفظ كما كُتب ولا يُتحقق منه " +
    "كمكان.",
  "form.first": "سجّل الإعداد",
  "form.propose": "اقترح التغيير",
  "form.book": "سجّل التغيير",
  "form.same": "اختر إعداداً أو ملاحظة مختلفة أولاً.",
  "form.hrNote": "بعد المرة الأولى تقترح الموارد البشرية التغيير " +
    "ويسجّله المدير العام.",
  "form.itRead": "يمكنك قراءة هذا الإعداد. تغيّره الموارد البشرية " +
    "والمدير العام.",
  "form.blocked": "هناك اقتراح ينتظر. اتخذ قراراً فيه أولاً.",
  "p.title": "تغيير مقترح",
  "p.text": "اقترح {name}: {value}، في {date}.",
  "p.book": "سجّل التغيير",
  "p.decline": "ارفض",
  "p.declineTitle": "ارفض التغيير المقترح",
  "p.withdraw": "اسحب الاقتراح",
  "p.wait": "بانتظار المدير العام.",
  "t.set": "سُجّل الإعداد.", "t.proposed": "اقتُرح التغيير.",
  "t.booked": "سُجّل التغيير.", "t.declined": "رُفض التغيير.",
  "t.withdrawn": "سُحب الاقتراح.",
  "host.title": "ملاحظات الاستضافة",
  "host.demo": "خادم العرض التجريبي ليس لبيانات العملاء. لا تُدخل فيه " +
    "سجلات حقيقية للشركة أو للموظفين.",
  "host.shapes": "تشغّل الشركة المنتج بإحدى طريقتين: استضافة في " +
    "الإمارات لدى المزوّد الذي تختاره، أو على خادمها الخاص.",
  "host.needs": "وفي الحالتين يحتاج المنتج إلى Postgres 16 وأدوار " +
    "قاعدة بياناته وقائمة بالمضيفين الخارجيين ومكاناً للنسخ " +
    "الاحتياطية. تسردها ملاحظات التشغيل.",
  "host.none": "هذه الصفحة لا تدّعي موقع أي مزوّد أو شهادته.",
  "h.title": "السجل",
  "h.none": "لا تغييرات بعد.",
  "h.set": "سجّل {name}: {value}.",
  "h.proposed": "اقترح {name}: {value}.",
  "h.booked": "سجّل {name}: {value}.",
  "h.declined": "رفض {name}: {value}.",
  "h.withdrawn": "سحب {name}: {value}.",
  "h.when": "{date}",
};

type Vars = Record<string, string | number>;
export type Say = (key: keyof typeof EN, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
