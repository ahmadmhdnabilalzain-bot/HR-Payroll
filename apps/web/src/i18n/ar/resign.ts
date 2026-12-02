// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { resign as en } from "../en/resign";
import type { ArOf, ArPlural } from "../types";

const all = (s: string): ArPlural =>
  ({ zero: s, one: s, two: s, few: s, many: s, other: s });

export const resign: ArOf<typeof en> = {
  listTitle: "الاستقالات",
  listLede: "الاستقالات المرسلة، والتي تنتظر قرارًا، والمسجلة.",
  segAll: "الكل",
  segMine: "بانتظاري",
  segRecord: "مسجلة",
  colPerson: "الشخص",
  colSent: "تاريخ الإرسال",
  colStatus: "الحالة",
  empty: "لا استقالات للعرض. يمكن لأي موظف في قائمة الموظفين إرسال استقالة.",
  start: "قدّم استقالتك",
  groupTitle: "مغادرة الشركة",
  cardName: "الاستقالة",
  cardText: "قدّم الإنذار وأرسل خطاب استقالتك.",
  cardRoute: "يوقّع مديرك أولًا، ثم تقبلها الموارد البشرية.",
  formTitle: "تقديم الاستقالة",
  formLede: "يُحسب آخر يوم عمل من مدة الإنذار. خطابك جاهز: اقرأه وعدّل " +
    "صياغته إن شئت ثم أرسله.",
  noticeTitle: "إنذارك",
  noticePeriod: "مدة الإنذار",
  days: { ...all("{count} يوم"), one: "يوم واحد", two: "يومان",
    few: "{count} أيام", many: "{count} يومًا" },
  lastDay: "آخر يوم عمل",
  lastDayOn: "آخر يوم عمل {day}",
  payBy: "موعد استحقاق المستحقات النهائية",
  noticeSource: "من عقدك ({days} يومًا) وقواعد الإنذار في الإعدادات. " +
    "يبدأ الإنذار من اليوم التالي لإرساله.",
  noticeNoRecord: "سجلك جديد، فلم يُدرج إنذار عقدك بعد. اطلب من الموارد " +
    "البشرية تسجيل استقالتك.",
  noticeProbation: "ما زلت في فترة التجربة، والإنذار فيها مختلف. اطلب من " +
    "الموارد البشرية تسجيل استقالتك.",
  noticeRule: "تعذّر حساب الإنذار. اطلب من الموارد البشرية تسجيل استقالتك.",
  noticeLine: "إنذار {days} يومًا، من {from} إلى {to}",
  reasonLabel: "السبب (اختياري)",
  reasonHelp: "سطر واحد لمديرك وللموارد البشرية.",
  letterTitle: "خطابك",
  letterLabel: "نص الخطاب",
  letterPrepared: "صياغة جاهزة. اضغط تعديل لتغييرها.",
  letterEdited: "غيّرت الصياغة الجاهزة. هذا النص هو ما يُرسل ويُطبع.",
  edit: "تعديل",
  doneEditing: "تم التعديل",
  reset: "إعادة إلى النموذج",
  letterReason: "سبب استقالتي: {reason}",
  letterBody: "{date}\n\n{to}\n{toRole}\n{company}\n\nاستقالة\n\n" +
    "السيد/السيدة {to}،\n\nأتقدم باستقالتي من وظيفتي {role} في " +
    "{company}، وأقدّم الإنذار اليوم {date}.\n\nمدة الإنذار في عقدي " +
    "{days} يومًا، وبذلك يكون آخر يوم عمل لي {lastDay}.\n\n" +
    "{reasonLine}سأسلّم أعمالي وأعيد ممتلكات الشركة قبل ذلك. أشكركم " +
    "على الفترة التي قضيتها هنا.\n\nمع خالص التحية،\n\n{name}\n{role}\n" +
    "الرقم الوظيفي {number}",
  whoSigns: "من يوقّع",
  routeLine: "يوقّع {first} أولًا، ثم يقبلها {last}.",
  routeOne: "يقرر {name}.",
  send: "أرسل الاستقالة",
  confirmTitle: "إرسال الاستقالة؟",
  confirmBody: "آخر يوم عمل لك هو {day}. يقرر {first} أولًا. يمكنك سحبها " +
    "ما دام لم يقرر فيها أحد.",
  confirmYes: "أرسل الاستقالة",
  confirmNo: "متابعة التعديل",
  sentToast: "أُرسلت الاستقالة. آخر يوم عمل لك هو {day}.",
  openRecord: "افتح الاستقالة",
  recordTitle: "استقالة {name}",
  notFound: "هذه الاستقالة غير موجودة، أو لا يحق لك فتحها.",
  tabLetter: "الخطاب",
  sentBy: "أرسلها {name}",
  markBy: "{word}: {name}",
  signedOff: "وُقّعت",
  declined: "مرفوضة",
  withdrawn: "مسحوبة",
  waitingNow: "بانتظاره الآن",
  stepSignOff: "يوقّع",
  stepAccept: "يقبل",
  nextLine: "بانتظار {name}.",
  noReason: "لم يُذكر",
  recordedBy: "سجّلها",
  accept: "قبول",
  signOff: "توقيع",
  decline: "رفض",
  declineTitle: "ارفض الاستقالة",
  withdraw: "سحب",
  acceptedToast: "قُبلت: استقالة {name}",
  signedToast: "وُقّعت: استقالة {name}",
  declinedToast: "رُفضت: استقالة {name}",
  withdrawnToast: "سُحبت الاستقالة",
  stWaiting: "بانتظار {name}",
  stAccepted: "مقبولة",
  // NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed.
  settleWhenAccept: "تُحسب التسوية النهائية بعد أن يقبل {who} الاستقالة.",
  settleWhenSignOff: "تُحسب التسوية النهائية بعد أن يوقّع {who} على الاستقالة.",
  roleHr: "الموارد البشرية",
  roleGm: "المدير العام",
  estimateLabel: "تقدير، وليس نهائيًا",
  stDeclined: "رفضها {name}",
  stWithdrawn: "مسحوبة",
  step: "الخطوة {n} من {of}",
  sent: "أُرسلت",
  itemLabel: "استقالة",
  itemTitle: "استقالة {name}",
  itemWhat: "{name}، {job}، يستقيل. آخر يوم عمل هو {day}، بعد إنذار " +
    "مدته {days} يومًا.",
  itemWhy: "تنتظر قرارًا: {step}، {name}.",
  fixTitle: "قرّر فيها",
  fixDone: "أين وصلت",
  howRead: "افتح الاستقالة واقرأ الخطاب.",
  howDecide: "اضغط {word}، أو رفض.",
  howNothing: "لا شيء آخر يلزم هنا.",
  taskSignOff: "وقّع: استقالة {name}",
  taskAccept: "اقبل: استقالة {name}",
  taskDetail: "آخر يوم عمل {day} · الخطوة {step}",
  noteWaiting: "استقالة {name} بانتظارك",
  noteWaitingBody: "آخر يوم عمل {day}.",
  noteWithdrawn: "سحب {name} استقالته",
  noteDeclined: "رفض {name} استقالتك",
  noteSigned: "وقّع {name} على استقالتك",
  noteAccepted: "قُبلت استقالتك",
  noteAcceptedBody: "آخر يوم عمل {day}.",
  noteTeamAccepted: "قُبلت استقالة {name}",
  tileTitle: "الاستقالات",
  tileUnit: "بانتظارك",
  tileWorst: "{name}: آخر يوم عمل {day}",
  tileLink: "افتح الاستقالات",
  statusSubmitted: "استقالة مقدّمة",
  statusAccepted: "استقالة مقبولة",
  flagPayTitle: "ادفع كل المستحقات في موعدها",
  flagPayText: "المستحقات النهائية مستحقة بحلول {date}، تُحسب من آخر " +
    "يوم عمل.",
  flagPayNone: "لم يُحدد موعد استحقاق المستحقات النهائية.",
  flagSettleTitle: "التسوية لم تُحسب",
  flagSettleText: "لم تُحسب تسوية لهذا الشخص بعد. تضيفها الموارد " +
    "البشرية انطلاقًا من آخر يوم عمل.",
  howNotice: "يتبع آخر يوم عمل لك مدة الإنذار: {days} يومًا، وينتهي في " +
    "{day}.",
  howWithdraw: "يمكنك سحبها ما دام لم يقرر فيها أحد.",
  noSteps: "قائمة المغادرة والتسوية لم تُعدّا لهذا الشخص بعد.",
  pdfTitle: "خطاب استقالة",
  pdfNotYet: "لم تُقبل بعد",
  pdfDate: "التاريخ",
  pdfEmployee: "الموظف",
};

declare module "../types" {
  interface ArCatalogParts { resign: typeof resign }
}
