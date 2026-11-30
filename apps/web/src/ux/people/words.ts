import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the people ideas, in English and Arabic, here and not
 * in the shared catalogue. Neutral wording only: nothing claims care,
 * law or an authority's acceptance. Decisions are "sign off", "book" and
 * "decline", never "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "del.title": "Delegate within who signs",
  "del.lede": "Drop a person on a step of the signing chain to let them " +
    "stand in for it. Only the stand-in the signing table names for " +
    "that step can be chosen; anything else is refused with a reason.",
  "del.how": "Keyboard: press Enter on a person to pick them, then " +
    "press Enter on a step. Or use Delegate to on any step.",
  "del.people": "People",
  "del.peopleHelp": "Pick a person, then a step",
  "del.pick": "Pick {name}",
  "del.picked": "{name} is picked. Choose a step and press Enter.",
  "del.cancel": "Cancel",
  "del.step": "Step {n}: {role}",
  "del.signs": "Signs now: {name}",
  "del.table": "The table names {name} as the stand-in.",
  "del.tableNone": "The table names no one as the stand-in.",
  "del.dropHere": "Delegate {name} to this step",
  "del.menu": "Delegate to",
  "del.menuChoose": "Choose a person",
  "del.menuGo": "Delegate",
  "del.by": "Delegated to {name} by {by} on {date}.",
  "del.take": "Take back",
  "del.none": "No delegation yet.",
  "del.done": "{name} now stands in for the {role} step of {title}. " +
    "Before: {was}.",
  "del.undone": "Delegation taken back.",
  "del.refused": "Not delegated: {why}",
  "del.noRights": "Only HR and the General Manager can delegate a step.",
  "del.explain": "Rules used",
  "live.drag": "Dragging {name}. Release on a step to delegate.",
  "live.over": "Over step {role}.",
  "live.cancel": "Delegation cancelled.",
  "why.not-in-chain": "that role does not sign this request.",
  "why.is-maker": "nobody signs a request they asked for.",
  "why.already-holder": "they already sign this step.",
  "why.wrong-authority": "the table names {standIn} ({holder}) as the " +
    "stand-in for {role}, so only that person can be chosen.",
  "why.role-elsewhere": "{standIn} already signs another step of this " +
    "request, so using them would merge two required levels.",
  "why.away": "they are on leave today.",
  "why.gone": "they have left the company.",
  "why.no-stand-in": "the table names no one who can stand in for {role}.",
  "x.title": "Who may stand in for a step",
  "x.subject": "{title}: {role}",
  "x.summary": "A step can only be handed to the stand-in the signing " +
    "table names for its role. This shows how that was checked.",
  "x.result": "Allowed stand-in",
  "x.role": "Role on the step", "x.table": "Signing table",
  "x.holder": "Person holding the stand-in seat",
  "x.rule1": "A step goes to the stand-in the signing table names for " +
    "that role.",
  "x.rule2": "Never the person who asked for the request.",
  "x.rule3": "Never a role that already signs another step of the same " +
    "request.",
  "x.rule4": "Never someone on leave or gone.",
  "x.status": "Company policy",
  "x.cite": "The company's signing table (Setup, who signs what)",
  "x.step1": "Find the stand-in role for {role}: {standIn}.",
  "x.step2": "Find who holds that seat today.",
  "x.scope": "Applies to the sample queue and the company's own table. " +
    "It does not move a live sign-off.",
  "on.title": "At a glance",
  "on.f.role": "Role and manager",
  "on.f.today": "Today",
  "on.f.leave": "Next leave",
  "on.f.requests": "Open requests",
  "on.f.contact": "Contact",
  "on.roleLine": "{role}. Reports to {manager}.",
  "on.noManager": "{role}.",
  "on.atWork": "At work",
  "on.onLeave": "On leave",
  "on.leftOn": "Left the company on {date}",
  "on.noLeave": "None booked",
  "on.leave": "{type}, {from} to {to}",
  "on.noReq": "None open",
  "on.reqN": "{n} open",
  "on.layers": "More about {name}",
  "on.more": "More",
  "on.pay": "Pay and contract",
  "on.history": "History",
  "on.close": "Close",
  "on.m.dept": "Department", "on.m.branch": "Branch",
  "on.m.number": "Staff number", "on.m.joined": "Joined",
  "on.m.grade": "Grade", "on.m.status": "Status",
  "on.p.net": "Net pay, {month}", "on.p.leave": "Annual leave left",
  "on.p.days": "{n} days", "on.p.contract": "Contract",
  "on.p.noPay": "No pay slip yet",
  "on.p.permanent": "Employed since {date}",
  "on.h.joined": "Joined the company",
  "on.h.slip": "Pay slip for {month}",
  "on.h.none": "Nothing recorded yet.",
  "c.title": "People care",
  "c.lede": "When a person has a recorded personal event, birthday, " +
    "anniversary, welcome and thanks messages about them stay hidden " +
    "for a while. The wording stays neutral. Nothing about the event is " +
    "shown to anyone.",
  "c.crumb": "People",
  "c.setting": "Hold back celebrations after a recorded event",
  "c.settingHelp": "This is a company setting. It is on unless you " +
    "turn it off.",
  "c.on": "On", "c.off": "Off",
  "c.turn.on": "Turn on", "c.turn.off": "Turn off",
  "c.toast.on": "Empathetic mode is on.",
  "c.toast.off": "Empathetic mode is off.",
  "c.record": "Record an event",
  "c.recordHelp": "Pick the person and the kind. The kind sets how " +
    "long messages stay hidden and is not shown again.",
  "c.person": "Person", "c.kind": "Kind of event",
  "c.k.bereavement": "Bereavement", "c.k.hospital": "Hospital stay",
  "c.k.redundancy": "Redundancy",
  "c.go": "Record the event",
  "c.toast.added": "Recorded. Celebrations for that person are hidden.",
  "c.toast.undone": "Taken back. Celebrations resume.",
  "c.hidden": "Hidden now",
  "c.none": "Nothing is hidden today.",
  "c.row": "{name}: hidden until {date}. Reason: a recorded personal " +
    "event (HR only).",
  "c.remove": "Take back",
  "c.offNote": "Empathetic mode is off, so nothing is hidden.",
  "c.noRights": "Only HR and the General Manager use this page.",
  "c.tile": "Celebrations are hidden for {n} people. HR can see why " +
    "in People care.",
  "c.pick": "Choose a person",
} as const;

