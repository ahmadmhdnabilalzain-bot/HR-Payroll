import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the workflow builder, in English and Arabic, here and
 * not in the shared catalogue (the module owns its text). Decisions
 * are "sign off" and "decline", never "approved". The rules are plain
 * rules, shown in full; nothing here is worked out by guesswork.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "page.title": "Workflow builder",
  "page.lede": "Build the sign-off route of a request type: who signs " +
    "off, in which order, when a step applies, when it escalates and " +
    "who is told. A type keeps its fixed chain until you switch its " +
    "custom route on.",
  "list.type": "Request type", "list.state": "Route", "list.steps": "Steps",
  "list.open": "Open the route for {type}",
  "state.on": "Custom route on",
  "state.off": "Fixed chain (custom route off)",
  "state.none": "Fixed chain (no route built)",
  "list.wired": "Types that can follow a custom route today: {list}. " +
    "Every other type follows its fixed chain.",
  "type.label": "Request type",
  "steps.title": "Steps, in order",
  "steps.none": "No steps yet. Add the first step.",
  "step.head": "Step {n}",
  "step.kind": "Signs as", "kind.role": "A role",
  "kind.person": "A named person", "step.who": "Who signs off",
  "step.cond": "Applies when", "cond.always": "Always",
  "cond.ge": "The amount is at least", "cond.lt": "The amount is below",
  "cond.dept": "The request comes from a department",
  "cond.amount": "Amount (AED)", "cond.deptPick": "Department",
  "step.together": "Runs alongside the step above (both must sign off)",
  "step.escDays": "Escalate after (days)",
  "step.escHelp": "Leave empty for no escalation.",
  "step.escTo": "Escalates to",
  "step.notify": "Told when this step is signed off",
  "notify.add": "Add to the list", "notify.pick": "Someone to tell",
  "notify.remove": "Take {name} off the list", "notify.none": "Nobody",
  "btn.add": "Add a step", "btn.up": "Move step {n} up",
  "btn.down": "Move step {n} down", "btn.remove": "Remove step {n}",
  "btn.save": "Save the route", "btn.discard": "Discard changes",
  "saved": "Saved as version {v}.", "discarded": "Changes discarded.",
  "sw.title": "Custom route",
  "sw.on": "On: new requests of this type follow the route below.",
  "sw.off": "Off: new requests of this type follow the fixed chain.",
  "sw.turnOn": "Switch the custom route on",
  "sw.turnOff": "Switch back to the fixed chain",
  "sw.needSave": "Save the route before switching it on.",
  "sw.dirty": "Unsaved changes. The switch uses the saved version.",
  "sw.doneOn": "Custom route on.", "sw.doneOff": "Fixed chain back on.",
  "sw.frozen": "A request already sent keeps the route it was sent " +
    "under.",
  "prev.title": "Preview: who signs off, in which order",
  "prev.who": "Sample requester", "prev.amount": "Sample amount (AED)",
  "prev.dept": "Sample department",
  "prev.deptNote": "The department comes from the requester's record.",
  "prev.group": "Stage {n}: {names}", "prev.and": " and ",
  "prev.together": "(together: each must sign off)",
  "prev.skipped": "Skipped, step {n} ({who}): {reason}",
  "prev.empty": "Nobody would sign off. Add a step or change the " +
    "conditions.",
  "prev.esc": "Escalates to {name} after {days} days",
  "prev.notify": "Told when signed off: {names}",
  "explain.open": "How this route is worked out",
  "explain.title": "How the route is worked out",
  "explain.lede": "The rule in plain words, step by step.",
  "explain.how": "Steps run in the order shown. A step that runs " +
    "alongside the step above joins its group: the next group starts " +
    "only when every step of the group has signed off. A step whose " +
    "condition does not hold is skipped, and the reason is recorded on " +
    "the request. A step waiting longer than its escalation days may " +
    "also be signed off by the person it escalates to. Anyone who " +
    "declines closes the request.",
  "explain.rule": "The rule",
  "rule.first": "{who} signs off first",
  "rule.then": "then {who} signs off",
  "rule.with": "{who} signs off at the same time as the step above",
  "rule.if": "only when {cond}",
  "rule.esc": "after {days} days waiting it goes to {who}",
  "rule.notify": "{names} told when signed off",
  "c.ge": "the amount is at least {amount}",
  "c.lt": "the amount is below {amount}",
  "c.dept": "the request comes from {dept}",
  "skip.amount-below": "the amount {amount} is below {limit}",
  "skip.amount-not-below": "the amount {amount} is not below {limit}",
  "skip.no-amount": "the request has no amount",
  "skip.department": "the request comes from {have}, the step is for " +
    "{want}",
  "skip.self": "this person sent the request and cannot sign it",
  "skip.nobody": "nobody holds this role for this person",
  "rt.title": "Custom route, version {v}",
  "rt.signed": "Signed off, {date}", "rt.now": "Waiting now",
  "rt.next": "Next", "rt.returned": "Returned, {date}",
  "rt.declined": "Declined, {date}",
  "rt.skipped": "Skipped: {reason}",
  "rt.together": "Together with the step above",
  "rt.escNow": "Escalated to {name}: may sign off for this step",
  "log.title": "Changes to this route",
  "log.build": "{name} built the route (version {v}), {date}.",
  "log.edit": "{name} edited the route (version {v}), {date}.",
  "log.switch-on": "{name} switched the custom route on, {date}.",
  "log.switch-off": "{name} switched back to the fixed chain, {date}.",
  "err.none": "Add at least one step.",
  "err.many": "Eight steps at most.",
  "err.who": "Step {n}: choose who signs off.",
  "err.amount": "Step {n}: enter an amount above zero.",
  "err.dept": "Step {n}: choose a department.",
  "err.days": "Step {n}: escalation is 1 to 60 days.",
  "err.escTo": "Step {n}: choose who it escalates to.",
  "note.signed": "{name} signed off step {n}: {req}",
  "note.signedBody": "You are on this route's list of people told.",
  "note.esc": "Escalated to you: {req}",
  "note.escBody": "Waiting {days} days at step {n}. You may sign it off.",
  "role.line-manager": "Line manager", "role.hr": "HR manager",
  "role.hr-officer": "HR officer", "role.gm": "General manager",
  "role.deputy": "Deputy", "role.it": "IT manager",
  "role.it-officer": "Systems engineer",
  "who.choose": "Choose…",
};

