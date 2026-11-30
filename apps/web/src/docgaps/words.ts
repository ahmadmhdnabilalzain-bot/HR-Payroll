// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";
import type { HeldKind } from "./rules";

/**
 * The module's own words, English and Arabic with the same
 * placeholders. Kept in the module so no shared catalogue changes.
 */
export const EN = {
  title: "Missing documents",
  lede: "Documents the company's own rules ask each person to hold, and " +
    "who lacks them. The rules are the company's: nothing is flagged " +
    "until HR defines them.",
  rulesLink: "Rules",
  mineLink: "My missing documents",
  outside: "This page is not open to your role.",
  noRules: "Rules are not defined yet, so nothing is flagged. Define " +
    "them, or start from the suggested list and edit it.",
  summaryTitle: "By rule",
  ruleLine: "{kind}, {who}",
  scopeAll: "everyone",
  scopeGrade: "grade {grade}",
  scopeRole: "role {role}",
  inScope: "In scope",
  holding: "Hold it",
  waivedWord: "Waived",
  missingWord: "Missing",
  filterDept: "Department",
  filterGrade: "Grade",
  filterAny: "Any",
  listTitle: "Missing now",
  listCount: { one: "{count} document missing", other:
    "{count} documents missing" },
  listNone: "Nothing is missing for this filter.",
  since: "Asked since {day}",
  askedBy: "Rule {rules}",
  remind: "Remind",
  remindAll: "Remind all listed",
  remindedOn: "Reminded {day}",
  nextRemind: "Next reminder from {day}",
  toastRemind: { one: "{count} reminder sent.", other:
    "{count} reminders sent." },
  toastRemindNone: "No reminder sent: each person and kind may be " +
    "reminded once in 7 days.",
  waive: "Waive",
  waiveReason: "Reason for waiving {kind} for {name}",
  waiveSave: "Sign off the waiver",
  waiveCancel: "Cancel",
  toastWaived: "Requirement waived.",
  toastTaken: "Waiver taken back.",
  takeBack: "Take back",
  waivedTitle: "Waived requirements",
  waivedNone: "No requirement is waived.",
  waivedLine: "{kind}, signed {day}",
  waivedBack: "taken back {day}",
  logTitle: "Reminder log",
  logNone: "No reminder sent yet.",
  logLine: "{kind}, {day}",
  rulesTitle: "Rules for mandatory documents",
  rulesLede: "The company's own list. Each rule names a kind of " +
    "document and who must hold it. An edit keeps the earlier version.",
  starter: "Start from a suggested list",
  starterNote: "A starting list the client edits. It is not a statement " +
    "of what any rule or law asks.",
  addRule: "Add a rule",
  fKind: "Document kind",
  fWho: "Who",
  fGrade: "Grade number",
  fRole: "Job role",
  fFrom: "Applies from",
  whoAll: "Everyone",
  whoGrade: "One grade",
  whoRole: "One job role",
  saveRule: "Save rule",
  version: "version {n}",
  retire: "Switch off",
  restore: "Switch on",
  off: "Off",
  toastRule: "Rule saved.",
  toastRuleOff: "Rule switched off.",
  toastRuleOn: "Rule switched on.",
  toastStarter: "Suggested list added. Edit it to fit the company.",
  edit: "Edit",
  readOnly: "You can read the rules. HR changes them.",
  teamTitle: "Your team",
  teamLede: "How many of your team lack each kind. Names stay with HR.",
  teamNone: "Nobody in your team lacks a document.",
  teamLine: "{kind}",
  mineTitle: "My missing documents",
  mineLede: "Documents the company asks you to hold and does not yet " +
    "have on your file. Send them to HR.",
  mineNone: "Nothing is missing on your file.",
  gT: "Missing documents are listed here when a company rule finds one",
  gW: "The company's own rules say which documents each person holds. " +
    "Nothing is listed until HR has defined them.",
  g1: "HR defines which documents each person holds.",
  g2: "A document that is not on file is listed here.",
  g3: "Once it is on file, it leaves this list.",
  mineWaived: "Waived for you: {kind}",
  noteTitle: "A document is missing from your file",
  noteBody: "HR asks for your {kind}. Open your list to see what is " +
    "missing.",
  taskTitle: "Send HR your {kind}",
  taskDetail: "The company's rules ask for it and it is not on your file.",
  explainSubject: "Missing documents",
  eScope: "The company's own rules",
  eHow: "Counted from the company's rules and the documents on file.",
  ePeople: "People in scope",
  eHold: "Hold the document",
  eWaived: "Waived by HR",
  eMissing: "Missing",
  eFromRules: "Company rules",
  eFromDocs: "Documents on file",
  eFromWaivers: "Signed waivers",
  eRuleText: "Rule: {kind} for {who}, from {day}.",
  eRuleCite: "Set by HR in the rules table",
  eListed: "Listed, all kinds",
  eKindStep: "{kind}",
  eTeam: "Team members missing {kind}",
  eAll: "Active people",
  eNotScope: "Outside the rule's scope",
  eSeeWhy: "How this is counted",
  kind_passport: "Passport",
  "kind_residence-visa": "Residence visa",
  "kind_emirates-id": "Emirates ID",
  "kind_labour-card": "Labour card",
  "kind_medical-insurance": "Medical insurance card",
  kind_contract: "Employment contract",
  kind_certificate: "Certificate",
  kind_photo: "Photo",
  kind_payslip: "Payslip",
} as const;

