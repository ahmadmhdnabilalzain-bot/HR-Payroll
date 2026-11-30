// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { WHY_WORDS } from "./why-words";

/**
 * The messaging channel's words, English and Arabic together. A test
 * holds that every key has both, that the placeholders agree, and that
 * no English text names a vendor or makes a compliance claim. The
 * product says "messaging app" and never the name of one.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  ...WHY_WORDS,
  // The channel, said plainly.
  "c.demo": ["Demo channel: nothing is sent to anyone",
    "قناة تجريبية: لا يُرسل شيء إلى أحد"],
  "c.demoHelp": ["The Demo channel shows what a message would look like " +
    "and where it would stand. No phone is reached and no company is " +
    "contacted. Phone numbers must be demo numbers.",
  "تعرض القناة التجريبية شكل الرسالة وحالتها. لا يُتصل بأي هاتف ولا بأي " +
    "جهة. يجب أن تكون الأرقام أرقامًا تجريبية."],
  "c.app": ["Messaging app (not connected)",
    "تطبيق مراسلة (غير موصول)"],
  "c.appHelp": ["A real messaging app is not connected. Choosing it makes " +
    "every message stop with a clear reason until a connection is " +
    "built.", "تطبيق المراسلة الحقيقي غير موصول. اختياره يوقف كل رسالة " +
    "مع سبب واضح إلى أن يُبنى الربط."],
  // Setup page.
  "s.title": ["Messaging channel", "قناة المراسلة"],
  "s.lede": ["Send payroll notices and a locked payslip link to a " +
    "phone, only to people who turned it on for themselves.",
  "أرسل إشعارات الرواتب ورابط كشف راتب مقفل إلى هاتف، لمن فعّل ذلك " +
    "بنفسه فقط."],
  "s.channel": ["Channel", "القناة"],
  "s.notices": ["Notice types", "أنواع الإشعارات"],
  "s.noticesHelp": ["A notice goes out only when its type is on here and " +
    "the person has turned notices on. Messages never carry an amount.",
  "لا يخرج إشعار إلا إذا كان نوعه مفعّلًا هنا وكان الشخص قد فعّل " +
    "الإشعارات. لا تحمل الرسائل أي مبلغ."],
  "s.save": ["Save notices", "حفظ الإشعارات"],
  "s.saved": ["Messaging channel saved.", "تم حفظ قناة المراسلة."],
  "s.sample": ["Send a test notice", "أرسل إشعارًا تجريبيًا"],
  "s.sampleHelp": ["Pick someone who turned notices on and a kind. The " +
    "message is queued in the delivery log. Nothing is sent to anyone.",
  "اختر شخصًا فعّل الإشعارات ونوعًا. تُوضع الرسالة في قائمة الانتظار " +
    "بسجل التسليم. لا يُرسل شيء إلى أحد."],
  "s.to": ["To", "إلى"],
  "s.kind": ["Kind", "النوع"],
  "s.send": ["Send test notice", "أرسل الإشعار التجريبي"],
  "s.sent": ["Queued {ref} for {name}. Nothing was sent to anyone.",
    "وُضعت {ref} في الانتظار إلى {name}. لم يُرسل شيء إلى أحد."],
  "s.nobody": ["Nobody has turned notices on yet. Each person does it on " +
    "their own page, Message notices.",
  "لم يفعّل أحد الإشعارات بعد. يفعّلها كل شخص من صفحته، إشعارات الرسائل."],
  "s.payslips": ["Queue payslip notices for {month}",
    "ضع إشعارات كشف الراتب لشهر {month} في الانتظار"],
  "s.payslipsDone": ["{n} payslip notices queued.",
    "وُضع {n} من إشعارات كشف الراتب في الانتظار."],
  "s.payslipsOff": ["Payslip notices are off above.",
    "إشعارات كشف الراتب متوقفة أعلاه."],
  "s.openLog": ["Open the delivery log", "افتح سجل التسليم"],
  "s.hrCannot": ["HR cannot turn a phone on for anyone. Each person " +
    "does it themselves, and can turn it off at any time.",
  "لا يستطيع قسم الموارد البشرية تفعيل هاتف أحد. يفعّله كل شخص بنفسه " +
    "ويستطيع إيقافه في أي وقت."],
  // Kinds.
  "k.payslip-ready": ["Payslip ready", "كشف الراتب جاهز"],
  "k.pay-paid": ["Salaries sent for payment", "الرواتب أُرسلت للدفع"],
  "k.leave-booked": ["Leave booked", "تم تسجيل الإجازة"],
  "k.leave-declined": ["Leave declined", "تم رفض الإجازة"],
  "k.decision-request": ["Decision request", "طلب قرار"],
  "k.test-notice": ["Test notice", "إشعار تجريبي"],
  // My page.
  "m.title": ["Message notices", "إشعارات الرسائل"],
  "m.lede": ["Get payroll notices and a locked payslip link on your own " +
    "phone. It is your choice: only you can turn it on, and you can turn " +
    "it off at any time.",
  "احصل على إشعارات الرواتب ورابط كشف راتب مقفل على هاتفك. القرار لك: " +
    "أنت وحدك من يفعّل ذلك، ويمكنك إيقافه في أي وقت."],
  "m.status": ["Status", "الحالة"],
  "m.st.none": ["Off. You have not turned it on.",
    "متوقف. لم تفعّله."],
  "m.st.pending": ["Waiting for your confirmation",
    "بانتظار تأكيدك"],
  "m.st.on": ["On", "مفعّل"],
  "m.st.off": ["Off. You turned it off.", "متوقف. أوقفته بنفسك."],
  "m.phone": ["Your phone number", "رقم هاتفك"],
  "m.phoneHelp": ["Demo numbers only: +971 50 000 0000 to +971 50 000 " +
    "9999.", "أرقام تجريبية فقط: من 0000 000 50 971+ إلى 9999 000 50 971+."],
  "m.consent": ["I agree to receive payroll notices and payslip links on " +
    "this phone. I can turn this off at any time.",
  "أوافق على تلقي إشعارات الرواتب وروابط كشوف الراتب على هذا الهاتف. " +
    "يمكنني إيقاف ذلك في أي وقت."],
  "m.turnOn": ["Turn on", "تفعيل"],
  "m.confirmTitle": ["Confirm it is your phone",
    "أكّد أن الهاتف هاتفك"],
  "m.confirmHelp": ["In a live setup a code would be sent to the phone. " +
    "In the demo nothing is sent, so type the last four digits of the " +
    "number you gave.",
  "في الاستخدام الفعلي يُرسل رمز إلى الهاتف. في العرض لا يُرسل شيء، " +
    "لذا اكتب آخر أربعة أرقام من الرقم الذي أدخلته."],
  "m.last4": ["Last four digits", "آخر أربعة أرقام"],
  "m.confirm": ["Confirm and turn on", "أكّد وفعّل"],
  "m.turnOff": ["Turn off", "إيقاف"],
  "m.done": ["Notices are on for the phone ending {last4}.",
    "الإشعارات مفعّلة للهاتف المنتهي بـ {last4}."],
  "m.off": ["Notices are off.", "الإشعارات متوقفة."],
  "m.onlyYou": ["Only you can turn this on. HR cannot do it for you.",
    "أنت وحدك من يفعّل ذلك. لا يستطيع قسم الموارد البشرية فعل ذلك عنك."],
  "m.record": ["Your consent record", "سجل موافقتك"],
  "m.recordText": ["Consent {version}, {state} since {when}.",
    "الموافقة {version}، الحالة {state} منذ {when}."],
  "m.channelOff": ["The channel is not the Demo channel, so notices " +
    "cannot be turned on.",
  "القناة ليست القناة التجريبية، لذا لا يمكن تفعيل الإشعارات."],
  // The bot.
  "b.title": ["Payslip bot (demo)", "روبوت كشف الراتب (تجريبي)"],
  "b.lede": ["Ask for your payslip and see the message as it would " +
    "arrive on your phone.",
  "اطلب كشف راتبك وشاهد الرسالة كما ستصل إلى هاتفك."],
  "b.preview": ["How it would arrive", "كيف ستصل"],
  "b.ask": ["Ask for my payslip", "اطلب كشف راتبي"],
  "b.askNeedsOn": ["Turn notices on first to ask the bot.",
    "فعّل الإشعارات أولًا لتسأل الروبوت."],
  "b.you": ["You", "أنت"],
  "b.bot": ["Payslip bot", "روبوت كشف الراتب"],
  "b.say": ["payslip", "كشف الراتب"],
  "b.file": ["File", "الملف"],
  "b.fileHelp": ["A demo file name. It is not a web address and opens " +
    "nothing.", "اسم ملف تجريبي. ليس عنوان ويب ولا يفتح شيئًا."],
  "b.pwTitle": ["The file's password", "كلمة مرور الملف"],
  "b.pwText": ["The password is not shown here and is not kept in any " +
    "log. You work it out yourself: {rule}",
  "كلمة المرور لا تظهر هنا ولا تُحفظ في أي سجل. تستنتجها بنفسك: {rule}"],
  "b.noAmount": ["The message never carries an amount.",
    "لا تحمل الرسالة أي مبلغ."],
  "b.queued": ["Queued as {ref}.", "وُضعت في الانتظار برقم {ref}."],
  // The delivery log.
  "l.title": ["Delivery log", "سجل التسليم"],
  "l.lede": ["Who was sent what kind of message, and where it stands. " +
    "The log holds no payslip, no amount and no password.",
  "لمن أُرسلت أي رسالة وأين وصلت. لا يحتوي السجل على كشف راتب أو مبلغ " +
    "أو كلمة مرور."],
  "l.read": ["Read delivery status", "اقرأ حالة التسليم"],
  "l.readDone": ["Read the status of {n} deliveries.",
    "تمت قراءة حالة {n} من عمليات التسليم."],
  "l.none": ["No message has been sent.", "لم تُرسل أي رسالة."],
  "l.col.when": ["When", "متى"],
  "l.col.who": ["For", "إلى"],
  "l.col.kind": ["Kind", "النوع"],
  "l.col.status": ["Status", "الحالة"],
  "l.col.ref": ["Reference", "المرجع"],
  "l.col.phone": ["Phone ends", "ينتهي الهاتف بـ"],
  "l.col.why": ["Why", "لماذا"],
  "l.st.queued": ["Queued", "في الانتظار"],
  "l.st.delivered": ["Delivered", "تم التسليم"],
  "l.st.failed": ["Failed", "فشل"],
  "l.r.demo-unreachable": ["The demo's rule: this number cannot be " +
    "reached.", "قاعدة العرض: لا يمكن الوصول إلى هذا الرقم."],
  "l.r.not-connected": ["The messaging app is not connected.",
    "تطبيق المراسلة غير موصول."],
  "l.why": ["Why this status", "لماذا هذه الحالة"],
  "l.whyTitle": ["Why {ref} is {state}", "لماذا {ref} في حالة {state}"],
  "l.whyQueued": ["It was queued and nobody has read its status yet. " +
    "Press Read delivery status.",
  "وُضعت في الانتظار ولم يقرأ أحد حالتها بعد. اضغط اقرأ حالة التسليم."],
  "l.whyDelivered": ["The Demo channel delivers every message to a demo " +
    "number, except the numbers its rule lists. Nothing reached a phone.",
  "تسلّم القناة التجريبية كل رسالة إلى رقم تجريبي ما عدا الأرقام التي " +
    "تذكرها قاعدتها. لم يصل شيء إلى أي هاتف."],
  "l.whyFailed": ["The channel stopped it with a reason code. Nothing " +
    "was sent, and the person is not charged or marked in any way.",
  "أوقفتها القناة مع رمز سبب. لم يُرسل شيء، ولا يترتب على الشخص أي شيء."],
  "l.whoKind": ["{kind} for {name}", "{kind} إلى {name}"],
  "l.noPay": ["This page shows no pay. Hide amounts changes nothing here.",
    "لا تعرض هذه الصفحة أي راتب. إخفاء المبالغ لا يغيّر شيئًا هنا."],
  "l.consents": ["Consent record", "سجل الموافقات"],
  "l.consentsHelp": ["Who turned notices on or off for their own phone, " +
    "and when. HR can read it and cannot change it.",
  "من فعّل الإشعارات أو أوقفها لهاتفه ومتى. يقرؤه قسم الموارد البشرية " +
    "ولا يغيّره."],
  "l.noConsents": ["Nobody has started.", "لم يبدأ أحد."],
  "l.cs.pending": ["Waiting for confirmation", "بانتظار التأكيد"],
  "l.cs.on": ["On", "مفعّل"],
  "l.cs.off": ["Off", "متوقف"],
  "l.cs.none": ["Not started", "لم يبدأ"],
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
