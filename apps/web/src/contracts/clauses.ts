// NEEDS NATIVE REVIEW: the Arabic clause text is authored by Claude and is
// a drafting starting point only, not reviewed by a lawyer or a native
// reader. The English wording is original and neutral.
import type { Kind } from "./model";

/**
 * The clause library and the templates, as data. Each clause is a
 * starting point for the company's own lawyer: nothing here claims to be
 * legally sufficient, to suit a given deal or to be accepted by anyone.
 * A template lists clause ids; it holds no price, no pay and no date.
 */
export interface Bi { en: string; ar: string }

export interface Clause {
  id: string;
  title: Bi;
  text: Bi;
}

export const CLAUSES: readonly Clause[] = [
  { id: "term", title: { en: "Term", ar: "المدة" },
    text: { en: "This agreement starts on the start date and continues " +
      "until the end date shown on the record, unless it is ended earlier " +
      "or renewed in line with its terms.",
    ar: "يبدأ هذا الاتفاق في تاريخ البدء ويستمر حتى تاريخ الانتهاء " +
      "المبيّن في السجل، ما لم يُنهَ قبل ذلك أو يُجدَّد وفق شروطه." } },
  { id: "renewal", title: { en: "Renewal", ar: "التجديد" },
    text: { en: "The agreement may be renewed for a further term if both " +
      "parties agree in writing before the notice date. If it renews " +
      "automatically, the renewal term is the same length as the first " +
      "unless the parties agree another.",
    ar: "يجوز تجديد الاتفاق لمدة إضافية إذا اتفق الطرفان كتابةً قبل تاريخ " +
      "الإشعار. وإذا كان التجديد تلقائياً فتكون مدته مثل المدة الأولى " +
      "ما لم يتفق الطرفان على غير ذلك." } },
  { id: "termination", title: { en: "Termination", ar: "الإنهاء" },
    text: { en: "Either party may end the agreement by giving the other " +
      "written notice of the number of days stated on the record. A " +
      "party may also end it if the other party fails to put a serious " +
      "breach right within a reasonable time after being asked.",
    ar: "يجوز لأي طرف إنهاء الاتفاق بإشعار كتابي للطرف الآخر خلال عدد " +
      "الأيام المبيّن في السجل. ويجوز له أيضاً إنهاؤه إذا لم يعالج " +
      "الطرف الآخر إخلالاً جسيماً خلال مدة معقولة من طلب ذلك." } },
  { id: "confidentiality", title: { en: "Confidentiality",
    ar: "السرية" },
  text: { en: "Each party keeps the other's non-public information " +
    "confidential, uses it only for this agreement and shares it only " +
    "with people who need it and are bound to the same care. This lasts " +
    "after the agreement ends.",
  ar: "يحافظ كل طرف على سرية المعلومات غير المعلنة للطرف الآخر، ولا " +
    "يستخدمها إلا لأغراض هذا الاتفاق، ولا يشاركها إلا مع من يحتاجها " +
    "وهو ملزم بالعناية نفسها. ويستمر ذلك بعد انتهاء الاتفاق." } },
  { id: "payment", title: { en: "Payment terms", ar: "شروط السداد" },
    text: { en: "Amounts due under this agreement are set out in a " +
      "separate schedule agreed by the parties. Each invoice is paid " +
      "within the period stated in that schedule. This record states no " +
      "price.",
    ar: "تُحدَّد المبالغ المستحقة بموجب هذا الاتفاق في جدول منفصل يتفق " +
      "عليه الطرفان. وتُسدَّد كل فاتورة خلال المدة المبيّنة في ذلك " +
      "الجدول. ولا يذكر هذا السجل أي سعر." } },
  { id: "liability", title: { en: "Liability", ar: "المسؤولية" },
    text: { en: "Each party is responsible for loss that its own breach " +
      "of this agreement causes the other. The parties agree a limit on " +
      "that responsibility in the schedule, and nothing here limits a " +
      "responsibility that the law does not allow to be limited.",
    ar: "يتحمل كل طرف المسؤولية عن الضرر الذي يسببه إخلاله بهذا الاتفاق " +
      "للطرف الآخر. ويتفق الطرفان على حد لتلك المسؤولية في الجدول، ولا " +
      "يقيّد هذا النص أي مسؤولية لا يجيز القانون تقييدها." } },
  { id: "governing-law", title: { en: "Governing law and courts",
    ar: "القانون الواجب التطبيق والمحاكم" },
  text: { en: "This agreement is governed by the laws in force in the " +
    "United Arab Emirates, and the competent courts of the Emirate named " +
    "on the record may hear any dispute that the parties cannot settle " +
    "between themselves.",
  ar: "يخضع هذا الاتفاق للقوانين السارية في دولة الإمارات العربية " +
    "المتحدة، وتختص محاكم الإمارة المبيّنة في السجل بنظر أي نزاع لا " +
    "يتمكن الطرفان من تسويته فيما بينهما." } },
  { id: "data-protection", title: { en: "Data protection",
    ar: "حماية البيانات" },
  text: { en: "Each party handles personal data it receives under this " +
    "agreement only for the agreed purpose, keeps it secure, and returns " +
    "or deletes it when the agreement ends unless the law requires it " +
    "to be kept.",
  ar: "يعالج كل طرف البيانات الشخصية التي يتلقاها بموجب هذا الاتفاق " +
    "للغرض المتفق عليه فقط، ويحفظها بأمان، ويعيدها أو يحذفها عند انتهاء " +
    "الاتفاق ما لم يوجب القانون الاحتفاظ بها." } },
  { id: "force-majeure", title: { en: "Force majeure",
    ar: "القوة القاهرة" },
  text: { en: "Neither party is in breach for a delay or failure caused " +
    "by an event outside its reasonable control, if it tells the other " +
    "party promptly and does what it reasonably can to carry on. If the " +
    "event lasts a long time, either party may end the agreement.",
  ar: "لا يُعدّ أي طرف مخلاً بسبب تأخر أو تقصير ناتج عن حدث خارج عن " +
    "سيطرته المعقولة، إذا أبلغ الطرف الآخر على الفور وبذل ما يستطيع " +
    "لمواصلة التنفيذ. وإذا طالت مدة الحدث جاز لأي طرف إنهاء الاتفاق." } },
  { id: "notices", title: { en: "Notices", ar: "الإشعارات" },
    text: { en: "A notice under this agreement is in writing and is sent " +
      "to the contact the other party names on the record. It counts as " +
      "received on the day it is delivered or, if sent by e-mail, on the " +
      "day it is sent.",
    ar: "يكون أي إشعار بموجب هذا الاتفاق كتابياً ويُرسل إلى جهة الاتصال " +
      "التي يحددها الطرف الآخر في السجل. ويُعدّ مستلماً في يوم تسليمه، " +
      "أو في يوم إرساله إذا أُرسل بالبريد الإلكتروني." } },
  { id: "assignment", title: { en: "Assignment", ar: "التنازل" },
    text: { en: "Neither party may pass its rights or duties under this " +
      "agreement to anyone else without the other party's written " +
      "agreement, which is not to be withheld without good reason.",
    ar: "لا يجوز لأي طرف التنازل عن حقوقه أو التزاماته بموجب هذا " +
      "الاتفاق لأي جهة أخرى دون موافقة كتابية من الطرف الآخر، ولا تُمنع " +
      "هذه الموافقة دون سبب وجيه." } },
  { id: "variation", title: { en: "Variation", ar: "التعديل" },
    text: { en: "A change to this agreement takes effect only if it is in " +
      "writing and both parties have signed it, in the way each party's " +
      "own rules require.",
    ar: "لا يسري أي تعديل على هذا الاتفاق إلا إذا كان كتابياً ووقّعه " +
      "الطرفان وفق ما تقتضيه القواعد الخاصة بكل طرف." } },
];