export const AR: Record<keyof typeof EN, string> = {
  "page.title": "منشئ مسارات التوقيع",
  "page.lede": "ابنِ مسار التوقيع لنوع من الطلبات: من يوقّع، وبأي " +
    "ترتيب، ومتى تنطبق الخطوة، ومتى تُصعَّد، ومن يُبلَّغ. يبقى للنوع " +
    "تسلسله الثابت حتى تشغّل مساره المخصص.",
  "list.type": "نوع الطلب", "list.state": "المسار", "list.steps": "الخطوات",
  "list.open": "افتح مسار {type}",
  "state.on": "المسار المخصص مفعّل",
  "state.off": "التسلسل الثابت (المسار المخصص متوقف)",
  "state.none": "التسلسل الثابت (لم يُبنَ مسار)",
  "list.wired": "الأنواع التي يمكن أن تتبع مساراً مخصصاً اليوم: {list}. " +
    "وكل نوع آخر يتبع تسلسله الثابت.",
  "type.label": "نوع الطلب",
  "steps.title": "الخطوات بالترتيب",
  "steps.none": "لا خطوات بعد. أضف الخطوة الأولى.",
  "step.head": "الخطوة {n}",
  "step.kind": "يوقّع بصفته", "kind.role": "دور",
  "kind.person": "شخص بالاسم", "step.who": "من يوقّع",
  "step.cond": "تنطبق عندما", "cond.always": "دائماً",
  "cond.ge": "المبلغ لا يقل عن", "cond.lt": "المبلغ أقل من",
  "cond.dept": "الطلب من قسم معيّن",
  "cond.amount": "المبلغ (درهم)", "cond.deptPick": "القسم",
  "step.together": "تجري مع الخطوة السابقة (يجب أن يوقّع كلاهما)",
  "step.escDays": "التصعيد بعد (أيام)",
  "step.escHelp": "اتركه فارغاً لعدم التصعيد.",
  "step.escTo": "يُصعَّد إلى",
  "step.notify": "يُبلَّغ عند توقيع هذه الخطوة",
  "notify.add": "أضف إلى القائمة", "notify.pick": "شخص يُبلَّغ",
  "notify.remove": "أزل {name} من القائمة", "notify.none": "لا أحد",
  "btn.add": "أضف خطوة", "btn.up": "انقل الخطوة {n} إلى أعلى",
  "btn.down": "انقل الخطوة {n} إلى أسفل", "btn.remove": "احذف الخطوة {n}",
  "btn.save": "احفظ المسار", "btn.discard": "تجاهل التغييرات",
  "saved": "حُفظ بالإصدار {v}.", "discarded": "تم تجاهل التغييرات.",
  "sw.title": "المسار المخصص",
  "sw.on": "مفعّل: الطلبات الجديدة من هذا النوع تتبع المسار أدناه.",
  "sw.off": "متوقف: الطلبات الجديدة من هذا النوع تتبع التسلسل الثابت.",
  "sw.turnOn": "شغّل المسار المخصص",
  "sw.turnOff": "عُد إلى التسلسل الثابت",
  "sw.needSave": "احفظ المسار قبل تشغيله.",
  "sw.dirty": "تغييرات غير محفوظة. يستخدم التشغيل الإصدار المحفوظ.",
  "sw.doneOn": "المسار المخصص مفعّل.", "sw.doneOff": "عاد التسلسل الثابت.",
  "sw.frozen": "الطلب المرسل يحتفظ بالمسار الذي أُرسل به.",
  "prev.title": "معاينة: من يوقّع، وبأي ترتيب",
  "prev.who": "مقدّم طلب للتجربة", "prev.amount": "مبلغ للتجربة (درهم)",
  "prev.dept": "قسم للتجربة",
  "prev.deptNote": "يؤخذ القسم من سجل مقدّم الطلب.",
  "prev.group": "المرحلة {n}: {names}", "prev.and": " و",
  "prev.together": "(معاً: يجب أن يوقّع كل منهم)",
  "prev.skipped": "تُخطّيت الخطوة {n} ({who}): {reason}",
  "prev.empty": "لن يوقّع أحد. أضف خطوة أو غيّر الشروط.",
  "prev.esc": "يُصعَّد إلى {name} بعد {days} أيام",
  "prev.notify": "يُبلَّغ عند التوقيع: {names}",
  "explain.open": "كيف يُحسب هذا المسار",
  "explain.title": "كيف يُحسب المسار",
  "explain.lede": "القاعدة بكلمات واضحة، خطوة بخطوة.",
  "explain.how": "تجري الخطوات بالترتيب المعروض. الخطوة التي تجري مع " +
    "السابقة تنضم إلى مجموعتها: لا تبدأ المجموعة التالية حتى يوقّع كل " +
    "من في المجموعة. الخطوة التي لا ينطبق شرطها تُتخطّى ويُسجَّل السبب " +
    "في الطلب. والخطوة التي تنتظر أكثر من أيام تصعيدها يجوز أن يوقّعها " +
    "من صُعِّدت إليه أيضاً. ومن يرفض يُغلق الطلب.",
  "explain.rule": "القاعدة",
  "rule.first": "يوقّع {who} أولاً",
  "rule.then": "ثم يوقّع {who}",
  "rule.with": "يوقّع {who} في الوقت نفسه مع الخطوة السابقة",
  "rule.if": "فقط عندما {cond}",
  "rule.esc": "بعد {days} أيام من الانتظار تذهب إلى {who}",
  "rule.notify": "يُبلَّغ {names} عند التوقيع",
  "c.ge": "لا يقل المبلغ عن {amount}",
  "c.lt": "يكون المبلغ أقل من {amount}",
  "c.dept": "يكون الطلب من {dept}",
  "skip.amount-below": "المبلغ {amount} أقل من {limit}",
  "skip.amount-not-below": "المبلغ {amount} ليس أقل من {limit}",
  "skip.no-amount": "الطلب بلا مبلغ",
  "skip.department": "الطلب من {have}، والخطوة لقسم {want}",
  "skip.self": "هذا الشخص قدّم الطلب ولا يوقّعه بنفسه",
  "skip.nobody": "لا أحد يشغل هذا الدور لهذا الشخص",
  "rt.title": "مسار مخصص، الإصدار {v}",
  "rt.signed": "وُقّع في {date}", "rt.now": "بانتظار التوقيع الآن",
  "rt.next": "التالي", "rt.returned": "أُعيد في {date}",
  "rt.declined": "رُفض في {date}",
  "rt.skipped": "تُخطّيت: {reason}",
  "rt.together": "مع الخطوة السابقة",
  "rt.escNow": "صُعِّد إلى {name}: يجوز له توقيع هذه الخطوة",
  "log.title": "تغييرات هذا المسار",
  "log.build": "بنى {name} المسار (الإصدار {v})، {date}.",
  "log.edit": "عدّل {name} المسار (الإصدار {v})، {date}.",
  "log.switch-on": "شغّل {name} المسار المخصص، {date}.",
  "log.switch-off": "أعاد {name} التسلسل الثابت، {date}.",
  "err.none": "أضف خطوة واحدة على الأقل.",
  "err.many": "ثماني خطوات على الأكثر.",
  "err.who": "الخطوة {n}: اختر من يوقّع.",
  "err.amount": "الخطوة {n}: أدخل مبلغاً أكبر من صفر.",
  "err.dept": "الخطوة {n}: اختر قسماً.",
  "err.days": "الخطوة {n}: التصعيد من يوم إلى 60 يوماً.",
  "err.escTo": "الخطوة {n}: اختر من يُصعَّد إليه.",
  "note.signed": "وقّع {name} الخطوة {n}: {req}",
  "note.signedBody": "أنت في قائمة من يُبلَّغون في هذا المسار.",
  "note.esc": "صُعِّد إليك: {req}",
  "note.escBody": "ينتظر {days} أيام عند الخطوة {n}. يجوز لك توقيعه.",
  "role.line-manager": "المدير المباشر", "role.hr": "مدير الموارد البشرية",
  "role.hr-officer": "موظف الموارد البشرية", "role.gm": "المدير العام",
  "role.deputy": "النائب", "role.it": "مدير تقنية المعلومات",
  "role.it-officer": "مهندس الأنظمة",
  "who.choose": "اختر…",
};

type Vars = Record<string, string | number>;
export type WfKey = keyof typeof EN;
export type Say = (key: WfKey, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}

/** The roles a step may name, in the order the picker shows them. */
export const ROLE_IDS = ["line-manager", "hr", "hr-officer", "gm",
  "deputy", "it", "it-officer"] as const;
