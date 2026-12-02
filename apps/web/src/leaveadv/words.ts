import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the leave salary advance screens, in English and
 * Arabic, here and not in the shared catalogue. Decisions are "check",
 * "sign off" and "decline", never "approved". The payment of an advance
 * is "Not a payroll" on every screen. Nothing here claims an advance is
 * lawful: the limits are the client's own, and the payment record is
 * what a named person typed.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "not.payroll": "Not a payroll",
  "who.hidden": "A person (name not shown to your seat)",
  "page.title": "Leave salary in advance",
  "page.lede": "Ask for part of your salary before a planned vacation. " +
    "The chain this company sets signs it off, within its limits. Once " +
    "signed off, the pay run takes it back in instalments.",
  "page.ask": "Ask for an advance",
  "page.none": "No leave salary advance has been asked for yet.",
  "g.t": "This list fills when an advance is asked for",
  "g.w": "Each request shows its vacation dates, the amount and who it " +
    "waits for.",
  "g.1": "A person asks for part of their salary before a vacation.",
  "g.2": "The people this company names sign it off in turn.",
  "g.3": "Once signed off, the pay run takes it back in instalments.",
  "page.back": "Back to leave salary in advance",
  "page.missing": "There is no advance with that number.",
  "page.person": "Person", "page.amount": "Amount",
  "page.dates": "Vacation", "page.datesText": "{from} to {to}",
  "page.months": "Recovered over", "page.monthsText": "{n} months",
  "page.first": "First instalment in",
  "page.reason": "Reason", "page.none2": "None given",
  "page.chain": "Who signs it off",
  "page.not": "Not a payroll. The payment of this advance does not " +
    "change the month's payroll, its totals or its file. The pay run " +
    "takes it back in instalments.",
  "page.paid": "Payment record",
  "page.paidBy": "Recorded by {name} on {date}. Reference: {ref}",
  "page.payNote": "Signing is done. Record the payment once it is made, " +
    "with the reference you were given. This is a record; it moves no " +
    "money.",
  "page.ref": "The reference you were given",
  "page.recovery": "The pay run recovers it in {n} instalments from " +
    "{month}, within the deduction limits of each month.",
  "page.recoveryWait": "It is recovered once it is signed off.",
  "page.cap": "The limit that applied",
  "page.capNone": "No amount limit applied",
  "page.pay": "Open the next pay run",
  "list.mine": "Your requests", "list.all": "Every request",
  "list.waits": "Waiting for {who}", "list.you": "(you)",
  "st.waiting": "Waiting for sign-off", "st.signed-off": "Signed off",
  "st.paid": "Paid", "st.declined": "Declined",
  "st.withdrawn": "Withdrawn",
  "seat.hr": "HR", "seat.finance": "Finance",
  "seat.gm": "the General Manager",
  "row.hr.done": "Checked by HR", "row.hr.wait": "Waiting for HR",
  "row.finance.done": "Checked by Finance",
  "row.finance.wait": "Waiting for Finance",
  "row.gm.done": "Signed off",
  "row.gm.wait": "Waiting for the General Manager",
  "row.declined": "Declined",
  "act.check": "Check", "act.signOff": "Sign off",
  "act.decline": "Decline", "act.declineWhy": "Reason, if you decline",
  "act.declineTitle": "Decline this leave salary advance",
  "act.declineSubmit": "Decline",
  "act.undo": "Take back my step", "act.withdraw": "Withdraw the request",
  "act.paid": "Record as paid",
  "toast.sent": "Sent. HR checks it first.",
  "toast.checked": "Checked. It waits for the next step.",
  "toast.signed": "Signed off. The pay run will recover it.",
  "toast.declined": "Declined.", "toast.withdrawn": "Withdrawn.",
  "toast.paid": "Recorded as paid. Not a payroll.",
  "form.title": "Ask for a leave salary advance",
  "form.lede": "Pick your planned vacation, say how much and over how " +
    "many months it is taken back.",
  "form.leave": "Your planned leave",
  "form.leaveOwn": "Choose from your leave",
  "form.leaveOther": "Other dates",
  "form.from": "First day away", "form.to": "Last day away",
  "form.amount": "Amount, AED", "form.months": "Months to recover it",
  "form.reason": "Reason, if you wish",
  "form.limits": "This company's limits",
  "form.limitPct": "Up to {pct} percent of one month's basic",
  "form.limitCap": "At most {cap}",
  "form.limitYours": "Your limit now is {cap}.",
  "form.notice": "Asked at least {n} days before the first day away",
  "form.recover": "Recovered over up to {n} months",
  "form.recoverFrom": "The first instalment is in {month}.",
  "form.send": "Send for sign-off",
  "form.noPay": "Your pay record is not open to this screen, so the " +
    "limit cannot be worked out.",
  "why.bad-amount": "Enter an amount in dirhams, more than zero, for " +
    "example 5000 or 5000.50.",
  "why.over-cap": "That is more than this company allows. Ask for less.",
  "why.bad-dates": "Pick the first and the last day away; the last day " +
    "is not before the first.",
  "why.short-notice": "This company asks for more notice before the " +
    "first day away.",
  "why.bad-months": "Enter a whole number of months within the limit.",
  "why.open-one": "You already have an advance waiting, signed off or " +
    "not yet recovered.",
  "why.open-loan": "A loan or an advance is still being repaid or " +
    "waits for a decision. Ask again once it is repaid.",
  "why.long-reason": "Keep the reason under 300 characters.",
  "why.wrong-seat": "This step is for another seat.",
  "why.same-person": "You took an earlier step. Another person takes " +
    "this one.",
  "why.not-next": "It is not your step yet.",
  "why.done": "This step is done.",
  "why.own": "You asked for this advance. Another person signs it.",
  "pol.title": "Leave salary advance: this company's limits",
  "pol.sub": "A request keeps the chain and the limits it was sent " +
    "under. New requests follow what is set here.",
  "pol.chain": "Who signs it off",
  "pol.pct": "Most to ask for, percent of one month's basic",
  "pol.amount": "Most to ask for, AED (0 for no limit)",
  "pol.notice": "Days of notice before the first day away",
  "pol.months": "Most months to recover it over",
  "pol.recovery": "Recovery starts",
  "pol.afterReturn": "In the pay month of the person's return",
  "pol.nextRun": "In the next pay run",
  "pol.loan": "A person still repaying a loan or an advance asks again " +
    "once it is repaid",
  "pol.off": "0 turns a limit off.",
  "pol.save": "Save the limits", "pol.saved": "Saved.",
  "pol.gmOnly": "Only the General Manager changes these. HR reads them.",
  "pol.log": "Last changed by {name}, {date}.",
  "chain.hr-finance-gm": "HR checks, Finance checks, the General " +
    "Manager signs off",
  "chain.hr-gm": "HR checks, the General Manager signs off",
  "pw.bad-pct": "The percent is a whole number, 0 to 1000.",
  "pw.bad-amount": "Enter the amount in dirhams.",
  "pw.bad-notice": "Days of notice are a whole number, 0 to 365.",
  "pw.bad-months": "Months are a whole number, 1 to 24.",
  "pw.bad-chain": "Pick a chain from the list.",
  "pw.bad-recovery": "Pick when recovery starts.",
  "task.check": "Check: leave salary advance ({id}, not a payroll)",
  "task.sign": "Sign off: leave salary advance ({id}, not a payroll)",
  "task.pay": "Record the payment: leave salary advance ({id}, not a " +
    "payroll)",
  "task.detail": "A leave salary advance. The payment is not part of the " +
    "payroll.",
  "note.signed": "Your leave salary advance {id} was signed off",
  "note.declined": "Your leave salary advance {id} was declined",
  "note.checked": "Your leave salary advance {id} was checked",
  "note.body": "Open it to see where it stands.",
  "els.title": "Leave salary in advance",
  "els.sub": "A request before a planned vacation, with its own screens. " +
    "Listed here read only.",
  "els.count": "{n} requests",
  "fx.label": "Leave salary advance repayment",
};

