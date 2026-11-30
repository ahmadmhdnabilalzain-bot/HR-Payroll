import type { Both, Rule } from "./rule-types";

const TEAM_CUE: Both = { en: ["team", "my people", "my staff",
  "direct reports", "reports to me"],
ar: ["فريقي", "فريق", "موظفي"] };
const COMPANY_CUE: Both = { en: ["company", "everyone", "all staff",
  "all employees", "whole", "team"],
ar: ["الشركه", "الجميع", "كل الموظفين", "فريق"] };

const LEAVE: Both = { en: ["who is on leave", "who is off",
  "who is away", "on leave this week", "off this week"],
ar: ["من في اجاز", "من غائب", "من هو في اجاز"] };
const PAPERS: Both = { en: ["expir", "visas", "passports"],
  ar: ["تنتهي", "ستنتهي", "تاشيرات"] };

/** The team's rules (managers) and the company's (HR, General manager). */
export const MORE_RULES: readonly Rule[] = [
  { id: "team.on-leave", scope: "team", who: ["manager"], cue: TEAM_CUE,
    text: ["Lists the people in your team with booked leave in the next " +
      "seven days, from the demo's today.",
    "تعرض أفراد فريقك الذين لديهم إجازة محجوزة خلال الأيام السبعة " +
      "القادمة، ابتداء من تاريخ اليوم في العرض."],
    reads: ["The leave of your direct reports.",
      "إجازات من يتبعون لك مباشرة."],
    examples: { en: ["Who is on leave this week?",
      "Who is away in my team?"],
    ar: ["من في إجازة هذا الأسبوع؟", "من غائب هذا الأسبوع؟"] },
    phrases: LEAVE },
  { id: "team.waiting-for-me", scope: "team", who: ["manager"],
    text: ["Lists leave requests from your team that wait for your " +
      "decision, each linked to the request.",
    "تعرض طلبات الإجازة من فريقك التي تنتظر قرارك، وكل منها برابط."],
    reads: ["Leave requests where you are the one who decides.",
      "طلبات الإجازة التي تقرر فيها أنت."],
    examples: { en: ["What is waiting for my decision?",
      "Which requests need my decision?"],
    ar: ["ما الذي ينتظر قراري؟", "ما الطلبات التي تحتاج قراري؟"] },
    phrases: { en: ["waiting for my", "waiting for me", "need my",
      "for my decision", "awaiting my", "to decide"],
    ar: ["ينتظر قراري", "تحتاج قراري", "بانتظار قراري"] } },
  { id: "team.papers-expiring", scope: "team", who: ["manager"],
    cue: TEAM_CUE,
    text: ["Lists papers of your team that end within 60 days, soonest " +
      "first. The paper numbers stay masked.",
    "تعرض أوراق فريقك التي تنتهي خلال 60 يوما، الأقرب أولا. تبقى " +
      "أرقام الأوراق مخفية."],
    reads: ["The expiry dates of your direct reports' papers.",
      "تواريخ انتهاء أوراق من يتبعون لك."],
    examples: { en: ["Which team papers are expiring?",
      "Whose visa expires in my team?"],
    ar: ["أي أوراق فريقي ستنتهي قريبا؟", "من ستنتهي تأشيرته في فريقي؟"] },
    phrases: PAPERS },
  { id: "company.on-leave", scope: "company", who: ["hr", "gm"],
    cue: COMPANY_CUE,
    text: ["Lists people in the company with booked leave in the next " +
      "seven days, from the demo's today.",
    "تعرض أفراد الشركة الذين لديهم إجازة محجوزة خلال الأيام السبعة " +
      "القادمة، ابتداء من تاريخ اليوم في العرض."],
    reads: ["Everyone's leave.", "إجازات الجميع."],
    examples: { en: ["Who is on leave this week?",
      "Who is away in the company?"],
    ar: ["من في إجازة هذا الأسبوع؟", "من غائب هذا الأسبوع في الشركة؟"] },
    phrases: LEAVE },
  { id: "company.headcount", scope: "company", who: ["hr", "gm"],
    text: ["States how many people are employed on the demo's today, " +
      "from the people record.",
    "تذكر عدد العاملين في تاريخ اليوم في العرض، من سجل الموظفين."],
    reads: ["The people record.", "سجل الموظفين."],
    examples: { en: ["What is our headcount?",
      "How many people work here?"],
    ar: ["كم عدد الموظفين؟", "كم موظفا لدينا؟"] },
    phrases: { en: ["headcount", "how many people", "how many staff",
      "how many employees", "number of employees"],
    ar: ["عدد الموظفين", "كم موظف"] } },
  { id: "company.papers-expiring", scope: "company", who: ["hr", "gm"],
    cue: COMPANY_CUE,
    text: ["Lists papers across the company that end within 30 days, " +
      "soonest first. The paper numbers stay masked.",
    "تعرض أوراق الشركة التي تنتهي خلال 30 يوما، الأقرب أولا. تبقى " +
      "أرقام الأوراق مخفية."],
    reads: ["The company's one expiry feed.", "سجل الانتهاء الموحد للشركة."],
    examples: { en: ["Which company papers are expiring?",
      "Whose visa expires across the company?"],
    ar: ["أي أوراق الشركة ستنتهي قريبا؟", "من ستنتهي تأشيرته في الشركة؟"] },
    phrases: PAPERS },
  { id: "company.net-pay", scope: "company", who: ["hr", "gm"], pay: true,
    cue: { en: ["company", "everyone", "total", "run", "payroll"],
      ar: ["الشركه", "الجميع", "اجمالي", "الرواتب"] },
    text: ["Reads the net total of the current pay run. The amount is " +
      "hidden when Hide amounts is on.",
    "تقرأ صافي إجمالي كشف الرواتب الحالي. يُخفى المبلغ عند تفعيل " +
      "إخفاء المبالغ."],
    reads: ["The current pay run.", "كشف الرواتب الحالي."],
    examples: { en: ["What is the total net pay for this month's run?",
      "How much is the payroll total?"],
    ar: ["ما هو صافي الرواتب هذا الشهر؟", "كم إجمالي الرواتب؟"] },
    phrases: { en: ["net pay", "net total", "payroll total",
      "pay run total", "total payroll", "payroll cost"],
    ar: ["صافي الرواتب", "اجمالي الرواتب", "كشف الرواتب"] } },
  { id: "finder.report", scope: "finder", who: ["hr", "gm"],
    text: ["Hands your words to the report finder, which matches them to " +
      "a report by its own documented phrases and opens it.",
    "تمرر كلماتك إلى باحث التقارير الذي يطابقها مع تقرير بعباراته " +
      "الموثقة ويفتحه."],
    reads: ["The list of reports your role may open.",
      "قائمة التقارير التي يحق لدورك فتحها."],
    examples: { en: ["Show me the variance report for September",
      "Overtime this month"],
    ar: ["أريد تقرير الفروقات", "أرني تقرير العمل الإضافي"] },
    phrases: { en: ["report", "variance", "overtime", "budget",
      "forecast", "trend", "anomal"],
    ar: ["تقرير", "التقارير"] } },
];
