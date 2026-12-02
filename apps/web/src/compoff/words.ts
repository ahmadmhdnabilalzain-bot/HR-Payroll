import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the comp-off screens, in English and Arabic, here and
 * not in the shared catalogue. Decisions are "sign off" and "decline",
 * never "approved". Comp-off is days off in a register: nothing here
 * moves pay or the annual leave balance, and nothing claims the rule is
 * what the law requires; it is the company's own rule.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "page.title": "Comp-off ledger",
  "page.lede": "Days off earned by working a public holiday or a rest " +
    "day, worked out from the punches. A day can be taken until its " +
    "expiry date, then it lapses. This is a register of days off: it " +
    "changes no pay and no annual leave balance.",
  "page.me": "My comp-off",
  "page.team": "People with comp-off",
  "page.none": "Nobody has earned comp-off yet.",
  "page.outside": "You cannot open this page.",
  "page.missing": "There is no one with that number.",
  "page.back": "Back to the comp-off ledger",
  "unit.day": "{n} day", "unit.days": "{n} days",
  "bal.title": "Balance",
  "bal.left": "To take", "bal.held": "Waiting for sign-off",
  "bal.taken": "Taken", "bal.lapsed": "Lapsed", "bal.earned": "Earned",
  "col.person": "Person", "col.worked": "Worked on", "col.what": "What",
  "col.earned": "Earned", "col.expires": "Take by", "col.status": "Status",
  "col.left": "To take", "col.day": "Day off", "col.days": "Days",
  "col.why": "Reason", "col.hours": "Hours",
  "kind.holiday": "Holiday: {name}", "kind.rest": "Rest day",
  "src.punch": "From the punches", "src.record": "Added by HR",
  "st.available": "To take", "st.expiring": "Take soon",
  "st.used": "All taken", "st.lapsed": "Lapsed",
  "rq.waiting": "Waiting for sign-off", "rq.signed": "Signed off",
  "rq.declined": "Declined", "rq.withdrawn": "Withdrawn",
  "rq.title": "Requests",
  "rq.none": "No request yet.",
  "rq.by": "Asked on {date}. Goes to {name}.",
  "rq.declinedWhy": "Declined by {name}: {reason}",
  "rq.signedBy": "Signed off by {name} on {date}",
  "rq.waitTitle": "Waiting for you",
  "rq.waitNone": "Nothing waits for your sign-off.",
  "act.signOff": "Sign off", "act.decline": "Decline",
  "act.declineWhy": "Reason, if you decline", "act.undo": "Take back",
  "act.declineTitle": "Decline this comp-off request",
  "act.declineSubmit": "Decline",
  "act.withdraw": "Withdraw", "act.open": "Open",
  "act.ask": "Ask for a day off", "act.send": "Send for sign-off",
  "act.why": "How it is worked out",
  "toast.asked": "Sent to {name} for sign-off.",
  "toast.signed": "Signed off. The days are taken from the balance.",
  "toast.declined": "Declined.", "toast.undone": "Taken back.",
  "toast.withdrawn": "Withdrawn.", "toast.saved": "Saved.",
  "toast.added": "Added. The days it earns show in the ledger.",
  "form.title": "Ask for a day off against your balance",
  "form.date": "Day off", "form.length": "Length",
  "form.full": "A whole day", "form.half": "Half a day",
  "form.reason": "Reason",
  "form.fits": "Your balance covers it.",
  "form.noFit": "Your balance does not cover that day: the days it " +
    "would use have lapsed by then or are already taken.",
  "form.past": "Choose today or a later day.",
  "form.short": "Say why, in a few words.",
  "form.taken": "You already have a request for that day.",
  "work.title": "Add work on a rest day or holiday",
  "work.lede": "For a punch the reader missed. Only a holiday or a " +
    "Saturday or Sunday earns comp-off, and only the days before today.",
  "work.person": "Person", "work.date": "Date worked",
  "work.in": "First punch in", "work.out": "Last punch out",
  "work.add": "Add",
  "work.bad": "Check the date and the two times. Only a holiday or a " +
    "rest day, before today, earns comp-off, and out must be after in.",
  "work.have": "That person already has this day.",
  "rule.title": "How long a day can be taken",
  "rule.days": "Days from the day worked until it lapses",
  "rule.save": "Save",
  "rule.bad": "Enter a whole number of days from {min} to {max}.",
  "rule.note": "A change applies to days worked from now on. Days " +
    "earned before keep the number they were earned under.",
  "drawer.title": "How the comp-off of {name} is worked out",
  "drawer.rule": "The company's rule: working a public holiday or a " +
    "rest day (Saturday or Sunday) for {half} hours earns half a day, " +
    "and {full} hours or more earns a whole day. The hours run from the " +
    "first punch in to the last punch out. A day earned can be taken " +
    "until its expiry date; what is not taken by then lapses. Days off " +
    "are taken from the grant that expires first.",
  "drawer.formula": "To take = earned {e} − taken {t} − waiting {h} − " +
    "lapsed {l} = {n}",
  "drawer.grants": "Each day earned",
  "drawer.line": "{date}: {hours} hours, {days} earned, take by " +
    "{expires} ({state})",
  "drawer.uses": "Days off asked for",
  "drawer.useLine": "{date}: {days} ({state})",
  "drawer.noUses": "No day off asked for yet.",
  "drawer.close": "Close",
} as const;

