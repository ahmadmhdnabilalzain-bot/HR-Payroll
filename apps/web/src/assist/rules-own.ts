import type { Rule } from "./rule-types";

const ALL = ["employee", "manager", "hr", "gm", "it"] as const;
const PAYEES = ["employee", "manager", "hr", "gm"] as const;
const STAFF = ["employee", "manager"] as const;

/** The rules that read only the signed-in person's own records. */
export const OWN_RULES: readonly Rule[] = [
  { id: "own.leave-balance", scope: "own", who: ALL,
    text: ["Reads your annual leave balance from your own leave record " +
      "and states the days left after booked and waiting requests.",
    "تقرأ رصيد إجازتك السنوية من سجل إجازاتك وتذكر الأيام المتبقية " +
      "بعد الطلبات المحجوزة والمنتظرة."],
    reads: ["Your leave balance and your leave requests.",
      "رصيد إجازاتك وطلبات إجازتك."],
    examples: { en: ["What is my leave balance?",
      "How many days of leave do I have left?"],
    ar: ["ما هو رصيد إجازاتي؟", "كم يوما من الإجازة لدي؟"] },
    phrases: { en: ["leave balance", "leave left", "days of leave",
      "annual leave", "holiday balance", "holiday left", "leave days"],
    ar: ["رصيد اجاز", "اجازاتي المتبقيه", "كم يوم", "ايام الاجاز"] } },
  { id: "own.payslip-months", scope: "own", who: PAYEES,
    text: ["Lists the months you have a payslip for, each with a link " +
      "to open it. It shows no amounts.",
    "تعرض الأشهر التي لديك فيها قسيمة راتب مع رابط لفتح كل منها. " +
      "لا تعرض أي مبالغ."],
    reads: ["Your payslips.", "قسائم راتبك."],
    examples: { en: ["Which payslips can I open?",
      "Which payslip months are available?"],
    ar: ["ما هي قسائم راتبي المتاحة؟", "أي أشهر القسائم متاحة؟"] },
    phrases: { en: ["which payslips", "payslip months", "my payslips",
      "payslips available", "payslip history", "which months"],
    ar: ["قسائم راتبي", "اشهر القسائم", "اي قسائم"] } },
  { id: "own.payslip-net", scope: "own", who: PAYEES, pay: true,
    text: ["Reads the net pay on your latest paid payslip. The amount is " +
      "hidden when Hide amounts is on.",
    "تقرأ صافي الراتب في آخر قسيمة مدفوعة لك. يُخفى المبلغ عند " +
      "تفعيل إخفاء المبالغ."],
    reads: ["Your latest paid payslip.", "آخر قسيمة راتب مدفوعة لك."],
    examples: { en: ["What was my net pay last month?",
      "How much did I take home?"],
    ar: ["ما هو صافي راتبي؟", "كم استلمت من الراتب الشهر الماضي؟"] },
    phrases: { en: ["net pay", "take home", "my net", "last payslip",
      "how much was i paid", "my salary"],
    ar: ["صافي راتبي", "كم استلمت", "راتبي الصافي"] } },
  { id: "own.papers-expiring", scope: "own", who: ALL,
    text: ["Lists your own papers that end within 90 days, soonest " +
      "first, each linked to the paper.",
    "تعرض أوراقك التي تنتهي خلال 90 يوما، الأقرب أولا، وكل منها " +
      "برابط إلى الورقة."],
    reads: ["Your papers: visa, Emirates ID, passport, labour card.",
      "أوراقك: التأشيرة والهوية الإماراتية وجواز السفر وبطاقة العمل."],
    examples: { en: ["Which of my papers are expiring?",
      "When does my visa expire?"],
    ar: ["ما الأوراق التي ستنتهي قريبا؟", "متى تنتهي تأشيرتي؟"] },
    phrases: { en: ["expir", "my papers", "my visa", "my passport",
      "my emirates id"],
    ar: ["تنتهي", "ستنتهي", "اوراقي", "تاشيرتي"] } },
  { id: "own.requests-open", scope: "own", who: ALL,
    text: ["Lists your requests that are still waiting for someone, " +
      "with who has them and a link to each.",
    "تعرض طلباتك التي ما زالت بانتظار أحد، مع من يحملها ورابط لكل طلب."],
    reads: ["Your leave, letter, ticket, change and expense requests.",
      "طلبات إجازتك وخطاباتك وتذاكرك وتغييراتك ومصاريفك."],
    examples: { en: ["What requests of mine are still open?",
      "Which of my requests are waiting?"],
    ar: ["ما هي طلباتي المفتوحة؟", "هل لدي طلبات معلقة؟"] },
    phrases: { en: ["my requests", "open requests", "pending requests",
      "requests waiting", "requests of mine", "status of my request"],
    ar: ["طلباتي", "طلبات مفتوحه", "طلبات معلق"] } },
  { id: "own.expense-claims", scope: "own", who: STAFF,
    text: ["Lists the expense claims you made, with where each one " +
      "stands in the sign-off chain.",
    "تعرض مطالبات المصاريف التي قدمتها، مع موضع كل منها في سلسلة " +
      "التوقيع."],
    reads: ["Your expense claims.", "مطالبات مصاريفك."],
    examples: { en: ["What is the status of my expense claims?",
      "Do I have any open expense claims?"],
    ar: ["ما حالة المطالبات المالية الخاصة بي؟",
      "هل لدي مطالبات مفتوحة؟"] },
    phrases: { en: ["expense claim", "my claims", "claim status",
      "my expenses"],
    ar: ["مطالبات", "المطالبات", "مطالبتي", "مصاريفي"] } },
];