export const AR: Record<keyof typeof EN, string> = {
  "not.payroll": "ليست كشف رواتب",
  "who.hidden": "شخص (الاسم غير ظاهر لمقعدك)",
  "page.title": "الراتب مقدماً قبل الإجازة",
  "page.lede": "اطلب جزءاً من راتبك قبل إجازة مخططة. تقرّه السلسلة التي " +
    "تحددها هذه الجهة ضمن حدودها. وبعد التوقيع يستردّه كشف الرواتب على " +
    "أقساط.",
  "page.ask": "اطلب سلفة",
  "page.none": "لم يُطلب أي راتب مقدم بعد.",
  "g.t": "تمتلئ هذه القائمة حين يُطلب راتب مقدّم",
  "g.w": "يُظهر كل طلب تواريخ الإجازة والمبلغ ومن ينتظره.",
  "g.1": "يطلب شخص جزءًا من راتبه قبل إجازة.",
  "g.2": "يوقّع عليه من تسمّيهم هذه الجهة بالتتابع.",
  "g.3": "بعد التوقيع يستردّه كشف الرواتب على أقساط.",
  "page.back": "عودة إلى الراتب مقدماً",
  "page.missing": "لا توجد سلفة بهذا الرقم.",
  "page.person": "الشخص", "page.amount": "المبلغ",
  "page.dates": "الإجازة", "page.datesText": "من {from} إلى {to}",
  "page.months": "يُسترد على", "page.monthsText": "{n} أشهر",
  "page.first": "أول قسط في",
  "page.reason": "السبب", "page.none2": "لم يُذكر",
  "page.chain": "من يوقّعها",
  "page.not": "ليست كشف رواتب. دفع هذه السلفة لا يغيّر كشف الشهر ولا " +
    "مجاميعه ولا ملفه. ويستردّها كشف الرواتب على أقساط.",
  "page.paid": "سجل الدفع",
  "page.paidBy": "سجّله {name} في {date}. المرجع: {ref}",
  "page.payNote": "انتهى التوقيع. سجّل الدفع بعد إجرائه مع المرجع الذي " +
    "أُعطيته. هذا تسجيل ولا ينقل أموالاً.",
  "page.ref": "المرجع الذي أُعطيته",
  "page.recovery": "يستردّها كشف الرواتب على {n} أقساط ابتداءً من {month}، " +
    "ضمن حدود الخصم لكل شهر.",
  "page.recoveryWait": "تُسترد بعد التوقيع عليها.",
  "page.cap": "الحد الذي طُبّق",
  "page.capNone": "لم يُطبَّق حد للمبلغ",
  "page.pay": "افتح كشف الرواتب القادم",
  "list.mine": "طلباتك", "list.all": "كل الطلبات",
  "list.waits": "بانتظار {who}", "list.you": "(أنت)",
  "st.waiting": "بانتظار التوقيع", "st.signed-off": "تم التوقيع",
  "st.paid": "مدفوعة", "st.declined": "مرفوضة", "st.withdrawn": "مسحوبة",
  "seat.hr": "الموارد البشرية", "seat.finance": "المالية",
  "seat.gm": "المدير العام",
  "row.hr.done": "راجعتها الموارد البشرية",
  "row.hr.wait": "بانتظار الموارد البشرية",
  "row.finance.done": "راجعتها المالية",
  "row.finance.wait": "بانتظار المالية",
  "row.gm.done": "تم التوقيع", "row.gm.wait": "بانتظار المدير العام",
  "row.declined": "مرفوضة",
  "act.check": "راجع", "act.signOff": "وقّع",
  "act.decline": "ارفض", "act.declineWhy": "السبب، إن رفضت",
  "act.declineTitle": "ارفض سلفة الراتب للإجازة هذه",
  "act.declineSubmit": "ارفض",
  "act.undo": "تراجع عن خطوتي", "act.withdraw": "اسحب الطلب",
  "act.paid": "سجّل كمدفوعة",
  "toast.sent": "أُرسل. تراجعه الموارد البشرية أولاً.",
  "toast.checked": "تمت المراجعة. بانتظار الخطوة التالية.",
  "toast.signed": "تم التوقيع. سيستردّها كشف الرواتب.",
  "toast.declined": "تم الرفض.", "toast.withdrawn": "تم السحب.",
  "toast.paid": "سُجّلت كمدفوعة. ليست كشف رواتب.",
  "form.title": "اطلب راتباً مقدماً قبل الإجازة",
  "form.lede": "اختر إجازتك المخططة، وحدّد المبلغ وعدد الأشهر التي يُسترد " +
    "فيها.",
  "form.leave": "إجازتك المخططة",
  "form.leaveOwn": "اختر من إجازاتك",
  "form.leaveOther": "تواريخ أخرى",
  "form.from": "أول يوم غياب", "form.to": "آخر يوم غياب",
  "form.amount": "المبلغ بالدرهم", "form.months": "أشهر الاسترداد",
  "form.reason": "السبب، إن شئت",
  "form.limits": "حدود هذه الجهة",
  "form.limitPct": "حتى {pct} بالمئة من أساسي شهر واحد",
  "form.limitCap": "بحد أقصى {cap}",
  "form.limitYours": "حدّك الآن {cap}.",
  "form.notice": "يُطلب قبل أول يوم غياب بـ {n} يوماً على الأقل",
  "form.recover": "يُسترد على {n} أشهر على الأكثر",
  "form.recoverFrom": "أول قسط في {month}.",
  "form.send": "أرسل للتوقيع",
  "form.noPay": "سجل راتبك غير متاح لهذه الشاشة، فلا يمكن حساب الحد.",
  "why.bad-amount": "اكتب مبلغاً بالدرهم أكبر من صفر، مثل 5000 أو 5000.50.",
  "why.over-cap": "هذا أكثر مما تسمح به هذه الجهة. اطلب أقل.",
  "why.bad-dates": "اختر أول يوم وآخر يوم غياب؛ لا يسبق الآخر الأول.",
  "why.short-notice": "تطلب هذه الجهة مهلة أطول قبل أول يوم غياب.",
  "why.bad-months": "اكتب عدداً صحيحاً من الأشهر ضمن الحد.",
  "why.open-one": "لديك سلفة بانتظار القرار أو موقّعة أو لم تُسترد بعد.",
  "why.open-loan": "قرض أو سلفة ما زال يُسدَّد أو ينتظر قراراً. اطلب بعد " +
    "سداده.",
  "why.long-reason": "اجعل السبب أقل من 300 حرف.",
  "why.wrong-seat": "هذه الخطوة لمقعد آخر.",
  "why.same-person": "أخذت خطوة سابقة. يأخذ هذه شخص آخر.",
  "why.not-next": "ليست خطوتك.",
  "why.done": "هذه الخطوة تمت.",
  "why.own": "أنت من طلب هذه السلفة. يوقّعها شخص آخر.",
  "pol.title": "الراتب مقدماً: حدود هذه الجهة",
  "pol.sub": "يبقى الطلب على السلسلة والحدود التي أُرسل عليها. الطلبات " +
    "الجديدة تتبع ما يُحدَّد هنا.",
  "pol.chain": "من يوقّع",
  "pol.pct": "أقصى طلب، نسبة من أساسي شهر واحد",
  "pol.amount": "أقصى طلب بالدرهم (0 بلا حد)",
  "pol.notice": "أيام المهلة قبل أول يوم غياب",
  "pol.months": "أكثر أشهر للاسترداد",
  "pol.recovery": "يبدأ الاسترداد",
  "pol.afterReturn": "في شهر الرواتب الذي يعود فيه الشخص",
  "pol.nextRun": "في كشف الرواتب القادم",
  "pol.loan": "من ما زال يسدّد قرضاً أو سلفة يطلب من جديد بعد سدادها",
  "pol.off": "القيمة 0 تُلغي الحد.",
  "pol.save": "احفظ الحدود", "pol.saved": "تم الحفظ.",
  "pol.gmOnly": "المدير العام وحده يغيّر هذه. والموارد البشرية تقرؤها.",
  "pol.log": "آخر تغيير بواسطة {name}، {date}.",
  "chain.hr-finance-gm": "تراجع الموارد البشرية، وتراجع المالية، ويوقّع " +
    "المدير العام",
  "chain.hr-gm": "تراجع الموارد البشرية ويوقّع المدير العام",
  "pw.bad-pct": "النسبة عدد صحيح من 0 إلى 1000.",
  "pw.bad-amount": "اكتب المبلغ بالدرهم.",
  "pw.bad-notice": "أيام المهلة عدد صحيح من 0 إلى 365.",
  "pw.bad-months": "الأشهر عدد صحيح من 1 إلى 24.",
  "pw.bad-chain": "اختر سلسلة من القائمة.",
  "pw.bad-recovery": "اختر متى يبدأ الاسترداد.",
  "task.check": "راجع: راتب مقدم ({id}، ليست كشف رواتب)",
  "task.sign": "وقّع: راتب مقدم ({id}، ليست كشف رواتب)",
  "task.pay": "سجّل الدفع: راتب مقدم ({id}، ليست كشف رواتب)",
  "task.detail": "راتب مقدم قبل الإجازة. دفعه ليس جزءاً من كشف الرواتب.",
  "note.signed": "تم التوقيع على راتبك المقدم {id}",
  "note.declined": "رُفض راتبك المقدم {id}",
  "note.checked": "روجع راتبك المقدم {id}",
  "note.body": "افتحه لترى أين وصل.",
  "els.title": "الراتب مقدماً قبل الإجازة",
  "els.sub": "طلب قبل إجازة مخططة، وله شاشاته. يُعرض هنا للقراءة فقط.",
  "els.count": "{n} طلبات",
  "fx.label": "استرداد الراتب المقدم قبل الإجازة",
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