export type DgKey = keyof typeof EN;
type Pl = { one: string; other: string };

export const AR: Record<DgKey, string | Pl> = {
  title: "المستندات الناقصة",
  lede: "المستندات التي تطلب قواعد الشركة نفسها أن يحملها كل شخص، ومن " +
    "ينقصه منها شيء. القواعد للشركة: لا يُعلَّم شيء حتى تحددها الموارد " +
    "البشرية.",
  rulesLink: "القواعد",
  mineLink: "مستنداتي الناقصة",
  outside: "هذه الصفحة غير متاحة لدورك.",
  noRules: "لا قواعد بعد، لذلك لا يُعلَّم شيء. حدد القواعد، أو ابدأ من " +
    "القائمة المقترحة وعدّلها.",
  summaryTitle: "حسب القاعدة",
  ruleLine: "{kind}، {who}",
  scopeAll: "الجميع",
  scopeGrade: "الدرجة {grade}",
  scopeRole: "الوظيفة {role}",
  inScope: "ضمن النطاق",
  holding: "لديهم المستند",
  waivedWord: "معفى",
  missingWord: "ناقص",
  filterDept: "القسم",
  filterGrade: "الدرجة",
  filterAny: "الكل",
  listTitle: "الناقص الآن",
  listCount: { one: "مستند ناقص واحد", other: "{count} مستندات ناقصة" },
  listNone: "لا شيء ناقص لهذا الاختيار.",
  since: "مطلوب منذ {day}",
  askedBy: "القاعدة {rules}",
  remind: "تذكير",
  remindAll: "تذكير كل المعروضين",
  remindedOn: "تم التذكير في {day}",
  nextRemind: "التذكير التالي من {day}",
  toastRemind: { one: "أُرسل تذكير واحد.", other: "أُرسل {count} تذكيرات." },
  toastRemindNone: "لم يُرسل تذكير: يُذكَّر كل شخص ونوع مرة كل 7 أيام.",
  waive: "إعفاء",
  waiveReason: "سبب إعفاء {name} من {kind}",
  waiveSave: "توقيع الإعفاء",
  waiveCancel: "إلغاء",
  toastWaived: "تم إعفاء الشرط.",
  toastTaken: "تم سحب الإعفاء.",
  takeBack: "سحب",
  waivedTitle: "الشروط المعفاة",
  waivedNone: "لا شرط معفى.",
  waivedLine: "{kind}، وُقّع في {day}",
  waivedBack: "سُحب في {day}",
  logTitle: "سجل التذكيرات",
  logNone: "لم يُرسل تذكير بعد.",
  logLine: "{kind}، {day}",
  rulesTitle: "قواعد المستندات الإلزامية",
  rulesLede: "قائمة الشركة نفسها. كل قاعدة تسمّي نوع مستند ومن يجب أن " +
    "يحمله. التعديل يحفظ النسخة السابقة.",
  starter: "ابدأ من قائمة مقترحة",
  starterNote: "قائمة بداية تعدّلها الشركة. ليست بيانًا بما تطلبه أي " +
    "قاعدة أو قانون.",
  addRule: "إضافة قاعدة",
  fKind: "نوع المستند",
  fWho: "من",
  fGrade: "رقم الدرجة",
  fRole: "الوظيفة",
  fFrom: "تسري من",
  whoAll: "الجميع",
  whoGrade: "درجة واحدة",
  whoRole: "وظيفة واحدة",
  saveRule: "حفظ القاعدة",
  version: "النسخة {n}",
  retire: "إيقاف",
  restore: "تشغيل",
  off: "متوقفة",
  toastRule: "حُفظت القاعدة.",
  toastRuleOff: "أُوقفت القاعدة.",
  toastRuleOn: "شُغّلت القاعدة.",
  toastStarter: "أُضيفت القائمة المقترحة. عدّلها لتناسب الشركة.",
  edit: "تعديل",
  readOnly: "يمكنك قراءة القواعد. الموارد البشرية تغيّرها.",
  teamTitle: "فريقك",
  teamLede: "كم من فريقك ينقصه كل نوع. الأسماء عند الموارد البشرية.",
  teamNone: "لا ينقص أحدًا في فريقك مستند.",
  teamLine: "{kind}",
  mineTitle: "مستنداتي الناقصة",
  mineLede: "مستندات تطلبها الشركة منك وليست بعد في ملفك. أرسلها إلى " +
    "الموارد البشرية.",
  mineNone: "لا شيء ناقص في ملفك.",
  gT: "تُدرج هنا المستندات الناقصة حين تجد قاعدة في الشركة نقصًا",
  gW: "قواعد الشركة نفسها تحدد المستندات التي يحملها كل شخص. ولا يُدرج " +
    "شيء قبل أن تحددها الموارد البشرية.",
  g1: "تحدد الموارد البشرية المستندات التي يحملها كل شخص.",
  g2: "يُدرج هنا المستند غير الموجود في الملف.",
  g3: "متى وُجد في الملف يغادر هذه القائمة.",
  mineWaived: "معفى لك: {kind}",
  noteTitle: "مستند ناقص من ملفك",
  noteBody: "تطلب الموارد البشرية {kind}. افتح قائمتك لترى الناقص.",
  taskTitle: "أرسل {kind} إلى الموارد البشرية",
  taskDetail: "تطلبه قواعد الشركة وليس في ملفك.",
  explainSubject: "المستندات الناقصة",
  eScope: "قواعد الشركة نفسها",
  eHow: "محسوب من قواعد الشركة والمستندات في الملف.",
  ePeople: "الأشخاص ضمن النطاق",
  eHold: "لديهم المستند",
  eWaived: "معفون من الموارد البشرية",
  eMissing: "ناقص",
  eFromRules: "قواعد الشركة",
  eFromDocs: "المستندات في الملف",
  eFromWaivers: "الإعفاءات الموقعة",
  eRuleText: "القاعدة: {kind} لـ {who}، من {day}.",
  eRuleCite: "حددتها الموارد البشرية في جدول القواعد",
  eListed: "المعروض، كل الأنواع",
  eKindStep: "{kind}",
  eTeam: "أعضاء الفريق الذين ينقصهم {kind}",
  eAll: "الأشخاص النشطون",
  eNotScope: "خارج نطاق القاعدة",
  eSeeWhy: "كيف يُحسب هذا",
  kind_passport: "جواز السفر",
  "kind_residence-visa": "تأشيرة الإقامة",
  "kind_emirates-id": "الهوية الإماراتية",
  "kind_labour-card": "بطاقة العمل",
  "kind_medical-insurance": "بطاقة التأمين الطبي",
  kind_contract: "عقد العمل",
  kind_certificate: "الشهادة",
  kind_photo: "الصورة",
  kind_payslip: "قسيمة الراتب",
};

export type Say = (key: DgKey, vars?: Record<string, string | number>)
  => string;

const fill = (text: string, vars: Record<string, string | number>):
  string => text.replace(/\{(\w+)\}/g, (all, n: string) => {
  const v = vars[n];
  return v === undefined ? all : String(v);
});

export function sayFor(lang: Lang): Say {
  return (key, vars = {}) => {
    const v: string | Pl = lang === "ar" ? AR[key] : EN[key];
    if (typeof v === "string") return fill(v, vars);
    const n = Number(vars["count"] ?? 0);
    const rule = new Intl.PluralRules(lang === "ar" ? "ar" : "en")
      .select(n);
    return fill(v[rule === "one" ? "one" : "other"], vars);
  };
}

export function useSay(): Say {
  const { lang } = useLocale();
  return sayFor(lang);
}

export const kindWord = (say: Say, kind: HeldKind): string =>
  say(`kind_${kind}` as DgKey);