export const AR: Record<keyof typeof EN, string> = {
  "page.title": "سجل التعويض",
  "page.lede": "أيام راحة مكتسبة من العمل في عطلة رسمية أو يوم راحة، " +
    "تُحسب من البصمات. يمكن أخذ اليوم حتى تاريخ انتهائه ثم يسقط. هذا " +
    "سجل لأيام الراحة: لا يغيّر راتباً ولا رصيد الإجازة السنوية.",
  "page.me": "تعويضي",
  "page.team": "من لديهم تعويض",
  "page.none": "لم يكتسب أحد تعويضاً بعد.",
  "page.outside": "لا يمكنك فتح هذه الصفحة.",
  "page.missing": "لا يوجد موظف بهذا الرقم.",
  "page.back": "العودة إلى سجل التعويض",
  "unit.day": "{n} يوم", "unit.days": "{n} أيام",
  "bal.title": "الرصيد",
  "bal.left": "المتاح", "bal.held": "بانتظار التوقيع",
  "bal.taken": "المأخوذ", "bal.lapsed": "الساقط", "bal.earned": "المكتسب",
  "col.person": "الموظف", "col.worked": "يوم العمل", "col.what": "النوع",
  "col.earned": "المكتسب", "col.expires": "يؤخذ قبل", "col.status": "الحالة",
  "col.left": "المتاح", "col.day": "يوم الراحة", "col.days": "الأيام",
  "col.why": "السبب", "col.hours": "الساعات",
  "kind.holiday": "عطلة: {name}", "kind.rest": "يوم راحة",
  "src.punch": "من البصمات", "src.record": "أضافه قسم الموارد البشرية",
  "st.available": "متاح", "st.expiring": "يؤخذ قريباً",
  "st.used": "أُخذ كله", "st.lapsed": "سقط",
  "rq.waiting": "بانتظار التوقيع", "rq.signed": "تم التوقيع",
  "rq.declined": "مرفوض", "rq.withdrawn": "مسحوب",
  "rq.title": "الطلبات",
  "rq.none": "لا يوجد طلب بعد.",
  "rq.by": "طُلب في {date}. يذهب إلى {name}.",
  "rq.declinedWhy": "رفضه {name}: {reason}",
  "rq.signedBy": "وقّعه {name} في {date}",
  "rq.waitTitle": "بانتظارك",
  "rq.waitNone": "لا شيء ينتظر توقيعك.",
  "act.signOff": "توقيع", "act.decline": "رفض",
  "act.declineWhy": "السبب، إن رفضت", "act.undo": "تراجع",
  "act.declineTitle": "ارفض طلب التعويض بالإجازة هذا",
  "act.declineSubmit": "ارفض",
  "act.withdraw": "سحب", "act.open": "فتح",
  "act.ask": "طلب يوم راحة", "act.send": "إرسال للتوقيع",
  "act.why": "كيف يُحسب",
  "toast.asked": "أُرسل إلى {name} للتوقيع.",
  "toast.signed": "تم التوقيع. تُخصم الأيام من الرصيد.",
  "toast.declined": "تم الرفض.", "toast.undone": "تم التراجع.",
  "toast.withdrawn": "تم السحب.", "toast.saved": "تم الحفظ.",
  "toast.added": "تمت الإضافة. تظهر الأيام المكتسبة في السجل.",
  "form.title": "طلب يوم راحة من رصيدك",
  "form.date": "يوم الراحة", "form.length": "المدة",
  "form.full": "يوم كامل", "form.half": "نصف يوم",
  "form.reason": "السبب",
  "form.fits": "رصيدك يغطي ذلك.",
  "form.noFit": "رصيدك لا يغطي ذلك اليوم: الأيام التي سيستعملها " +
    "تكون قد سقطت أو أُخذت.",
  "form.past": "اختر اليوم أو يوماً لاحقاً.",
  "form.short": "اذكر السبب في كلمات قليلة.",
  "form.taken": "لديك طلب بالفعل لذلك اليوم.",
  "work.title": "إضافة عمل في يوم راحة أو عطلة",
  "work.lede": "لبصمة فاتت القارئ. لا يكسب تعويضاً إلا العطلة الرسمية " +
    "أو السبت أو الأحد، وفي الأيام السابقة لليوم فقط.",
  "work.person": "الموظف", "work.date": "تاريخ العمل",
  "work.in": "أول بصمة دخول", "work.out": "آخر بصمة خروج",
  "work.add": "إضافة",
  "work.bad": "تحقق من التاريخ والوقتين. لا يكسب تعويضاً إلا عطلة أو " +
    "يوم راحة قبل اليوم، ويجب أن يكون الخروج بعد الدخول.",
  "work.have": "لدى هذا الموظف هذا اليوم بالفعل.",
  "rule.title": "المدة التي يمكن فيها أخذ اليوم",
  "rule.days": "الأيام من يوم العمل حتى سقوطه",
  "rule.save": "حفظ",
  "rule.bad": "أدخل عدداً صحيحاً من الأيام بين {min} و{max}.",
  "rule.note": "التغيير يسري على أيام العمل من الآن. الأيام المكتسبة " +
    "قبله تبقى على المدة التي اكتُسبت بها.",
  "drawer.title": "كيف يُحسب تعويض {name}",
  "drawer.rule": "قاعدة الشركة: العمل في عطلة رسمية أو يوم راحة " +
    "(السبت أو الأحد) لمدة {half} ساعات يكسب نصف يوم، و{full} ساعات " +
    "فأكثر يكسب يوماً كاملاً. تُحسب الساعات من أول بصمة دخول إلى آخر " +
    "بصمة خروج. يمكن أخذ اليوم المكتسب حتى تاريخ انتهائه، وما لم يؤخذ " +
    "حتى ذلك الحين يسقط. تُؤخذ أيام الراحة من المنحة التي تنتهي أولاً.",
  "drawer.formula": "المتاح = المكتسب {e} − المأخوذ {t} − المنتظر {h} − " +
    "الساقط {l} = {n}",
  "drawer.grants": "كل يوم مكتسب",
  "drawer.line": "{date}: {hours} ساعات، المكتسب {days}، يؤخذ قبل " +
    "{expires} ({state})",
  "drawer.uses": "أيام الراحة المطلوبة",
  "drawer.useLine": "في {date}: {days} ({state})",
  "drawer.noUses": "لم يُطلب يوم راحة بعد.",
  "drawer.close": "إغلاق",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill(((lang === "ar" ? AR : EN) as Record<string, string>)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}

/** Halves of a day as words: "1 day", "1.5 days", "0.5 days". */
export function daysWord(say: Say, halves: number): string {
  const n = halves / 2;
  return say(n === 1 ? "unit.day" : "unit.days", { n });
}
