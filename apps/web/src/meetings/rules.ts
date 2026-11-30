/**
 * The Meeting assistant's written rules (LEDGER 24dc), in the order
 * they are tried. Each one has an id (a task carries the id of the rule
 * that found it), a plain sentence in English and Arabic, and one
 * example line. "Rules used" shows this list as it stands; assistant.ts
 * follows it and does nothing else.
 */
export interface Rule {
  id: string;
  en: string;
  ar: string;
  example: string;
}

export const RULES: readonly Rule[] = [
  {
    id: "task-line",
    en: "A line that starts with a person's name (full or first name), "
      + "then a colon or dash, or after 'Action:' or 'AI:', is a task "
      + "for that person.",
    ar: "السطر الذي يبدأ باسم شخص (كاملاً أو الاسم الأول) ثم نقطتان أو "
      + "شرطة، أو بعد «Action:» أو «AI:»، مهمة لذلك الشخص.",
    example: "Khalid: check the cover plan",
  },
  {
    id: "task-modal",
    en: "A name followed by to, will, shall, needs to or agreed to and "
      + "an action is a task for that person.",
    ar: "الاسم متبوعاً بـ to أو will أو shall أو needs to أو agreed to "
      + "ثم فعل مهمة لذلك الشخص.",
    example: "Sara to send the offer by Sunday",
  },
  {
    id: "task-todo",
    en: "A line starting 'TODO:' with no name is a task with no owner. "
      + "The organiser picks the owner.",
    ar: "السطر الذي يبدأ بـ «TODO:» بلا اسم مهمة بلا مسؤول. يختار "
      + "المنظّم المسؤول.",
    example: "TODO: book the room for Thursday",
  },
  {
    id: "task-ar",
    en: "In Arabic, a name followed by 'ان يقوم', 'سوف' or 'سيقوم' and "
      + "an action is a task for that person.",
    ar: "بالعربية، الاسم متبوعاً بـ «ان يقوم» أو «سوف» أو «سيقوم» ثم "
      + "فعل مهمة لذلك الشخص.",
    example: "عمر سيقوم بتحديث الجدول قبل 2026-11-03",
  },
  {
    id: "due-date",
    en: "'by', 'before', 'due' or 'on' and a date sets the due date: "
      + "2026-11-03, 3 Nov, a weekday (the next one after today), "
      + "tomorrow, today, end of the week (Friday) or next week "
      + "(Monday). With no date, the organiser sets one. A past date "
      + "is kept as written.",
    ar: "«by» أو «before» أو «due» أو «on» (أو «قبل» و«بحلول») ثم تاريخ "
      + "يحدد موعد الاستحقاق: 2026-11-03 أو 3 Nov أو يوم من الأسبوع "
      + "(التالي بعد اليوم) أو غداً أو اليوم أو نهاية الأسبوع (الجمعة) "
      + "أو الأسبوع القادم (الاثنين). بلا تاريخ يحدده المنظّم. يبقى "
      + "التاريخ الماضي كما كُتب.",
    example: "Omar will update the roster by 3 Nov",
  },
  {
    id: "decision",
    en: "A line starting 'Decision:', 'Decided:', 'Agreed:', "
      + "'We agreed' or 'It was decided' (Arabic: 'قرار:') is a "
      + "decision.",
    ar: "السطر الذي يبدأ بـ «Decision:» أو «Decided:» أو «Agreed:» أو "
      + "«We agreed» أو «It was decided» (أو «قرار:») قرار.",
    example: "Decision: move the review to Sunday",
  },
  {
    id: "open",
    en: "A line starting 'Open:', 'Open point:', 'Question:', "
      + "'To discuss', 'Next time' or 'TBC', or ending with '?' "
      + "(Arabic: 'مفتوح:'), is an open point.",
    ar: "السطر الذي يبدأ بـ «Open:» أو «Open point:» أو «Question:» أو "
      + "«To discuss» أو «Next time» أو «TBC» أو ينتهي بـ «؟» أو «?» "
      + "(أو «مفتوح:») نقطة مفتوحة.",
    example: "Who covers the front desk on Thursday?",
  },
  {
    id: "summary",
    en: "The summary is the first three lines that are not tasks, "
      + "decisions or open points (or the first line if there are none), "
      + "each cut at 160 characters.",
    ar: "الملخص هو أول ثلاثة أسطر ليست مهاماً ولا قرارات ولا نقاطاً "
      + "مفتوحة (أو السطر الأول إن لم يوجد)، كل منها بحد أقصى 160 حرفاً.",
    example: "Weekly roster review with the floor leads",
  },
  {
    id: "limits",
    en: "Each line is used once, by the first rule that fits. Lines "
      + "under 3 characters are ignored. At most 40 tasks are proposed "
      + "and notes are read up to 8000 characters.",
    ar: "يُستخدم كل سطر مرة واحدة، بأول قاعدة تناسبه. تُتجاهل الأسطر "
      + "الأقصر من 3 أحرف. تُقترح 40 مهمة كحد أقصى وتُقرأ الملاحظات حتى "
      + "8000 حرف.",
    example: "Lines are numbered p1, p2 and so on, as typed",
  },
];

export const TASK_RULES: readonly string[] = [
  "task-line", "task-modal", "task-todo", "task-ar",
];