export const AR: Record<keyof typeof EN, string> = {
  "del.title": "التفويض ضمن من يوقّع",
  "del.lede": "أفلت شخصًا على خطوة من سلسلة التوقيع ليحلّ محلها. يمكن " +
    "اختيار البديل الذي يحدده جدول التوقيع لتلك الخطوة فقط؛ وكل ما عداه " +
    "يُرفض مع السبب.",
  "del.how": "بلوحة المفاتيح: اضغط Enter على شخص لاختياره، ثم اضغط " +
    "Enter على خطوة. أو استخدم «فوّض إلى» في أي خطوة.",
  "del.people": "الأشخاص",
  "del.peopleHelp": "اختر شخصًا ثم خطوة",
  "del.pick": "اختر {name}",
  "del.picked": "تم اختيار {name}. اختر خطوة واضغط Enter.",
  "del.cancel": "إلغاء",
  "del.step": "الخطوة {n}: {role}",
  "del.signs": "يوقّع الآن: {name}",
  "del.table": "يحدد الجدول {name} بديلاً.",
  "del.tableNone": "لا يحدد الجدول أي بديل.",
  "del.dropHere": "فوّض {name} إلى هذه الخطوة",
  "del.menu": "فوّض إلى",
  "del.menuChoose": "اختر شخصًا",
  "del.menuGo": "فوّض",
  "del.by": "فوّضه {by} إلى {name} في {date}.",
  "del.take": "استرجع",
  "del.none": "لا تفويض بعد.",
  "del.done": "{name} يحلّ الآن محل خطوة {role} في {title}. السابق: {was}.",
  "del.undone": "تم استرجاع التفويض.",
  "del.refused": "لم يتم التفويض: {why}",
  "del.noRights": "الموارد البشرية والمدير العام فقط يفوّضان خطوة.",
  "del.explain": "القواعد المستخدمة",
  "live.drag": "جارٍ سحب {name}. أفلته على خطوة للتفويض.",
  "live.over": "فوق الخطوة {role}.",
  "live.cancel": "أُلغي التفويض.",
  "why.not-in-chain": "هذا الدور لا يوقّع على هذا الطلب.",
  "why.is-maker": "لا أحد يوقّع على طلب قدّمه.",
  "why.already-holder": "هو يوقّع هذه الخطوة بالفعل.",
  "why.wrong-authority": "يحدد الجدول {standIn} ({holder}) بديلاً لـ " +
    "{role}، لذا يمكن اختيار هذا الشخص فقط.",
  "why.role-elsewhere": "{standIn} يوقّع خطوة أخرى من هذا الطلب، فاستخدامه " +
    "يدمج مستويين مطلوبين.",
  "why.away": "هو في إجازة اليوم.",
  "why.gone": "ترك الشركة.",
  "why.no-stand-in": "لا يحدد الجدول من يحلّ محل {role}.",
  "x.title": "من يمكنه الحلول محل خطوة",
  "x.subject": "{title}: {role}",
  "x.summary": "لا تُسلَّم الخطوة إلا إلى البديل الذي يحدده جدول التوقيع " +
    "لدورها. هنا كيف جرى التحقق.",
  "x.result": "البديل المسموح",
  "x.role": "الدور في الخطوة", "x.table": "جدول التوقيع",
  "x.holder": "من يشغل مقعد البديل",
  "x.rule1": "تذهب الخطوة إلى البديل الذي يحدده جدول التوقيع لذلك الدور.",
  "x.rule2": "ليس أبدًا الشخص الذي قدّم الطلب.",
  "x.rule3": "ليس أبدًا دورًا يوقّع خطوة أخرى من الطلب نفسه.",
  "x.rule4": "ليس أبدًا من هو في إجازة أو غادر.",
  "x.status": "سياسة الشركة",
  "x.cite": "جدول التوقيع في الشركة (الإعدادات، من يوقّع على ماذا)",
  "x.step1": "ابحث عن دور البديل لـ {role}: {standIn}.",
  "x.step2": "ابحث عمّن يشغل ذلك المقعد اليوم.",
  "x.scope": "ينطبق على قائمة العيّنة وجدول الشركة نفسه. ولا يحرّك توقيعًا " +
    "جاريًا.",
  "on.title": "نظرة سريعة",
  "on.f.role": "الدور والمدير",
  "on.f.today": "اليوم",
  "on.f.leave": "الإجازة القادمة",
  "on.f.requests": "الطلبات المفتوحة",
  "on.f.contact": "التواصل",
  "on.roleLine": "{role}. يتبع {manager}.",
  "on.noManager": "{role}.",
  "on.atWork": "في العمل",
  "on.onLeave": "في إجازة",
  "on.leftOn": "ترك الشركة في {date}",
  "on.noLeave": "لا إجازة محجوزة",
  "on.leave": "{type}، من {from} إلى {to}",
  "on.noReq": "لا طلبات مفتوحة",
  "on.reqN": "{n} مفتوحة",
  "on.layers": "المزيد عن {name}",
  "on.more": "المزيد",
  "on.pay": "الراتب والعقد",
  "on.history": "السجل",
  "on.close": "إغلاق",
  "on.m.dept": "القسم", "on.m.branch": "الفرع",
  "on.m.number": "الرقم الوظيفي", "on.m.joined": "تاريخ الالتحاق",
  "on.m.grade": "الدرجة", "on.m.status": "الحالة",
  "on.p.net": "صافي الراتب، {month}", "on.p.leave": "الإجازة السنوية المتبقية",
  "on.p.days": "{n} يومًا", "on.p.contract": "العقد",
  "on.p.noPay": "لا كشف راتب بعد",
  "on.p.permanent": "يعمل منذ {date}",
  "on.h.joined": "التحق بالشركة",
  "on.h.slip": "كشف راتب {month}",
  "on.h.none": "لا شيء مسجّل بعد.",
  "c.title": "رعاية الأشخاص",
  "c.lede": "عندما يكون لشخص حدث شخصي مسجّل، تبقى رسائل عيد الميلاد " +
    "والذكرى والترحيب والشكر عنه مخفية لفترة. تبقى الصياغة محايدة. ولا " +
    "يُعرض أي شيء عن الحدث لأي أحد.",
  "c.crumb": "الأشخاص",
  "c.setting": "إخفاء الاحتفالات بعد حدث مسجّل",
  "c.settingHelp": "هذا إعداد للشركة. وهو مفعّل ما لم تطفئه.",
  "c.on": "مفعّل", "c.off": "متوقف",
  "c.turn.on": "فعّل", "c.turn.off": "أوقف",
  "c.toast.on": "الوضع المراعي مفعّل.",
  "c.toast.off": "الوضع المراعي متوقف.",
  "c.record": "سجّل حدثًا",
  "c.recordHelp": "اختر الشخص والنوع. يحدد النوع مدة إخفاء الرسائل ولا " +
    "يُعرض مجددًا.",
  "c.person": "الشخص", "c.kind": "نوع الحدث",
  "c.k.bereavement": "فقدان عزيز", "c.k.hospital": "إقامة في مستشفى",
  "c.k.redundancy": "إنهاء بسبب فائض",
  "c.go": "سجّل الحدث",
  "c.toast.added": "سُجّل. الاحتفالات بهذا الشخص مخفية.",
  "c.toast.undone": "تم الاسترجاع. تعود الاحتفالات.",
  "c.hidden": "مخفي الآن",
  "c.none": "لا شيء مخفي اليوم.",
  "c.row": "{name}: مخفي حتى {date}. السبب: حدث شخصي مسجّل (للموارد " +
    "البشرية فقط).",
  "c.remove": "استرجع",
  "c.offNote": "الوضع المراعي متوقف، فلا شيء مخفي.",
  "c.noRights": "هذه الصفحة للموارد البشرية والمدير العام فقط.",
  "c.tile": "الاحتفالات مخفية لـ {n} أشخاص. تستطيع الموارد البشرية رؤية " +
    "السبب في رعاية الأشخاص.",
  "c.pick": "اختر شخصًا",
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
