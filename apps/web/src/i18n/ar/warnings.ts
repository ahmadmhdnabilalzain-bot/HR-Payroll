// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { warnings as en } from "../en/warnings";
import type { ArOf, ArPlural } from "../types";

const all = (s: string): ArPlural =>
  ({ zero: s, one: s, two: s, few: s, many: s, other: s });

const TPL = "{date}\n\nإشعار تأديبي: {rung}\nالمرجع {reference}\n\n" +
  "إلى: {name}، {role}\nالرقم الوظيفي {number}\n\nالسيد/ة {name}،\n\n" +
  "تُصدر {company} بحقك: {rung}.\n\nما يُنسب إليك: {facts}.\n\n" +
  "أُبلغت بذلك كتابةً وسُمعت أقوالك. تُحفظ أقوالك وهذا الخطاب في ملفك " +
  "الشخصي. يحق لك تقديم تظلّم إلى إدارة {company} ضد هذا الخطاب، وسيُبلَّغ " +
  "إليك بنتيجته.\n\n{next}\n\nوتفضلوا بقبول فائق الاحترام،\n\n" +
  "الموارد البشرية\n{company}";

export const warnings: ArOf<typeof en> = {
  title: "الإنذارات",
  lede: "تقرأ القواعد الحضور وتقترح خطاب إنذار. تقرر الموارد البشرية في " +
    "كل حالة: توقيع أو فتح قضية أو رفض. لا يُرسل شيء ولا يُطبَّق شيء " +
    "تلقائيًا.",
  settings: "القواعد والصياغة",
  myTitle: "إنذاراتي",
  personTitle: "الإنذارات: {name}",
  personLede: "الخطابات المحفوظة في الملف والإشعارات المفتوحة. لا يُعرض " +
    "للموظف أي اقتراح مرفوض.",
  personNone: "لا إنذارات في هذا الملف.",
  outside: "هذه الصفحة غير متاحة لدورك.",
  notFound: "هذه القضية غير موجودة أو لا يحق لك فتحها.",
  caseTitle: "قضية إنذار",
  caseHead: "{name}: {ref}",
  suggestTitle: "إنذار مقترح",
  suggestHead: "إنذار مقترح: {name}",
  suggestLede: "وجدت قاعدة الحضور وقائع كافية. اقرأها ثم افتح قضية أو " +
    "ارفض مع ذكر السبب.",
  suggestGone: "لا شيء للبتّ فيه هنا: تم البتّ في الاقتراح أو لم تعد " +
    "الوقائع تبلغ الحد.",
  suggestedTitle: "مقترحات قواعد الحضور",
  suggestedNone: "لا اقتراح الآن. لا تُحتسب الوقائع التي استُخدمت في " +
    "قضية مرة أخرى.",
  rulesOff: "كل القواعد متوقفة. شغّل إحداها من صفحة القواعد والصياغة " +
    "بحدود هذا العميل.",
  suggestLine: "{rule}: {count} وقائع، الخطوة التالية {step}، آخرها {day}",
  rulesNow: "القواعد السارية",
  ruleOn: "مفعّلة: {n} خلال {days} يومًا",
  ruleOff: "متوقفة",
  casesTitle: "القضايا",
  casesNone: "لا قضايا بعد.",
  whatSeen: "ما رصدته القاعدة",
  seenLine: "{rule}: {count} خلال آخر {days} يومًا.",
  evidence: "التواريخ المحتسبة",
  step: "الخطوة في السلّم",
  nextStep: "الخطوة التالية",
  lastEvent: "آخر واقعة",
  event: "واقعة",
  booked: "تاريخ الفتح",
  discoverClock: "من آخر واقعة إلى توجيه الاتهام",
  imposeClock: "من الأقوال إلى التوقيع",
  daysLeft: { ...all("بقي {count} يومًا"), one: "بقي يوم واحد",
    two: "بقي يومان", few: "بقيت {count} أيام" },
  daysPast: { ...all("تجاوز الحد بـ{count} يومًا"),
    one: "تجاوز الحد بيوم واحد", two: "تجاوز الحد بيومين",
    few: "تجاوز الحد بـ{count} أيام" },
  minLate: "تأخر {count} دقيقة",
  minWorked: "عمل {count} دقيقة",
  ladderEnded: "استُنفدت كل خطوات السلّم بالخطابات السابقة. تقرر " +
    "الموارد البشرية الخطوة التالية خارج هذه الصفحة.",
  hrDecides: "فتح القضية يبلّغ الموظف كتابةً بما يُنسب إليه. المدد " +
    "المعروضة هي مدد اللائحة: لا تمنع شيئًا وتتابعها الموارد البشرية.",
  decideTitle: "القرار",
  actionsTitle: "حالة القضية",
  book: "فتح القضية",
  declineTitle: "ارفض الحالة المقترحة",
  decline: "رفض",
  toastBooked: "فُتحت القضية. يستطيع الموظف الآن كتابة أقواله.",
  toastDeclined: "رُفض الاقتراح وحُفظ في السجل.",
  openAttendance: "افتح الحضور",
  openAbsence: "افتح الغياب",
  openCase: "افتح القضية",
  openSuggestion: "افتح الاقتراح",
  letterTitle: "الخطاب",
  letterEn: "النص الإنجليزي",
  letterAr: "النص العربي",
  letterPrepared: "الصياغة الجاهزة من قالب هذا العميل.",
  letterEdited: "عدّلت الموارد البشرية الصياغة الجاهزة. هذا النص هو " +
    "المحفوظ والمطبوع.",
  letterPreviewNote: "تُفتح القضية بهذه الصياغة، ويمكن للموارد البشرية " +
    "تعديلها قبل التوقيع.",
  editLetter: "عدّل الخطاب",
  saveLetter: "احفظ الخطاب",
  cancel: "إلغاء",
  pdfNote: "يطبع الملف النص الإنجليزي على ورق العميل. النص العربي يُقرأ " +
    "هنا على الشاشة.",
  statementTitle: "الأقوال",
  noStatement: "لا أقوال بعد. يُطلب من الموظف كتابتها أو تكتبها " +
    "الموارد البشرية نيابةً عنه.",
  statementOwn: "أقوالك: ما حدث بكلماتك",
  statementFor: "أقوال أدلى بها الموظف للموارد البشرية",
  recordStatement: "سجّل الأقوال",
  statementByPerson: "كتبها {name} بتاريخ {day}",
  statementByHr: "دوّنها {name} نيابةً عن الموظف بتاريخ {day}",
  toastStatement: "سُجّلت الأقوال.",
  signOff: "وقّع واحفظ الخطاب",
  signOffNeedsStatement: "سجّل الأقوال أولًا.",
  toastIssued: "تم التوقيع. حُفظ الخطاب في الملف.",
  grievanceTitle: "التظلّم",
  grievanceLabel: "تظلّمك من هذا الخطاب",
  fileGrievance: "قدّم التظلّم",
  toastGrievance: "قُدّم التظلّم. سترد عليه الموارد البشرية كتابةً.",
  outcomeTitle: "النتيجة",
  noOutcome: "لم يُردّ عليه بعد.",
  answerLabel: "الرد الكتابي على التظلّم",
  sendAnswer: "أرسل الرد",
  toastAnswered: "سُجّل الرد.",
  revokeLabel: "سبب سحب الخطاب",
  revoke: "اسحب الخطاب",
  toastRevoked: "سُحب الخطاب. يبقى في السجل.",
  revokedWhy: "سبب السحب",
  declinedWhy: "سبب الرفض",
  historyTitle: "السجل",
  ev_booked: "فتحتها الموارد البشرية",
  ev_declined: "رفضتها الموارد البشرية",
  ev_statement: "سُجّلت الأقوال",
  ev_letter: "عُدّلت صياغة الخطاب",
  ev_issued: "وُقّع وحُفظ",
  ev_grievance: "قُدّم تظلّم",
  ev_answered: "رُدّ على التظلّم",
  ev_revoked: "سُحب",
  stSuggested: "مقترح",
  stDecided: "تم البتّ فيه",
  stBooked: "مفتوحة",
  stIssued: "محفوظ في الملف",
  stRevoked: "مسحوب",
  stDeclined: "مرفوض",
  rungCaution: "لفت نظر كتابي",
  rungWarning: "إنذار كتابي",
  ruleLate: "التأخر عن الحضور",
  ruleAbsence: "غياب دون مبرر",
  ruleShort: "ساعات أقل من يوم العمل المعتاد",
  factsLate: { ...all("{count} حالات تأخر خلال آخر {days} يومًا، في " +
    "{dates}"), one: "حالة تأخر واحدة خلال آخر {days} يومًا، في {dates}",
  two: "حالتا تأخر خلال آخر {days} يومًا، في {dates}" },
  factsAbsence: { ...all("{count} أيام غياب دون مبرر خلال آخر {days} " +
    "يومًا، في {dates}"), one: "يوم غياب واحد دون مبرر خلال آخر {days} " +
    "يومًا، في {dates}", two: "يوما غياب دون مبرر خلال آخر {days} يومًا، " +
    "في {dates}" },
  factsShort: { ...all("{count} أيام عمل بأقل من يوم العمل المعتاد خلال " +
    "آخر {days} يومًا، في {dates}"), one: "يوم عمل واحد بأقل من يوم " +
    "العمل المعتاد خلال آخر {days} يومًا، في {dates}",
  two: "يوما عمل بأقل من يوم العمل المعتاد خلال آخر {days} يومًا، في " +
    "{dates}" },
  nextRung: "في حال تكرار ذلك، فإن الخطوة التالية هي {rung}.",
  nextEnd: "في حال تكرار ذلك، قد تُتخذ خطوة أخرى بموجب لائحة الجزاءات.",
  tplCaution: TPL,
  tplWarning: TPL,
  settingsTitle: "قواعد الإنذار وصياغته",
  settingsLede: "تُضبط لكل عميل: الوقائع المحتسبة وعددها والمدة، وخطوات " +
    "السلّم وصياغة كل خطاب. كل حفظ نسخة مرقّمة في سجل التدقيق.",
  settingsExample: "تبدأ القيم كأمثلة وكل قاعدة تبدأ متوقفة. أدخل لائحة " +
    "الجزاءات الخاصة بـ{theEmployer} قبل تشغيل أي قاعدة. القانون يحدد " +
    "الإجراءات لا الأرقام.",
  rulesTitle: "القواعد",
  threshold: "عدد الوقائع التي تستدعي خطابًا",
  window: "خلال هذا العدد من الأيام",
  standardDay: "يوم العمل المعتاد بالساعات",
  ladderTitle: "السلّم",
  ladderHelp: "الخطاب السابق في الملف يرفع التالي خطوة. المبني فقط هو " +
    "الجزاءان الأولان في القانون.",
  stepN: "الخطوة {n}",
  addStep: "أضف خطوة",
  removeStep: "احذف الخطوة الأخيرة",
  notBuilt: "غير مبني: الخصم من الأجر والإيقاف وحرمان العلاوة أو الترقية " +
    "والفصل. تبقى هذه بيد الموارد البشرية ومسارات الخروج خارج هذه الصفحة.",
  templatesTitle: "صياغة الخطاب",
  tokensHelp: "الكلمات بين الأقواس تُملأ من القضية: {tokens}",
  resetTemplate: "استخدم الصياغة الجاهزة",
  saveSettings: "احفظ القواعد والصياغة",
  toastSettings: "حُفظت قواعد الإنذار كنسخة جديدة.",
  pdfTitle: "إشعار تأديبي: {rung}",
  pdfDraft: "مسودة: لم تُوقَّع بعد",
  pdfEmployee: "الموظف",
  pdfRule: "الموضوع",
  profileLine: "الإنذارات",
  profileCount: "{n} في الملف",
  itemLabel: "إنذار",
  itemSuggestTitle: "إنذار مقترح: {name}",
  itemSuggestWhat: "لدى {name} {count} وقائع وفق قاعدة «{rule}» خلال آخر " +
    "{days} يومًا.",
  itemSuggestDone: "تم البتّ في هذا الاقتراح.",
  itemSuggestWhy: "تطلب قاعدة حضور خطاب إنذار. الموارد البشرية وحدها " +
    "تفتح القضية أو ترفضها.",
  itemCaseTitle: "قضية إنذار: {name}، {ref}",
  itemCaseWhat: "{rung} لـ{name} وفق قاعدة «{rule}».",
  itemWhyBooked: "ما زالت الأقوال والتوقيع مطلوبين.",
  itemWhyGrievance: "يوجد تظلّم ينتظر ردًا كتابيًا.",
  howRead: "اقرأ التواريخ التي احتسبتها القاعدة.",
  howBook: "افتح القضية أو ارفضها مع ذكر السبب.",
  howStatement: "سجّل أقوال الموظف.",
  howSignOff: "وقّع ليُحفظ الخطاب في الملف.",
  fixTitle: "اتخذ القرار",
  taskBooked: "قضية إنذار {ref}: {name}",
  taskDetail: "سجّل الأقوال ثم وقّع.",
  taskGrievance: "الرد على التظلّم في {ref}: {name}",
  taskSuggest: "إنذار مقترح: {name}",
  taskSuggestDetail: "افتحه لتفتح القضية أو ترفضها.",
  note_booked: "فُتح بحقك إشعار تأديبي",
  noteBody_booked: "افتحه لتقرأ ما يُنسب إليك وتكتب أقوالك.",
  note_issued: "وُقّع خطاب وحُفظ في ملفك",
  noteBody_issued: "يحق لك تقديم تظلّم منه.",
  note_revoked: "سُحب خطاب من ملفك",
  noteBody_revoked: "يبقى في السجل.",
  noteGrievance: "قُدّم تظلّم على {ref}",
  noteGrievanceBody: "ردّ عليه كتابةً.",
};

declare module "../types" {
  interface ArCatalogParts { warnings: typeof warnings }
}