export interface Template {
  id: string;
  kind: Kind;
  title: Bi;
  about: Bi;
  clauses: readonly string[];
  /** The notice period the form starts with. */
  noticeDays: number;
  /** The term, in months, the form starts with. */
  months: number;
}

export const TEMPLATES: readonly Template[] = [
  { id: "tpl-customer", kind: "customer",
    title: { en: "Customer agreement", ar: "اتفاقية عميل" },
    about: { en: "An agreement to supply a service or goods to a " +
      "customer.", ar: "اتفاق لتقديم خدمة أو بضاعة إلى عميل." },
    clauses: ["term", "renewal", "termination", "confidentiality",
      "payment", "liability", "governing-law", "data-protection",
      "notices", "variation"], noticeDays: 60, months: 12 },
  { id: "tpl-supplier", kind: "supplier",
    title: { en: "Supplier agreement", ar: "اتفاقية مورّد" },
    about: { en: "An agreement to buy goods or services from a " +
      "supplier.", ar: "اتفاق لشراء بضاعة أو خدمات من مورّد." },
    clauses: ["term", "renewal", "termination", "confidentiality",
      "payment", "liability", "governing-law", "force-majeure",
      "notices", "assignment", "variation"], noticeDays: 60, months: 12 },
  { id: "tpl-employee", kind: "employee",
    title: { en: "Employee-related agreement", ar: "اتفاقية متعلقة بموظف" },
    about: { en: "An agreement tied to a person who works for the " +
      "company, such as a confidentiality or secondment letter. It holds " +
      "no pay figure.", ar: "اتفاق مرتبط بشخص يعمل لدى الشركة، مثل خطاب " +
      "سرية أو إعارة. ولا يتضمن أي رقم للأجر." },
    clauses: ["term", "confidentiality", "data-protection",
      "governing-law", "notices", "variation"], noticeDays: 30,
    months: 12 },
  { id: "tpl-lease", kind: "lease",
    title: { en: "Lease", ar: "عقد إيجار" },
    about: { en: "A lease of premises, a vehicle or equipment, as " +
      "tenant or landlord.", ar: "إيجار مبانٍ أو مركبة أو معدات، بصفة " +
      "مستأجر أو مؤجّر." },
    clauses: ["term", "renewal", "termination", "payment", "liability",
      "governing-law", "force-majeure", "notices", "assignment",
      "variation"], noticeDays: 90, months: 12 },
  { id: "tpl-service", kind: "service",
    title: { en: "Service agreement", ar: "اتفاقية خدمة" },
    about: { en: "An agreement for ongoing services, such as " +
      "maintenance or support.", ar: "اتفاق لخدمات مستمرة، مثل الصيانة " +
      "أو الدعم." },
    clauses: ["term", "renewal", "termination", "confidentiality",
      "payment", "liability", "governing-law", "data-protection",
      "force-majeure", "notices", "variation"], noticeDays: 30,
    months: 12 },
];

export const clauseOf = (id: string): Clause | undefined =>
  CLAUSES.find((c) => c.id === id);
export const templateOf = (id: string): Template | undefined =>
  TEMPLATES.find((t) => t.id === id);
/** The template for a kind (one each). */
export const templateForKind = (k: Kind): Template =>
  TEMPLATES.find((t) => t.kind === k)!;
