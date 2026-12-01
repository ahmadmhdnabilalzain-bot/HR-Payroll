// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { errors as en } from "../en/errors";
import type { ArOf } from "../types";
import { gapErrors } from "./errors-gaps";
import { helpdeskErrors } from "./errors-helpdesk";
import { task33Errors } from "./errors-task33";
import { timeErrors } from "./errors-time";
import { payCorrectionErrors } from "./errors-pay-correction";
import { otherPayErrors } from "./errors-other-pay";

export const errors: ArOf<typeof en> = {
  generic: "حدث خطأ. حاول مرة أخرى.",
  NETWORK: "تعذر الوصول إلى الخادم. تحقق من الاتصال وحاول مرة أخرى.",
  CONTRACT_MISMATCH: "أرسل الخادم بيانات لا يفهمها هذا التطبيق. أبلغ " +
    "عن ذلك مع المرجع أدناه.",
  VALIDATION_FAILED: "بعض البيانات غير صالحة. راجع الحقول المحددة.",
  COMPANY_HEADER_REQUIRED: "اختر شركة أولًا.",
  IDEMPOTENCY_KEY_REQUIRED: "الطلب غير مكتمل. حاول مرة أخرى.",
  INVITE_INVALID: "رابط الدعوة غير صالح.",
  MFA_CODE_INVALID: "رمز تطبيق المصادقة غير صحيح.",
  UNAUTHENTICATED: "انتهت جلستك. سجّل الدخول مرة أخرى.",
  INVALID_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور أو الرمز غير " +
    "صحيح",
  FORBIDDEN: "دورك لا يسمح بهذا الإجراء.",
  TENANT_FORBIDDEN: "لست عضوًا في هذه الشركة.",
  MFA_REQUIRED: "سجّل الدخول مرة أخرى برمز تطبيق المصادقة للمتابعة.",
  MFA_RECENT_REQUIRED: "أدخل رمزًا جديدًا من تطبيق المصادقة للمتابعة.",
  MFA_ENROLMENT_REQUIRED: "أضف تطبيق مصادقة إلى حسابك أولًا.",
  SOD_VIOLATION: "لا يمكنك التوقيع على شيء أنشأته بنفسك. يجب أن " +
    "يوقّع عليه شخص آخر.",
  MFA_RESET_NOT_ALLOWED: "لا يمكن إعادة ضبط تطبيق المصادقة لهذا الحساب " +
    "من هنا. يمكن للشخص استخدام رمز استرداد بدلًا من ذلك.",
  PAYMENT_NO_FILE: "لا يوجد ملف صالح لهذه الدفعة بعد.",
  PAYMENT_ALREADY_SENT: "أُرسل ملف هذه الدفعة من قبل.",
  PAYMENT_FILE_MISMATCH: "عدد الملف أو مجموعه يختلف عن الدفعة التي أُعدّ " +
    "لها.",
  PAYMENT_NOT_SENT: "لم يُرسل ملف هذه الدفعة بعد.",
  FILE_ALREADY_ISSUED: "صدر ملف هذه الدفعة من قبل ولا يصدر ملف ثانٍ.",
  FILE_LIFE_RULE: "هذه الخطوة ليست مستحقة الآن لملف الدفعة.",
  PASSWORD_REJECTED: "اختر كلمة مرور أخرى. يجب ألا تقل عن 12 حرفًا، وألا " +
    "تكون شائعة، وألا تستند إلى اسمك أو بريدك الإلكتروني.",
  RESET_TOKEN_INVALID: "رابط إعادة الضبط غير صالح أو انتهت مدته. اطلب " +
    "رابطًا جديدًا.",
  KEY_FIELD_NOT_ALLOWED: "لا يمكن لمفتاح التكامل تغيير هذا الحقل. يجب أن " +
    "يغيّره شخص.",
  NOT_FOUND: "لم يُعثر على هذا العنصر. ربما حُذف.",
  EMAIL_TAKEN: "لهذا البريد الإلكتروني حساب بالفعل.",
  ALREADY_MEMBER: "هذا الشخص عضو في الشركة بالفعل.",
  MFA_ALREADY_ENROLLED: "تمت إضافة تطبيق مصادقة بالفعل.",
  MFA_NOT_STARTED: "ابدأ بإضافة تطبيق مصادقة أولًا.",
  EMPLOYEE_NUMBER_TAKEN: "هذا الرقم مستخدم لموظف آخر.",
  LEAVE_OVERLAP: "هذه التواريخ تتداخل مع طلب آخر لهذا الشخص.",
  LEAVE_NOT_PENDING: "تم البت في هذا الطلب بالفعل.",
  LEAVE_NOT_CANCELLABLE: "لم يعد من الممكن إلغاء هذا الطلب.",
  ALREADY_CLOCKED_IN: "تم تسجيل الحضور بالفعل.",
  NOT_CLOCKED_IN: "لم يُسجَّل الحضور.",
  IDEMPOTENCY_KEY_REUSED: "أُرسل هذا النموذج سابقًا ببيانات مختلفة. ابدأ " +
    "مسير الرواتب من جديد.",
  RUN_EXISTS_FOR_PERIOD: "يوجد مسير رواتب لهذا الشهر بالفعل.",
  RUN_NOT_DRAFT: "لم يعد مسير الرواتب هذا مسودة.",
  RUN_NOT_APPROVED: "وقّع على مسير الرواتب قبل إعداد {salaryFile}.",
  INVITE_USED: "استُخدمت هذه الدعوة بالفعل.",
  INVITE_EXPIRED: "انتهت صلاحية هذه الدعوة. اطلب دعوة جديدة.",
  BASIC_COMPONENT_REQUIRED: "يلزم وجود مكوّن الراتب الأساسي.",
  DUPLICATE_COMPONENT: "أحد مكونات الراتب مكرر.",
  LEAVE_CROSSES_YEAR: "لا يمكن أن يمتد الطلب إلى السنة التالية. قسّمه " +
    "إلى طلبين.",
  INSUFFICIENT_BALANCE: "رصيد الإجازة لا يكفي لهذه التواريخ.",
  NO_EMPLOYEE_LINK: "حسابك غير مرتبط بموظف.",
  PAY_RUN_PROBLEMS: "يحتاج بعض الموظفين إلى بيانات إضافية قبل إنشاء " +
    "مسير الرواتب.",
  EMPLOYEE_NOT_IN_PERIOD: "هذا الشخص غير موظف في هذا الشهر.",
  ENTERED_AMOUNTS_REQUIRED: "أدخل مبالغ هذا الشهر لهذا الشخص.",
  SETTLEMENT_INPUT_REQUIRED: "أدخل بيانات الموظف المغادر.",
  COMPANY_WPS_SETTINGS_MISSING: "أضف رقم صاحب العمل في نظام حماية " +
    "الأجور ورمز توجيه البنك أولًا.",
  COMPANY_SALARY_FILE_SETTINGS_MISSING: "أضف رقم صاحب العمل ورمز توجيه " +
    "البنك أولًا.",
  EMPLOYEE_BANK_MISSING: "بعض الموظفين بلا بيانات بنكية.",
  SIF_GENERATION_FAILED: "تعذر إعداد {salaryFile}.",
  ENGINE_REFUSED: "هذه الحالة غير مشمولة بعد، لذلك لم يُحسب شيء.",
  ACCOUNT_LOCKED: "قُفل هذا الحساب بعد محاولات كثيرة. حاول لاحقًا.",
  INTERNAL: "واجه الخادم مشكلة. حاول مرة أخرى.",
  INVITE_NOT_FOUND: "لم يُعثر على هذه الدعوة. اطلب دعوة جديدة.",
  LAST_OWNER: "يجب أن يكون للشركة مالك واحد على الأقل. اجعل شخصًا آخر " +
    "مالكًا أولًا.",
  RUN_INPUTS_CHANGED: "تغيرت الرواتب أو الإجازات غير المدفوعة منذ إنشاء " +
    "هذه المسودة. ألغها وأنشئ مسير الرواتب من جديد.",
  SALARY_MISSING: "لم يُحدَّد راتب لهذا الشخص.",
  PAYLOAD_TOO_LARGE: "الطلب كبير جدًا.",
  EMPLOYEE_ALREADY_LINKED: "هذا الشخص مرتبط بحساب مستخدم بالفعل.",
  MANAGER_CYCLE: "لا يمكن أن يتبع شخصٌ لمن يتبع له.",
  EMPLOYEE_DATA_UNREADABLE: "تعذّرت قراءة بعض بيانات الموظفين المحفوظة. " +
    "اطلب من الدعم فحصها.",
  RUN_EMPTY: "لا يوجد موظفون في مسير الرواتب هذا. أضف أشخاصًا أولًا.",
  // Plan 6: approvals, receipts and expense claims.
  RECEIPT_BASE64_INVALID: "تعذّرت قراءة ملف الإيصال. حاول رفعه مرة أخرى.",
  NOT_AN_APPROVER: "لست من الموقّعين على هذه الخطوة.",
  APPROVER_NEEDED_LATER: "أنت مطلوب لخطوة لاحقة، لذا يجب أن يوقّع " +
    "على هذه الخطوة شخص آخر.",
  APPROVAL_NOT_PENDING: "هذا التوقيع مغلق بالفعل.",
  APPROVAL_STEP_CHANGED: "تقدّم هذا التوقيع في الأثناء. حدّث الصفحة " +
    "وراجعه مرة أخرى.",
  CHAIN_VERSION_CONFLICT: "غيّر شخص آخر سلسلة التوقيع. حدّث الصفحة " +
    "وحاول مرة أخرى.",
  CATEGORY_CODE_TAKEN: "يوجد تصنيف مصروفات يستخدم هذا الرمز بالفعل.",
  POLICY_VERSION_CONFLICT: "غيّر شخص آخر سياسة المصروفات. حدّث الصفحة " +
    "وحاول مرة أخرى.",
  CLAIM_NOT_EDITABLE: "لم يعد من الممكن تعديل هذه المطالبة.",
  CLAIM_NOT_CANCELLABLE: "لم يعد من الممكن إلغاء هذه المطالبة.",
  RECEIPT_TOO_LARGE: "حجم الإيصال أكبر من 5 ميغابايت.",
  RECEIPT_TYPE_NOT_ALLOWED: "يجب أن تكون الإيصالات ملفات JPEG أو PNG أو " +
    "PDF.",
  NO_ELIGIBLE_APPROVER: "لا يوجد شخص آخر يمكنه التوقيع. أضف مالكًا " +
    "آخر أو مستخدم موارد بشرية أو موقّعًا أولًا.",
  GRANT_REQUIRED: "تحتاج إلى صلاحية مالية لهذه الجهة للقيام بذلك.",
  OWNER_REQUIRED: "يمكن للمالك فقط القيام بذلك.",
  SOD_REFUSED: "لا يمكن لمن أعدّ هذا الطلب أن يوقّعه.",
  JOURNAL_NOT_FOUND: "لم يتم العثور على القيد.",
  DRAFT_NOT_FOUND: "لم يتم العثور على المسودة.",
  CLOSE_REQUEST_NOT_FOUND: "لم يتم العثور على طلب الإقفال.",
  RULE_NOT_FOUND: "لم يتم العثور على قاعدة الترحيل.",
  NOT_SIGNED_OFF: "لم يتم التوقيع على هذا بعد.",
  NOTHING_TO_SIGN_OFF: "لا يوجد ما ينتظر التوقيع.",
  CLOSE_BLOCKED: "ما زالت في هذه الفترة بنود مفتوحة، فلا يمكن إغلاقها " +
    "بعد. افتح قائمة الإغلاق لرؤيتها.",
  PAYROLL_ENTITY_AMBIGUOUS: "لدى هذه الشركة أكثر من كيان دفتري نشط، فلا " +
    "يوجد مكان واحد لقيد الرواتب. اختر كيانًا واحدًا للرواتب أولًا.",
  PERIOD_MOVE: "لا يُسمح بهذا التغيير في الفترة من حالتها الحالية.",
  PERIOD_CLOSED: "هذه الفترة مقفلة.",
  PERIOD_SOFT_CLOSED: "هذه الفترة مقفلة مؤقتًا. يلزم استثناء موقّع " +
    "للترحيل إليها.",
  NO_OPEN_PERIOD: "لا توجد فترة مفتوحة للترحيل إليها.",
  DRAFT_NOT_WAITING: "هذه المسودة لا تنتظر قرارًا.",
  DRAFT_NOT_SIGNED_OFF: "لم يتم التوقيع على هذه المسودة.",
  CLOSE_NOT_WAITING: "طلب الإقفال هذا لا ينتظر قرارًا.",
  RULE_NOT_WAITING: "هذه القاعدة لا تنتظر قرارًا.",
  POSTING_WORKER_MISSING: "لم يتم تحديد منفّذ الترحيل لهذه الشركة.",
  ALREADY_REVERSED: "تم عكس هذا القيد من قبل.",
  REVERSAL_OF_REVERSAL: "لا يمكن عكس قيد عكسي.",
  ENTITY_MISMATCH: "هذا لا يخص هذه الجهة.",
  ACCOUNT_NOT_OPEN: "هذا الحساب غير مفتوح للترحيل.",
  RULE_DRY_RUN_FAILED: "لم تنجح التجربة على هذه القاعدة. راجع القاعدة " +
    "وحاول مرة أخرى.",
  RULE_SHAPE: "صيغة قاعدة الترحيل غير صالحة.",
  INVALID_PERIOD: "هذه الفترة غير صالحة.",
  REASON_REQUIRED: "السبب مطلوب.",
  CHAIN_LOCKED: "سلسلة التوقيع هذه ثابتة ولا يمكن تغييرها هنا.",
  CHAIN_INVALID: "سلسلة التوقيع غير صالحة. راجع المستويات والموقّعين.",
  RECEIPT_TYPE_MISMATCH: "نوع الملف لا يطابق محتواه.",
  POLICY_INVALID: "سياسة المصروفات غير صالحة. راجع الصفوف المحددة.",
  CANCEL_NOTE_REQUIRED: "أضف ملاحظة لإلغاء مطالبة متفق عليها.",
  CLAIM_PROBLEMS: "في المطالبة مشكلات. صحّح البنود المحددة.",
  RECEIPT_QUOTA_EXCEEDED: "رُفع عدد كبير من الإيصالات اليوم. حاول غدًا " +
    "أو اطلب من الموارد البشرية رفع الحد.",
  EXCLUDED_CLAIM_INVALID: "لا يمكن استبعاد إلا المطالبات المتفق عليها التي " +
    "تنتظر الدفع من المسير.",
  ...timeErrors,
  ...payCorrectionErrors,
  ...otherPayErrors,
  ...gapErrors,
  ...task33Errors,
  ...helpdeskErrors,
  // Plan 8 (hiring, onboarding, tasks, exits, goals).
  TASK_TRANSITION: "لا يمكن نقل هذه المهمة إلى تلك الحالة.",
  REQUISITION_NOT_OPEN: "طلب التوظيف هذا غير مفتوح.",
  CANDIDATE_EXISTS: "يوجد مرشح بهذا البريد الإلكتروني.",
  APPLICATION_EXISTS: "تقدّم هذا المرشح هنا من قبل.",
  APPLICATION_CLOSED: "هذا الطلب مغلق.",
  SCORECARD_EXISTS: "أرسلت بطاقة تقييم لهذا من قبل.",
  APPLICATION_NOT_AT_OFFER: "انقل الطلب إلى مرحلة العرض أولاً.",
  OFFER_EXISTS: "لهذا الطلب عرض قائم.",
  OFFER_NOT_APPROVED: "لم يتم التوقيع على العرض بعد.",
  OFFER_EXPIRED: "انتهت صلاحية العرض قبل تاريخ الرد.",
  OFFER_NOT_WITHDRAWABLE: "لم يعد ممكناً سحب هذا العرض.",
  OFFER_NOT_ACCEPTED: "لا يتحول إلى تعيين إلا العرض المقبول.",
  EXIT_EXISTS: "لهذا الشخص طلب خروج مفتوح.",
  EXIT_NOT_APPROVED: "وقّع على طلب الخروج أولاً.",
  EXIT_NOT_OPEN: "طلب الخروج هذا لم يعد مفتوحاً.",
  EXIT_ACCESS_REVOKED: "أُلغي الوصول، فيبقى طلب الخروج.",
  SETTLEMENT_REQUIRED: "احسب التسوية النهائية أولاً.",
  EXIT_BEFORE_LAST_DAY: "أغلق الخروج ابتداءً من آخر يوم عمل.",
  CLEARANCE_OPEN: "بعض مهام إخلاء الطرف ما زالت مفتوحة.",
  ACCESS_NOT_REVOKED: "ألغِ وصول الشخص أولاً.",
  GOAL_CLOSED: "هذا الهدف مغلق.",
  SETTLEMENT_STALE: "تغيّر الراتب؛ احسب التسوية من جديد.",
  ASSIGNEE_NOT_MEMBER: "المكلَّف ليس عضواً هنا.",
  INTERVIEW_TIMES: "يجب أن تنتهي المقابلة بعد بدئها.",
  INTERVIEWER_ROLE: "يجب أن يكون المقابِلون مالكين أو موارد بشرية أو مديرين.",
  EMPLOYMENT_TERMS_REQUIRED: "حدّد شروط التوظيف أولاً.",
  SALARY_REQUIRED: "حدّد الراتب الأساسي أولاً.",
  // Plan 13 (channels and integrations).
  SETTINGS_VERSION_CONFLICT:
    "غيّر شخص آخر هذه الإعدادات. أعد التحميل وحاول مرة أخرى.",
  CHANNEL_NOT_CONFIGURED: "لم تُضبط هذه القناة بعد.",
  RATE_LIMITED: "طلبات كثيرة جداً. انتظر قليلاً وحاول مرة أخرى.",
  INBOUND_PAYLOAD_INVALID: "رُفضت الرسالة الواردة.",
  SSO_NOT_CONFIGURED: "لم يُضبط تسجيل الدخول الموحّد.",
  CHANNEL_DISABLED: "أوقفت شركتك هذه القناة.",
  VERIFY_CODE_INVALID: "الرمز غير صحيح.",
  VERIFY_CODE_EXPIRED: "انتهت صلاحية الرمز. اطلب رمزاً جديداً.",
  OPT_IN_NOT_PENDING: "لا يوجد رمز بانتظار التأكيد. ابدأ من جديد.",
  HOOK_NOT_CONFIGURED: "هذا الربط غير مضبوط.",
  HOOK_SIGNATURE_INVALID: "توقيع الرسالة غير صالح.",
  INBOUND_REFUSED: "رفض صندوق البريد هذه الرسالة.",
  INBOUND_NOT_PENDING: "عولج هذا العنصر من قبل.",
  INBOUND_ATTACHMENT_NOT_KEPT: "لم يُحفظ هذا المرفق.",
  FEED_LIMIT: "لديك الحد الأقصى المسموح من روابط التقويم.",
  SSO_STATE_INVALID: "انتهت صلاحية رابط الدخول. ابدأ من جديد.",
  SSO_FAILED: "فشل الدخول بهذا الحساب.",
  SSO_NOT_LINKED: "هذا الحساب غير مرتبط بمستخدم هنا.",
  SSO_IDENTITY_IN_USE: "هذا الحساب مرتبط بمستخدم آخر.",
  SSO_REQUIRED: "تشترط شركتك تسجيل الدخول الموحّد.",
  SSO_IDENTITY_NOT_ALLOWED: "لا تقبل شركتك هنا إلا حسابات العمل الخاصة بها.",
  SSO_DOMAIN_NOT_VERIFIED: "لم يُعثر على سجل DNS لهذا النطاق بعد. حاول لاحقاً.",
  SSO_DOMAIN_CLAIMED: "تحققت شركة أخرى من هذا النطاق من قبل.",
  LAST_SIGN_IN_METHOD: "أبقِ طريقة واحدة على الأقل لتسجيل الدخول.",
  INVITE_EMAIL_MISMATCH: "بريد هذا الحساب لا يطابق الدعوة.",
  WEBHOOK_URL_NOT_ALLOWED: "هذا العنوان غير مسموح للربط الآلي.",
  WEBHOOK_ENDPOINT_LIMIT: "لديك الحد الأقصى المسموح من عناوين الربط الآلي.",
  WEBHOOK_PAUSED: "عنوان الربط الآلي هذا متوقف مؤقتاً.",
  API_KEY_ROUTE_NOT_ALLOWED: "لا يمكن استخدام مفتاح API هنا.",
  SCOPE_MISSING: "ينقص مفتاح API هذا الإذن المطلوب.",
  API_KEY_REVOKED: "أُلغي مفتاح API هذا.",
  // Plan 7. NEEDS NATIVE REVIEW: every string below.
  FILE_EMPTY: "الملف فارغ.",
  FILE_BASE64_INVALID: "تعذّرت قراءة الملف. ارفعه مرة أخرى.",
  SALARY_LETTER_NEEDS_HR: "الرسائل التي تعرض الراتب يصدرها المالك أو " +
    "الموارد البشرية فقط.",
  FILE_NOT_AVAILABLE: "هذا الملف مستخدم أو رفعه شخص آخر. ارفعه مرة أخرى.",
  DOCUMENT_SLOT_EXISTS: "لدى هذا الموظف مستند من هذا النوع. أضف نسخة " +
    "جديدة بدلاً من ذلك.",
  VERSION_NOT_CURRENT: "توجد نسخة أحدث. افتح آخر نسخة.",
  VERSION_NOT_DRAFT: "لا يُنشر إلا الإصدار المسودة.",
  TEMPLATE_NOT_PUBLISHED: "لا يوجد إصدار منشور لهذا القالب بعد.",
  FILE_TOO_LARGE: "حجم الملف أكبر من 10 ميغابايت.",
  FILE_TYPE_NOT_ALLOWED: "يمكن رفع ملفات PDF وPNG وJPEG فقط.",
  FILE_REJECTED_SCAN: "تم رفض هذا الملف ولم يُحفظ.",
  FILE_SCAN_UNAVAILABLE: "تعذّر فحص الملف. حاول مرة أخرى لاحقاً.",
  MALFORMED_PLACEHOLDER: "أحد الحقول في القالب مكتوب بشكل غير صحيح.",
  UNKNOWN_MERGE_FIELD: "يستخدم القالب حقلاً غير موجود.",
  MERGE_VALUE_MISSING: "بعض البيانات التي تحتاجها الرسالة ناقصة.",
  ARABIC_NOT_REVIEWED: "تحتاج هذه النسخة العربية إلى مراجعة متحدث أصلي " +
    "قبل إصدارها.",
  NOT_ARABIC_TEMPLATE: "المراجعة اللغوية للقوالب العربية فقط.",
  EMPLOYEE_REQUIRED: "اختر موظفاً لهذه الرسالة.",
  OVERRIDE_NOT_ALLOWED: "لا يمكن تغيير هذه القيمة هنا.",
  PDF_RENDERER_UNAVAILABLE: "لا يمكن إنشاء الرسائل الآن. حاول لاحقاً.",
  // NEEDS NATIVE REVIEW: the two strings below.
  PDF_RENDERER_BUSY: "يجري إعداد رسائل كثيرة. حاول مجدداً بعد ثوانٍ.",
  // NEEDS NATIVE REVIEW: the two strings below.
  ACK_NOT_REQUIRED: "لا يطلب هذا المستند تأكيد الاطلاع.",
  FILE_QUOTA_EXCEEDED: "بلغت حد الرفع لهذا اليوم. حاول غداً.",
  ACCOUNT_NOT_FOUND: "لم يُعثر على هذا الحساب.",
  REPORT_RANGE: "اختر نطاق تواريخ يمكن للتقرير تغطيته.",
  SUPPLIER_NOT_FOUND: "لم يُعثر على هذا المورّد.",
  BILL_NOT_FOUND: "لم يُعثر على هذه الفاتورة.",
  SUPPLIER_TRN_TAKEN: "يستخدم مورّد آخر هذا الرقم الضريبي.",
  MODULE_OFF: "هذا الجزء من المنتج غير مفعّل هنا.",
  CRM_NO_SEAT: "مقعدك لا يفتح المبيعات.",
  CRM_READ_ONLY: "مقعدك يقرأ سجلات المبيعات ولا يغيّرها.",
  CRM_NOT_OWNER: "صاحب السجل وحده يغيّره.",
  CRM_MANAGER_ONLY: "مدير المبيعات وحده يفعل ذلك.",
  CRM_SIGN_OWN: "أنت من أعدّه، لذلك يوقّع عليه شخص آخر.",
  CRM_SIGN_ROLE: "يحتاج عرض السعر هذا إلى دور توقيع آخر.",
  CRM_NOT_FOUND: "لم يُعثر على سجل المبيعات هذا.",
  CRM_LEAD_CLOSED: "هذا العميل المحتمل مغلق بالفعل.",
  CRM_OPP_CLOSED: "هذه الفرصة مكسوبة أو خاسرة بالفعل.",
  CRM_QUOTE_STATE: "حالة عرض السعر لا تسمح بذلك.",
  CRM_STAGE_GATE: "ينقص ما تتطلبه المرحلة.",
  CRM_STAGE_UNKNOWN: "هذه المرحلة ليست في القالب.",
  CRM_LOST_REASON_REQUIRED: "اختر سبب الخسارة.",
  CRM_UNKNOWN_CODE: "هذا الاختيار ليس في القالب.",
  CRM_BAD_TEMPLATE: "القالب لا يجتاز فحوصه.",
  CRM_QUOTE_NEEDS_FILES: "أرفق المستندات المطلوبة قبل الإرسال.",
  CRM_TOTAL_TOO_LARGE: "الإجمالي أكبر مما يسمح به النظام.",
  BILL_NOT_DRAFT: "لم تعد هذه الفاتورة مسودة، فلا يمكن تعديلها.",
  BANK_CHANGE_OPEN: "يوجد تغيير في البيانات البنكية لهذا المورّد قيد " +
    "الانتظار.",
  DUPLICATE_NEEDS_REASON: "تبدو هذه الفاتورة مُدخلة من قبل. اذكر سبباً " +
    "للإبقاء عليها.",
  BATCH_BILL_TAKEN: "فاتورة في هذه القائمة موجودة في دفعة أخرى.",
  BATCH_BANK_CHANGED: "تغيّرت البيانات البنكية لمورّد بعد إنشاء هذه " +
    "الدفعة. أعد إنشاءها.",
  BANK_KIND_MISMATCH: "لا تتطابق البيانات البنكية مع نوع الحساب المختار.",
  BILL_HAS_ERRORS: "في هذه الفاتورة أخطاء يجب إصلاحها قبل قيدها.",
  BILL_UNCODED: "يحتاج كل بند إلى حساب قبل قيد الفاتورة.",
  BILL_CURRENCY_NOT_BUILT: "الفواتير بهذه العملة غير متاحة بعد.",
  TAX_CODE_MISMATCH: "رمز الضريبة في البند لا يطابق معاملته الضريبية، أو لا " +
    "يصلح للمشتريات.",
  BILL_IN_PAYMENT_BATCH: "هذه الفاتورة ضمن مقترح دفع. ارفض المقترح قبل " +
    "عكس قيدها.",
  BILL_ON_PAY_ACCOUNT: "لا يمكن قيد فاتورة على حساب الرواتب.",
  TAX_CODE_UNKNOWN: "رمز الضريبة هذا غير معروف.",
  PRECEDING_BILL_INVALID: "الفاتورة التي تتبعها هذه الفاتورة غير صالحة.",
  BATCH_BILL_NOT_BOOKED: "لا تدخل الدفعة إلا الفواتير المقيّدة.",
  BATCH_BANK_MISSING: "لا توجد بيانات بنكية لمورّد في هذه الدفعة.",
  XML_REFUSED: "تعذّرت قراءة ملف XML.",
  READING_REFUSED: "تعذّرت قراءة المستند. أدخل الفاتورة يدوياً.",
  READING_SUPPLIER_UNKNOWN: "المورّد في هذا المستند ليس في قائمتك بعد.",
  MONTH_END_NOT_FOUND: "لم يُعثر على إقفال الشهر هذا.",
  SCHEDULE_NOT_FOUND: "لم يُعثر على هذا الجدول.",
  MONTH_END_EXISTS: "لهذا الشهر إقفال قائم. ارفضه قبل إعداد إقفال آخر.",
  MONTH_END_NOT_WAITING: "إقفال الشهر هذا لا ينتظر قراراً.",
  SCHEDULE_NOT_WAITING: "هذا الجدول لا ينتظر قراراً.",
  DRY_RUN_STALE: "تغيّرت الأرقام منذ إعداد إقفال الشهر هذا. ارفضه وأعدّه " +
    "من جديد.",
  MONTH_END_POSTING_FAILED: "تعذّر قيد أحد قيود نهاية الشهر. لم يُقيَّد " +
    "شيء.",
  MONTH_END_BLOCKED: "يجب إصلاح أمر قبل أن يتابع إقفال الشهر.",
  MONTH_END_ENTITY_SCOPE: "يعمل إقفال الشهر فقط عندما يكون للشركة كيان " +
    "نشط واحد.",
  MONTH_END_LEAVE_TYPE: "أكثر من نوع إجازة معلَّم كإجازة سنوية. أبقِ " +
    "نوعاً واحداً.",
  PROVISION_NEGATIVE: "رصيد مخصّص أقل من صفر، لذلك يتوقف إقفال الشهر.",
  SCHEDULE_SHAPE: "راجع الجدول: يحتاج إلى فئة ومبلغ أكبر من صفر وشهر بدء " +
    "ومدة من شهر إلى 120 شهراً.",

  PAYEE_IBAN_INVALID: "لدى بعض الأشخاص في هذا المسير رقم حساب لا يجتاز " +
    "الفحص. صحّحها ثم ألغِ هذه المسودة وأنشئ المسير من جديد.",
  CHAIN_SIGN_OFF_REQUIRED: "يُوقَّع على هذا المسير خطوة بعد خطوة. استخدم " +
    "خطوة التوقيع التالية بدلاً من ذلك.",
  CORRECTION_NOTHING_TO_FIX: "لا شيء لتصحيحه: لا أحد في هذا المسير " +
    "محجوب وله حساب جديد صالح.",
  CORRECTION_FILE_ISSUED: "يوجد ملف صالح لهذا المسير، لذلك لا يمكن " +
    "تصحيح حساباته. لا يُسحب المسير: أي تغيير الآن هو تصحيح لاحق أو " +
    "تسوية في مسير الشهر القادم.",
  RUN_PEOPLE_NOT_COMPUTED: "تعذّر احتساب بعض الأشخاص في هذا المسير. " +
    "ألغِ المسودة وأصلح مدخلاتهم ثم أنشئ المسير من جديد.",
  RUN_ABSENCE_UNDECIDED: "بعض أيام الغياب بلا قرار بعد. اتخذ قرارًا " +
    "لكل يوم، ثم ألغِ المسودة وأنشئ المسير من جديد.",
  LEDGER_ENTITY_REQUIRED: "تُرحَّل الرواتب إلى كيان دفتر واحد نشط، ولدى " +
    "هذه الشركة عدة كيانات. أبقِ كيانًا واحدًا نشطًا ثم وقّع من جديد.",
  FILE_HELD_PAYEES: "لدى بعض الأشخاص لا يوجد حساب دفع، لذلك لا يُنشأ " +
    "الملف. عالج حساباتهم أولًا أو غيّر سياسة غياب الحساب.",
  FILE_SECOND_PERSON_REQUIRED: "يجب أن ينشئ هذا الملف شخص ثانٍ غير من " +
    "أعدّ المسير.",
  RUN_PERIOD_FUTURE: "لا يمكن دفع شهر يلي الشهر الحالي بعد.",
  RUN_PERIOD_OUT_OF_ORDER: "تم التوقيع على شهر أحدث بالفعل. أكّد أنك " +
    "تقصد شهرًا أسبق لإنشاء هذا المسير.",
  CORRECTION_PENDING: "يوجد تصحيح لهذا المسير بانتظار شخص ثانٍ.",
  CORRECTION_INPUTS_CHANGED: "تغيّر الحساب المخزَّن بعد طلب هذا " +
    "التصحيح. ارفضه واطلبه من جديد.",
  CORRECTION_NOT_OPEN: "تم البتّ في هذا التصحيح من قبل.",
  FILE_SUPERSEDED: "حلّ ملف أحدث محلّ هذا الملف. افتح الملف الحالي " +
    "للمسير.",
  MONITOR_REPORT_HAS_DATA: "ما زال تقرير الخطأ يحمل بيانات شخصية، لذلك " +
    "لم يُحفظ.",
  MONITOR_RULES_INVALID: "قواعد التنبيه هذه غير صالحة. راجع كل قاعدة.",
  MONITOR_RULES_CHANGED: "تغيّرت قواعد التنبيه منذ فتحتها. أعد التحميل " +
    "وحاول مرة أخرى.",
  WARNING_NOT_BOOKED: "لم يعد هذا الإشعار بانتظار قرار.",
  WARNING_NOT_ISSUED: "تحتاج هذه الخطوة إلى خطاب محفوظ في الملف.",
  WARNING_STATEMENT_REQUIRED: "سجّل أقوال الشخص قبل حفظ الخطاب.",
  WARNING_EVIDENCE_USED: "أحد هذه التواريخ جزء من إشعار سابق لهذا " +
    "الشخص.",
  WARNING_GRIEVANCE_EXISTS: "قُدّم تظلّم ضد هذا الخطاب من قبل.",
  WARNING_GRIEVANCE_NOT_OPEN: "لا يوجد تظلّم بانتظار الرد.",
  WARNING_SETTINGS_CHANGED: "تغيّرت قواعد الإنذار منذ فتحتها. أعد " +
    "التحميل وحاول مرة أخرى.",
  WARNING_NO_SUGGESTION: "لا تقترح القواعد خطابًا لهذا الشخص الآن.",
  WARNING_SANCTION_OVER_LIMIT: "عدد الأيام أعلى من الحد الذي فُحص " +
    "مقابله.",
  WARNING_SETTINGS_INVALID: "قواعد الإنذار هذه غير صالحة. راجع كل قاعدة.",
  JUSTIFICATION_EXISTS: "لهذا اليوم سبب مسجّل من قبل.",
  JUSTIFICATION_DECIDED: "تم البتّ في هذا السبب من قبل.",
  MESSAGING_PHONE_INVALID: "رقم الهاتف هذا غير صالح.",
  MESSAGING_NO_EMPLOYEE: "ليس لديك سجل موظف للاشتراك به.",
  MESSAGING_NOT_OPTED_IN: "لم يشترك هذا الشخص من هاتفه.",
  MESSAGING_KIND_OFF: "أوقفت الشركة هذا الإشعار.",
  MESSAGING_PARAMS: "يحتاج هذا الإشعار إلى شهر أو تواريخ ليُرسل.",
  MESSAGING_SETTINGS_CHANGED: "تغيّرت الإعدادات منذ فتحتها. أعد " +
    "التحميل وحاول مرة أخرى.",
  PRIVACY_REMOVAL_OFF: "الحذف عند الطلب متوقف في سياسة الشركة.",
  PRIVACY_REMOVAL_DECIDED: "صدر قرار في هذا الطلب بالفعل.",
  IP_NOT_ALLOWED: "تسجيل الدخول مسموح فقط من شبكات الشركة. هذا العنوان ليس " +
    "في القائمة التي وضعتها تقنية المعلومات.",
  IP_LOCKOUT: "الحفظ متوقف. حفظ هذه القائمة سيمنع عنوانك من تسجيل الدخول. " +
    "أضف شبكة تشمله أولاً.",
  IP_BAD_CIDR: "استخدم عنوانًا وحجمًا، مثل 10.20.0.0/24. يجب أن تكون البتات " +
    "بعد الحجم صفرًا.",
  SMS_CODE_WRONG: "الرمز غير صحيح. حاول مرة أخرى.",
  SMS_CODE_EXPIRED: "انتهت صلاحية هذا الرمز. أرسل رمزًا جديدًا.",
  SMS_CODE_LOCKED: "محاولات كثيرة. أرسل رمزًا جديدًا للبدء من جديد.",
  SMS_CODE_RESEND_SOON: "انتظر لحظة قبل إرسال رمز آخر.",
  SMS_SIGNIN_OFF: "تسجيل الدخول برمز الهاتف غير متاح هنا.",
  SMS_SIGNIN_NO_PHONE: "لا يوجد رقم هاتف مسجل لهذا الشخص، لذا لا يمكن إرسال " +
    "رمز.",
};

declare module "../types" {
  interface ArCatalogParts { errors: typeof errors }
}
