import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";

/**
 * Every word of the part-day leave screens, in English and Arabic,
 * here and not in the shared catalogue. Decisions are "sign off",
 * "book" and "decline", never the word 'approved'. Nothing here claims
 * a rule is lawful: the standard day and the minimum are the
 * company's own settings.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "page.title": "Part-day leave",
  "page.lede": "Ask for the first half, the second half, or some hours " +
    "of one day. Your manager signs it off, then HR books it.",
  "off.title": "Part-day leave is switched off",
  "off.body": "Your company has not switched part-day leave on. HR or " +
    "the General manager can switch it on in Setup.",
  "off.setup": "Open the part-day leave settings",
  "form.title": "Ask for part of a day",
  "form.date": "Day",
  "form.kind": "Which part of the day",
  "kind.half-am": "First half of the day",
  "kind.half-pm": "Second half of the day",
  "kind.hours": "From and to times",
  "form.from": "From",
  "form.to": "To",
  "form.type": "Leave type",
  "type.annual": "Annual leave",
  "type.unpaid": "Unpaid leave",
  "form.reason": "Reason (optional)",
  "form.send": "Send for sign off",
  "form.sent": "Sent. Your manager signs it off, then HR books it.",
  "prev.off": "{time} off this day ({days} of a standard day of {std})",
  "prev.annual": "Would take {days} days of annual leave. Your balance " +
    "is not changed until HR books it.",
  "prev.left": "About {days} days of annual leave would be left.",
  "prev.short": "That is more than the annual balance you have.",
  "prev.unpaid": "Unpaid: the pay for these hours is reduced in the " +
    "pay run.",
  "prev.payCut": "Pay effect for these hours",
  "refuse.span": "Choose a start before the end.",
  "refuse.too-short": "That is shorter than the {min} minimum.",
  "refuse.hours-off": "Your company allows halves only, not times.",
  "refuse.outside-day": "Keep the times inside the working day.",
  "refuse.whole-day-leave": "You already have leave for this whole day.",
  "refuse.part-day-overlap": "That overlaps another part-day request.",
  "refuse.over-cap": "Part-day leave plus the hours worked cannot be " +
    "more than the standard day.",
  "list.mine": "Your part-day requests",
  "list.all": "Part-day requests",
  "list.none": "No part-day request yet.",
  "g.list": "This list fills when someone asks for part of a day",
  "g.listWhy": "Each request shows here with who asked, the day and " +
    "where it stands.",
  "g.so": "Your sign-off list fills when your team asks for part of a day",
  "g.soWhy": "A request waits here until you sign it off for HR to book.",
  "g.bk": "The booking list fills when a manager signs a request off",
  "g.bkWhy": "A signed-off request waits here until HR books it.",
  "g.s1": "Someone asks for part of a day.",
  "g.s2": "Their manager signs it off.",
  "g.s3": "HR books it and the request leaves this list.",
  "list.type": "{kind} on {date}, {type}",
  "status.raised": "Waiting for sign off",
  "status.signed-off": "Signed off, waiting for HR to book",
  "status.booked": "Booked",
  "status.declined": "Declined",
  "status.withdrawn": "Withdrawn",
  "stamp.raised": "Asked by {name} on {date}",
  "stamp.signed": "Signed off by {name} on {date}",
  "stamp.booked": "Booked by {name} on {date}",
  "stamp.declined": "Declined by {name} on {date}",
  "stamp.withdrawn": "Withdrawn on {date}",
  "act.signoff": "Sign off",
  "act.book": "Book",
  "act.decline": "Decline",
  "act.declineTitle": "Decline this part-day leave",
  "act.declineSubmit": "Decline",
  "act.withdraw": "Withdraw",
  "toast.signoff": "Signed off. HR books it next.",
  "toast.book": "Booked.",
  "toast.decline": "Declined.",
  "toast.withdraw": "Withdrawn.",
  "so.title": "Part-day leave to sign off",
  "so.lede": "Requests from your team. Signing off sends it to HR to " +
    "book; it does not change the balance.",
  "so.none": "Nothing waits for your sign off.",
  "bk.title": "Part-day leave to book",
  "bk.lede": "Signed-off requests. Booking records the part day; the " +
    "real leave balance is not edited here.",
  "bk.none": "Nothing waits to be booked.",
  "outside": "This page is not for your seat.",
  "set.title": "Part-day leave settings",
  "set.lede": "Switch part-day leave on, and set the shortest request " +
    "and whether times are allowed. Each save is a new version.",
  "set.on": "Switch part-day leave on",
  "set.onHelp": "While off, nobody can ask and no other screen changes.",
  "set.min": "Shortest request",
  "set.minOpt": "{n} minutes",
  "set.hours": "Allow from and to times",
  "set.hoursHelp": "If off, people can ask only for the first or the " +
    "second half of a day.",
  "set.save": "Save these settings",
  "set.saved": "Saved.",
  "set.version": "Version {n} saved on {date}.",
  "set.none": "The company defaults apply until the first save.",
  "set.outside": "Only HR and the General manager change these settings.",
  "time.h": "{h}h",
  "time.hm": "{h}h {m}m",
  "fig.how": "How this is worked out",
  "ex.scope": "This company's own settings",
  "ex.days.title": "Part of a day, as days",
  "ex.days.sum": "The minutes divided by the standard day of that date.",
  "ex.days.in.min": "Minutes asked for",
  "ex.days.in.std": "Standard day on that date",
  "ex.days.from.req": "This request",
  "ex.days.from.pol": "Company working-hours settings",
  "ex.days.rule": "A part day is counted on the standard day of its own " +
    "date, so a reduced day (for example in Ramadan) is a larger share.",
  "ex.days.step": "{min} minutes of {std}",
  "ex.days.res": "Day-equivalent",
  "ex.bal.title": "Effect on annual leave",
  "ex.bal.sum": "What this request would take from the annual balance " +
    "once booked.",
  "ex.bal.in.left": "Balance after requests still waiting",
  "ex.bal.res": "Would take",
  "ex.bal.rule": "The real balance is not edited here. Booking records " +
    "the part day; the balance engine can read it later.",
  "ex.bal.not": "The balance after this request is not stored.",
  "ex.pay.title": "Pay effect of unpaid hours",
  "ex.pay.sum": "The monthly basic over {div} days is a day's pay; " +
    "these hours are the same share of the standard day.",
  "ex.pay.in.basic": "Monthly basic",
  "ex.pay.in.div": "Days in the divisor",
  "ex.pay.from.rec": "Employee record",
  "ex.pay.from.conv": "This demo's convention",
  "ex.pay.rule": "Unpaid hours reduce pay by their share of a day's " +
    "pay. The divisor is the company's convention here, not a legal " +
    "statement.",
  "ex.pay.step.day": "A day's pay",
  "ex.pay.step.cut": "Share for these hours",
  "ex.pay.res": "Pay effect",
  "ex.pay.not": "The pay run decides when and how it is taken.",
  "unit.days": "{n} days",
} as const;

export type WordKey = keyof typeof EN;

export const AR: Record<WordKey, string> = {
  "page.title": "إجازة جزء من اليوم",
  "page.lede": "اطلب النصف الأول أو الثاني أو بضع ساعات من يوم واحد. " +
    "يوقّع مديرك عليها ثم تحجزها الموارد البشرية.",
  "off.title": "إجازة جزء من اليوم متوقفة",
  "off.body": "لم تُفعّل شركتك إجازة جزء من اليوم. يمكن للموارد " +
    "البشرية أو المدير العام تفعيلها من الإعداد.",
  "off.setup": "افتح إعدادات إجازة جزء من اليوم",
  "form.title": "اطلب جزءًا من يوم",
  "form.date": "اليوم",
  "form.kind": "أي جزء من اليوم",
  "kind.half-am": "النصف الأول من اليوم",
  "kind.half-pm": "النصف الثاني من اليوم",
  "kind.hours": "من وقت إلى وقت",
  "form.from": "من",
  "form.to": "إلى",
  "form.type": "نوع الإجازة",
  "type.annual": "إجازة سنوية",
  "type.unpaid": "إجازة بدون راتب",
  "form.reason": "السبب (اختياري)",
  "form.send": "أرسل للتوقيع",
  "form.sent": "أُرسل. يوقّع مديرك ثم تحجزه الموارد البشرية.",
  "prev.off": "{time} إجازة في هذا اليوم ({days} من يوم معتاد مدته " +
    "{std})",
  "prev.annual": "سيأخذ {days} يوم من الإجازة السنوية. لا يتغير رصيدك " +
    "حتى تحجزه الموارد البشرية.",
  "prev.left": "سيتبقى نحو {days} يوم من الإجازة السنوية.",
  "prev.short": "هذا أكثر من رصيد إجازتك السنوية.",
  "prev.unpaid": "بدون راتب: يُخفَّض راتب هذه الساعات في دورة الرواتب.",
  "prev.payCut": "أثر هذه الساعات على الراتب",
  "refuse.span": "اختر بداية قبل النهاية.",
  "refuse.too-short": "هذا أقصر من الحد الأدنى {min}.",
  "refuse.hours-off": "تسمح شركتك بالنصفين فقط وليس بالأوقات.",
  "refuse.outside-day": "اجعل الأوقات داخل يوم العمل.",
  "refuse.whole-day-leave": "لديك إجازة لهذا اليوم كاملًا.",
  "refuse.part-day-overlap": "هذا يتداخل مع طلب جزء يوم آخر.",
  "refuse.over-cap": "إجازة جزء اليوم مع الساعات المعمولة لا تزيد عن " +
    "اليوم المعتاد.",
  "list.mine": "طلباتك لجزء من اليوم",
  "list.all": "طلبات جزء من اليوم",
  "list.none": "لا طلب لجزء من اليوم بعد.",
  "g.list": "تمتلئ هذه القائمة حين يطلب أحد جزءًا من يوم",
  "g.listWhy": "يظهر كل طلب هنا مع اسم صاحبه واليوم وموضع الطلب.",
  "g.so": "تمتلئ قائمة توقيعك حين يطلب فريقك جزءًا من يوم",
  "g.soWhy": "ينتظر الطلب هنا حتى توقّعه لتحجزه الموارد البشرية.",
  "g.bk": "تمتلئ قائمة الحجز حين يوقّع مدير على طلب",
  "g.bkWhy": "ينتظر الطلب الموقَّع هنا حتى تحجزه الموارد البشرية.",
  "g.s1": "يطلب أحدهم جزءًا من يوم.",
  "g.s2": "يوقّع مديره على الطلب.",
  "g.s3": "تحجزه الموارد البشرية فيغادر الطلب هذه القائمة.",
  "list.type": "{kind} في {date}، {type}",
  "status.raised": "بانتظار التوقيع",
  "status.signed-off": "موقَّع، بانتظار حجز الموارد البشرية",
  "status.booked": "محجوز",
  "status.declined": "مرفوض",
  "status.withdrawn": "مسحوب",
  "stamp.raised": "طلبه {name} في {date}",
  "stamp.signed": "وقّعه {name} في {date}",
  "stamp.booked": "حجزه {name} في {date}",
  "stamp.declined": "رفضه {name} في {date}",
  "stamp.withdrawn": "سُحب في {date}",
  "act.signoff": "وقّع",
  "act.book": "احجز",
  "act.decline": "ارفض",
  "act.declineTitle": "ارفض إجازة الجزء من اليوم هذه",
  "act.declineSubmit": "ارفض",
  "act.withdraw": "اسحب",
  "toast.signoff": "تم التوقيع. تحجزه الموارد البشرية بعد ذلك.",
  "toast.book": "تم الحجز.",
  "toast.decline": "تم الرفض.",
  "toast.withdraw": "تم السحب.",
  "so.title": "إجازات جزء من اليوم للتوقيع",
  "so.lede": "طلبات فريقك. التوقيع يرسله للموارد البشرية للحجز ولا " +
    "يغيّر الرصيد.",
  "so.none": "لا شيء ينتظر توقيعك.",
  "bk.title": "إجازات جزء من اليوم للحجز",
  "bk.lede": "طلبات موقَّعة. الحجز يسجّل جزء اليوم ولا يُعدَّل رصيد " +
    "الإجازة الفعلي هنا.",
  "bk.none": "لا شيء ينتظر الحجز.",
  "outside": "هذه الصفحة ليست لمقعدك.",
  "set.title": "إعدادات إجازة جزء من اليوم",
  "set.lede": "فعّل إجازة جزء من اليوم وحدد أقصر طلب وهل تُسمح " +
    "الأوقات. كل حفظ نسخة جديدة.",
  "set.on": "فعّل إجازة جزء من اليوم",
  "set.onHelp": "وهي متوقفة لا يستطيع أحد الطلب ولا تتغير شاشة أخرى.",
  "set.min": "أقصر طلب",
  "set.minOpt": "{n} دقيقة",
  "set.hours": "اسمح بالأوقات من وإلى",
  "set.hoursHelp": "إن أُوقف، يطلب الناس النصف الأول أو الثاني فقط.",
  "set.save": "احفظ هذه الإعدادات",
  "set.saved": "تم الحفظ.",
  "set.version": "النسخة {n} حُفظت في {date}.",
  "set.none": "تسري الإعدادات الافتراضية للشركة حتى أول حفظ.",
  "set.outside": "الموارد البشرية والمدير العام فقط يغيّران هذه " +
    "الإعدادات.",
  "time.h": "{h} س",
  "time.hm": "{h} س {m} د",
  "fig.how": "كيف حُسب هذا",
  "ex.scope": "إعدادات هذه الشركة",
  "ex.days.title": "جزء من يوم بالأيام",
  "ex.days.sum": "الدقائق مقسومة على اليوم المعتاد لذلك التاريخ.",
  "ex.days.in.min": "الدقائق المطلوبة",
  "ex.days.in.std": "اليوم المعتاد في ذلك التاريخ",
  "ex.days.from.req": "هذا الطلب",
  "ex.days.from.pol": "إعدادات ساعات العمل في الشركة",
  "ex.days.rule": "يُحسب جزء اليوم على اليوم المعتاد لتاريخه، فاليوم " +
    "المخفَّض (مثل رمضان) تكون حصته أكبر.",
  "ex.days.step": "{min} دقيقة من {std}",
  "ex.days.res": "ما يعادل من الأيام",
  "ex.bal.title": "الأثر على الإجازة السنوية",
  "ex.bal.sum": "ما سيأخذه هذا الطلب من الرصيد السنوي بعد حجزه.",
  "ex.bal.in.left": "الرصيد بعد الطلبات المنتظرة",
  "ex.bal.res": "سيأخذ",
  "ex.bal.rule": "لا يُعدَّل الرصيد الفعلي هنا. الحجز يسجّل جزء اليوم " +
    "ويمكن لمحرك الأرصدة قراءته لاحقًا.",
  "ex.bal.not": "الرصيد بعد هذا الطلب غير محفوظ.",
  "ex.pay.title": "أثر الساعات بدون راتب على الراتب",
  "ex.pay.sum": "الراتب الأساسي الشهري على {div} يومًا هو أجر يوم؛ " +
    "وهذه الساعات هي النسبة نفسها من اليوم المعتاد.",
  "ex.pay.in.basic": "الراتب الأساسي الشهري",
  "ex.pay.in.div": "أيام المقسوم عليه",
  "ex.pay.from.rec": "سجل الموظف",
  "ex.pay.from.conv": "اصطلاح هذا العرض",
  "ex.pay.rule": "الساعات بدون راتب تخفض الراتب بنسبتها من أجر يوم. " +
    "المقسوم عليه اصطلاح الشركة هنا وليس بيانًا قانونيًا.",
  "ex.pay.step.day": "أجر يوم",
  "ex.pay.step.cut": "حصة هذه الساعات",
  "ex.pay.res": "الأثر على الراتب",
  "ex.pay.not": "دورة الرواتب تقرر متى وكيف يُخصم.",
  "unit.days": "{n} يوم",
};

export type Say = (key: WordKey, vars?: Record<string, string | number>)
  => string;

export function sayIn(lang: Lang): Say {
  const table: Record<string, string> = lang === "ar" ? AR : EN;
  return (key, vars = {}) => (table[key] ?? key).replace(/\{(\w+)\}/g,
    (all, n: string) => vars[n] === undefined ? all : String(vars[n]));
}

export const useWords = (): Say => sayIn(useLocale().lang);

/** "4h 30m" in the reader's language. */
export function timeText(say: Say, minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? say("time.h", { h }) : say("time.hm", { h, m });
}

/** Thousandths of a day as "0.5" or "0.19" (never more than 2 places). */
export const daysText = (milli: number): string =>
  String(Math.round(milli / 10) / 100);
