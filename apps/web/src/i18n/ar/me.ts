// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { me as en } from "../en/me";
import type { ArOf } from "../types";

export const me: ArOf<typeof en> = {
  payslipsTitle: "قسائم راتبي",
  payslipsLede: "كل شهر دُفع هذا العام. أكتوبر يفتح القسيمة كاملة.",
  payslipsEmpty: "لا قسائم بعد. تظهر أول قسيمة هنا بعد يوم الدفع.",
  colMonth: "الشهر",
  colNet: "الصافي",
  colStatus: "الحالة",
  paid: "مدفوع",
  thisMonth: "تاريخ الدفع المخطط {date}",
  held: "محتجز: بيانات البنك",
  documentsTitle: "مستنداتي",
  documentsLede: "مستنداتك المسجلة وتواريخ انتهائها.",
  documentsEmpty: "لا مستندات مسجلة. تضيفها الموارد البشرية عند التعيين.",
  colDocument: "المستند",
  colNumber: "الرقم",
  colExpires: "ينتهي",
  docCheck: "تحقق",
  docValid: "ساري",
  daysLeft: { zero: "اليوم", one: "بعد يوم واحد", two: "بعد يومين",
    few: "بعد {count} أيام", many: "بعد {count} يومًا",
    other: "بعد {count} يوم" },
  sentPapers: "أرسلت المستندات إلى الموارد البشرية",
  sentToast: "تم التعليم كمُرسل إلى الموارد البشرية",
  sentDone: "أُرسلت إلى الموارد البشرية. ستحدّث السجل.",
  leaveTitle: "إجازاتي",
  leaveLede: "رصيدك، وطلب الإجازة بخطوات قليلة.",
  requestsTitle: "طلباتي",
  requestsLede: "كل ما طلبته وأين وصل.",
  profileTitle: "ملفي",
  tabDetails: "التفاصيل",
  tabPay: "الراتب",
  number: "الرقم الوظيفي",
  job: "الوظيفة",
  department: "القسم",
  branch: "الفرع",
  email: "البريد الإلكتروني",
  emiratesId: "الهوية الإماراتية",
  nationality: "الجنسية",
  approver: "تذهب طلباتك إلى",
  joined: "تاريخ الالتحاق",
  leaveLeft: "رصيد الإجازة السنوية",
  documents: "المستندات",
  iban: "الحساب البنكي",
  noIban: "لا حساب مسجل. اطلب من الموارد البشرية إضافته قبل يوم الدفع.",
  openPayslip: "فتح قسيمة أكتوبر",
  upcoming: "المحجوزة والمنتظرة",
};

declare module "../types" {
  interface ArCatalogParts { me: typeof me }
}
