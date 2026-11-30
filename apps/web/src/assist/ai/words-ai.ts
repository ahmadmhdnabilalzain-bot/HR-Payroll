// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import type { Pair } from "../rule-types";

/**
 * The words of the Assistant's 'Rules used' drawer, the guard cards and
 * the per-company switch. Merged into the Assistant's WORDS (words.ts),
 * so one test covers both languages and the placeholders.
 */
export const WORDS_AI = {
  "ai.demo": ["Demo model: answers come from documented rules, not from " +
    "an outside service.",
  "النموذج التجريبي: تأتي الأجوبة من قواعد موثقة، لا من خدمة خارجية."],
  "ai.rulesUsed": ["Rules used", "القواعد المستخدمة"],
  "ai.lede": ["What answered, which rule, and which checks ran first.",
    "من أجاب، وبأي قاعدة، وأي فحوص جرت أولا."],
  "ai.by.head": ["Answered by", "أجاب عنه"],
  "ai.by.text": ["Answers from the documented rules on this device. No " +
    "outside service is called and nothing leaves your browser.",
  "تأتي الأجوبة من القواعد الموثقة على هذا الجهاز. لا تُستدعى أي خدمة " +
    "خارجية ولا يغادر شيء متصفحك."],
  "ai.path.head": ["Path", "المسار"],
  "ai.path.rules": ["Documented rule matched", "طابقت قاعدة موثقة"],
  "ai.path.denied": ["Not allowed for this seat",
    "غير مسموح لهذا المقعد"],
  "ai.path.none": ["No rule matched", "لا توجد قاعدة مطابقة"],
  "ai.path.guard": ["Stopped before answering", "أُوقف قبل الجواب"],
  "ai.g.head": ["Guards applied", "الضوابط المطبقة"],
  "ai.g.seat": ["Seat checked: {seat}.", "المقعد المفحوص: {seat}."],
  "ai.g.on": ["Company switch: on.", "مفتاح الشركة: يعمل."],
  "ai.g.off": ["Company switch: off.", "مفتاح الشركة: متوقف."],
  "ai.g.removed": ["Identifiers removed from your question: {count}.",
    "المعرّفات المحذوفة من سؤالك: {count}."],
  "ai.g.maskedYes": ["Amounts masked: yes.", "إخفاء المبالغ: نعم."],
  "ai.g.maskedNo": ["Amounts masked: no.", "إخفاء المبالغ: لا."],
  "ai.g.pay": ["IT sees no pay: pay answers are never given to this seat.",
    "مدير تقنية المعلومات لا يرى الرواتب: لا تُعطى أجوبة الرواتب لهذا " +
      "المقعد."],
  "ai.guard.switched-off": ["The Assistant is switched off for this " +
    "company, so your question was stopped before any answer was made.",
  "المساعد متوقف لهذه الشركة، لذلك أُوقف سؤالك قبل إعطاء أي جواب."],
  "ai.guard.empty": ["There was no question to answer. Type your words " +
    "and ask again.", "لا يوجد سؤال للإجابة عنه. اكتب كلماتك واسأل من " +
    "جديد."],
  "ai.guard.too-long": ["That question is too long. Shorten it and ask " +
    "again.", "هذا السؤال طويل جدا. اختصره واسأل من جديد."],
  "ai.guard.unknown-provider": ["The answering source named in the " +
    "setting is not available here, so nothing was answered.",
  "مصدر الأجوبة المذكور في الإعداد غير متاح هنا، لذلك لم يُعطَ جواب."],
  "ai.guard.provider-failed": ["The answer could not be made this " +
    "time. Nothing was lost; please ask again.",
  "تعذّر إعداد الجواب هذه المرة. لم يضِع شيء؛ يرجى السؤال من جديد."],
  "ai.guard.open": ["Open the Rules page", "افتح صفحة القواعد"],
  "ai.sw.head": ["Assistant on for this company",
    "المساعد يعمل لهذه الشركة"],
  "ai.sw.note": ["It can be switched off at any time. Switching it off " +
    "stops every question before any answer is made.",
  "يمكن إيقافه في أي وقت. إيقافه يوقف كل سؤال قبل إعطاء أي جواب."],
  "ai.sw.on": ["On", "يعمل"],
  "ai.sw.off": ["Off", "متوقف"],
  "ai.sw.read": ["The Assistant is {state} for this company. HR and the " +
    "General manager can change this.",
  "المساعد {state} لهذه الشركة. يمكن للموارد البشرية والمدير العام " +
    "تغيير ذلك."],
  "ai.sw.stateOn": ["on", "يعمل"],
  "ai.sw.stateOff": ["off", "متوقف"],
} as const satisfies Record<string, Pair>;
