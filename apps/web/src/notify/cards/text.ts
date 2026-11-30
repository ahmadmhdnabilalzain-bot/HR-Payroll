import { useLocale } from "../../i18n/LocaleProvider";

/** Strings of the chat cards pages, both languages, same placeholders. */
const S = {
  title: ["Chat cards", "بطاقات الدردشة"],
  lede: [
    "Announce decisions in your team's chat tool. Each card has two " +
    "buttons, Sign off and Decline. A button only opens the decision in " +
    "this app: the person signs in and confirms there, so a bare click " +
    "never signs off.",
    "أعلن القرارات في أداة الدردشة لدى فريقك. لكل بطاقة زران: توقيع " +
    "ورفض. الزر يفتح القرار في هذا التطبيق فقط: يسجّل الشخص الدخول " +
    "ويؤكد هناك، فلا يوقّع نقرة وحدها."],
  demoNote: [
    "This is a demo webhook. Nothing is posted to a real Teams or Slack " +
    "workspace, and no link or key is ever stored: only a name.",
    "هذا ويب هوك تجريبي. لا يُنشر شيء في مساحة عمل حقيقية على تيمز أو " +
    "سلاك، ولا يُحفظ رابط أو مفتاح: الاسم فقط."],
  readOnly: ["You can read this; HR and the General manager change it.",
    "يمكنك القراءة؛ الموارد البشرية والمدير العام يعدّلان."],
  outside: ["This page is not open to your role.",
    "هذه الصفحة غير متاحة لدورك."],
  setting: ["Setting", "الإعداد"],
  on: ["Post decisions to chat (off by default)",
    "نشر القرارات في الدردشة (متوقف افتراضيًا)"],
  tool: ["Chat tool", "أداة الدردشة"],
  teams: ["Microsoft Teams", "مايكروسوفت تيمز"],
  slack: ["Slack", "سلاك"],
  target: ["Channel name", "اسم القناة"],
  targetHelp: [
    "A name such as finance-team. Never a link or a key. A name that " +
    "starts with unreachable- fails, to show what a failure looks like.",
    "اسم مثل finance-team. ليس رابطًا ولا مفتاحًا. الاسم الذي يبدأ " +
    "بـ unreachable- يفشل، لتوضيح شكل الفشل."],
  saveTarget: ["Save the name", "حفظ الاسم"],
  kinds: ["Decisions posted", "القرارات المنشورة"],
  kLeave: ["Leave", "إجازة"], kExpense: ["Expense", "مصروف"],
  kPayRun: ["Pay run", "مسيّر الرواتب"], kHiring: ["Hiring", "توظيف"],
  kDocument: ["Document", "مستند"],
  previewTitle: ["Preview: nothing is posted", "معاينة: لا يُنشر شيء"],
  previewWith: ["Preview with", "معاينة مع"],
  sample: ["Sample decision", "قرار نموذجي"],
  showJson: ["Show the JSON", "عرض JSON"],
  hideJson: ["Hide the JSON", "إخفاء JSON"],
  demoSignOff: ["Demo: press Sign off", "تجربة: اضغط توقيع"],
  demoNote2: [
    "The demo button opens the decision page. It does not sign off.",
    "زر التجربة يفتح صفحة القرار. ولا يوقّع."],
  noDecision: ["No decision is waiting, so the demo button is off.",
    "لا يوجد قرار بانتظارك، لذا زر التجربة متوقف."],
  postTest: ["Post a test card to the demo webhook",
    "نشر بطاقة تجريبية على الويب هوك التجريبي"],
  switchOn: ["Switch the setting on to post.",
    "فعّل الإعداد لتتمكن من النشر."],
  waiting: ["Decisions waiting", "قرارات بانتظارك"],
  postChat: ["Post to chat", "نشر في الدردشة"],
  kindOff: ["Not selected above", "غير محدد أعلاه"],
  notOffered: ["No card for this kind", "لا توجد بطاقة لهذا النوع"],
  noneWaiting: ["Nothing is waiting for a decision.",
    "لا شيء بانتظار قرار."],
  log: ["Post log", "سجل النشر"],
  logEmpty: ["Nothing posted yet.", "لم يُنشر شيء بعد."],
  cRef: ["Reference", "المرجع"], cWhat: ["Card", "البطاقة"],
  cTool: ["Tool", "الأداة"], cTarget: ["Channel", "القناة"],
  cState: ["State", "الحالة"], cWhen: ["Day", "اليوم"],
  test: ["Test card", "بطاقة تجريبية"],
  delivered: ["Delivered", "تم التسليم"],
  failed: ["Failed", "فشل"], queued: ["Queued", "في الانتظار"],
  "demo-delivered": ["Delivered to the demo webhook.",
    "سُلّمت إلى الويب هوك التجريبي."],
  "demo-unreachable": ["The demo channel is unreachable.",
    "القناة التجريبية غير متاحة."],
  "target-empty": ["Type a channel name.", "اكتب اسم القناة."],
  "target-secret": [
    "That looks like a link or a key. Type a plain name such as " +
    "finance-team.",
    "يبدو هذا رابطًا أو مفتاحًا. اكتب اسمًا بسيطًا مثل finance-team."],
  "target-name": [
    "Use 2 to 40 letters, digits, hyphens or underscores.",
    "استخدم من 2 إلى 40 حرفًا أو رقمًا أو شرطة."],
  toastSaved: ["Chat cards setting saved.", "تم حفظ إعداد بطاقات الدردشة."],
  toastPosted: ["Card {ref}: {state}.", "البطاقة {ref}: {state}."],
  mockLabel: ["Card as it looks in {tool}", "شكل البطاقة في {tool}"],
} as const;

export type TextKey = keyof typeof S;

export function useT(): (k: TextKey, v?: Record<string, string>) => string {
  const { lang } = useLocale();
  return (k, v) => {
    let s: string = S[k][lang === "ar" ? 1 : 0];
    for (const [a, b] of Object.entries(v ?? {})) s = s.replace(`{${a}}`, b);
    return s;
  };
}

export const hasText = (k: string): k is TextKey => k in S;
