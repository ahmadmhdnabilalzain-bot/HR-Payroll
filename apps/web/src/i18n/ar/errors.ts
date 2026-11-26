// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { errors as en } from "../en/errors";
import type { ArOf } from "../types";
import { timeErrors } from "./errors-time";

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
  MFA_ENROLMENT_REQUIRED: "أضف تطبيق مصادقة إلى حسابك أولًا.",
  SOD_VIOLATION: "لا يمكنك اعتماد شيء أنشأته بنفسك. يجب أن يعتمده شخص " +
    "آخر.",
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
  RUN_NOT_APPROVED: "اعتمد مسير الرواتب قبل إعداد ملف الرواتب.",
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
  EMPLOYEE_BANK_MISSING: "بعض الموظفين بلا بيانات بنكية.",
  SIF_GENERATION_FAILED: "تعذر إعداد ملف الرواتب.",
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
  NOT_AN_APPROVER: "لست من المعتمدين لهذه الخطوة.",
  APPROVER_NEEDED_LATER: "أنت مطلوب لخطوة لاحقة، لذا يجب أن يعتمد " +
    "هذه الخطوة شخص آخر.",
  APPROVAL_NOT_PENDING: "هذا الاعتماد مغلق بالفعل.",
  APPROVAL_STEP_CHANGED: "تقدّم هذا الاعتماد في الأثناء. حدّث الصفحة " +
    "وراجعه مرة أخرى.",
  CHAIN_VERSION_CONFLICT: "غيّر شخص آخر سلسلة الاعتماد. حدّث الصفحة " +
    "وحاول مرة أخرى.",
  CATEGORY_CODE_TAKEN: "يوجد تصنيف مصروفات يستخدم هذا الرمز بالفعل.",
  POLICY_VERSION_CONFLICT: "غيّر شخص آخر سياسة المصروفات. حدّث الصفحة " +
    "وحاول مرة أخرى.",
  CLAIM_NOT_EDITABLE: "لم يعد من الممكن تعديل هذه المطالبة.",
  CLAIM_NOT_CANCELLABLE: "لم يعد من الممكن إلغاء هذه المطالبة.",
  RECEIPT_TOO_LARGE: "حجم الإيصال أكبر من 5 ميغابايت.",
  RECEIPT_TYPE_NOT_ALLOWED: "يجب أن تكون الإيصالات ملفات JPEG أو PNG أو " +
    "PDF.",
  NO_ELIGIBLE_APPROVER: "لا يوجد شخص آخر يمكنه الاعتماد. أضف مالكًا " +
    "آخر أو مستخدم موارد بشرية أو معتمدًا أولًا.",
  CHAIN_INVALID: "سلسلة الاعتماد غير صالحة. راجع المستويات والمعتمدين.",
  RECEIPT_TYPE_MISMATCH: "نوع الملف لا يطابق محتواه.",
  POLICY_INVALID: "سياسة المصروفات غير صالحة. راجع الصفوف المحددة.",
  CANCEL_NOTE_REQUIRED: "أضف ملاحظة لإلغاء مطالبة معتمدة.",
  CLAIM_PROBLEMS: "في المطالبة مشكلات. صحّح البنود المحددة.",
  RECEIPT_QUOTA_EXCEEDED: "رُفع عدد كبير من الإيصالات اليوم. حاول غدًا " +
    "أو اطلب من الموارد البشرية رفع الحد.",
  EXCLUDED_CLAIM_INVALID: "لا يمكن استبعاد إلا المطالبات المعتمدة التي " +
    "تنتظر الدفع من المسير.",
  ...timeErrors,
  // Plan 8 (hiring, onboarding, tasks, exits, goals).
  TASK_TRANSITION: "لا يمكن نقل هذه المهمة إلى تلك الحالة.",
  REQUISITION_NOT_OPEN: "طلب التوظيف هذا غير مفتوح.",
  CANDIDATE_EXISTS: "يوجد مرشح بهذا البريد الإلكتروني.",
  APPLICATION_EXISTS: "تقدّم هذا المرشح هنا من قبل.",
  APPLICATION_CLOSED: "هذا الطلب مغلق.",
  SCORECARD_EXISTS: "أرسلت بطاقة تقييم لهذا من قبل.",
  APPLICATION_NOT_AT_OFFER: "انقل الطلب إلى مرحلة العرض أولاً.",
  OFFER_EXISTS: "لهذا الطلب عرض قائم.",
  OFFER_NOT_APPROVED: "لم يُعتمد العرض بعد.",
  OFFER_EXPIRED: "انتهت صلاحية العرض قبل تاريخ الرد.",
  OFFER_NOT_WITHDRAWABLE: "لم يعد ممكناً سحب هذا العرض.",
  OFFER_NOT_ACCEPTED: "لا يتحول إلى تعيين إلا العرض المقبول.",
  EXIT_EXISTS: "لهذا الشخص طلب خروج مفتوح.",
  EXIT_NOT_APPROVED: "اعتمد طلب الخروج أولاً.",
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
  MALFORMED_PLACEHOLDER: "أحد الحقول في القالب مكتوب بشكل غير صحيح.",
  UNKNOWN_MERGE_FIELD: "يستخدم القالب حقلاً غير موجود.",
  MERGE_VALUE_MISSING: "بعض البيانات التي تحتاجها الرسالة ناقصة.",
  ARABIC_NOT_REVIEWED: "تحتاج هذه النسخة العربية إلى مراجعة متحدث أصلي " +
    "قبل إصدارها.",
  NOT_ARABIC_TEMPLATE: "المراجعة اللغوية للقوالب العربية فقط.",
  EMPLOYEE_REQUIRED: "اختر موظفاً لهذه الرسالة.",
  OVERRIDE_NOT_ALLOWED: "لا يمكن تغيير هذه القيمة هنا.",
  PDF_RENDERER_UNAVAILABLE: "لا يمكن إنشاء الرسائل الآن. حاول لاحقاً.",
  TAX_PROFILE_VERSION_CONFLICT:
    "غيّر شخص آخر الملف الضريبي؛ أعد التحميل وحاول مرة أخرى.",
  TAX_CATEGORY_CODE_TAKEN: "رمز الفئة الضريبية مستخدم بالفعل.",
  TAX_CATEGORY_NOT_FOUND: "لم يتم العثور على الفئة الضريبية.",
  TAX_PROFILE_INCOMPLETE: "أكمل الملف الضريبي أولاً.",
  VAT_DOCUMENT_DUPLICATE: "يوجد مستند بهذا الرقم بالفعل.",
  VAT_DOCUMENT_INVALID: "راجع المستند: بعض الأرقام لا تناسب فئته.",
  VAT_DOCUMENT_VOIDED: "هذا المستند ملغى ولا يمكن تغييره.",
  VAT_DOCUMENT_LINKED: "هذا المستند ناتج عن فاتورة إلكترونية ولا يمكن تغييره.",
  PERIOD_FILED:
    "فترة ضريبة القيمة المضافة هذه مسجلة كمقدّمة؛ أضف تصحيحاً في فترة مفتوحة.",
  ASSESSMENT_NOT_PURCHASE: "يمكن تقييم مستندات الشراء النشطة فقط.",
  POLICY_REFERENCE_REQUIRED: "أدخل مرجع السياسة لشروط السياسة.",
  UNKNOWN_CONDITION: "أحد الشروط لا ينتمي إلى هذه الحالة.",
  PERIOD_NOT_FOUND: "هذه ليست فترة ضريبية في تقويمك.",
  PERIOD_IN_FUTURE: "لم تنته هذه الفترة الضريبية بعد.",
  RETURN_FILED: "هذا الإقرار مسجل كمقدّم ولا يمكن تغييره.",
  RETURN_INCOMPLETE: "الإقرار غير مكتمل؛ أصلح المشكلات المذكورة أولاً.",
  RETURN_STALE: "تغيّرت المستندات منذ آخر احتساب؛ احسب مرة أخرى.",
  PERIOD_OVERLAPS_FILED: "تتداخل هذه الفترة مع إقرار مسجل كمقدّم.",
  RETURN_AMOUNT_TOO_LARGE: "مجموع أحد الخانات أكبر من أن يُعرض.",
  CT_PERIOD_INVALID: "لا يمكن احتساب فترة ضريبة الشركات هذه.",
  CT_PERIOD_TAKEN: "توجد ورقة عمل لهذه الفترة بالفعل.",
  CT_VERSION_CONFLICT:
    "غيّر شخص آخر ورقة العمل هذه؛ أعد التحميل وحاول مرة أخرى.",
  CT_FINAL: "ورقة العمل هذه نهائية ولا يمكن تغييرها.",
  CT_NO_INPUTS: "أدخل الأرقام المحاسبية أولاً.",
  READINESS_VERSION_CONFLICT:
    "غيّر شخص آخر متتبع الجاهزية؛ أعد التحميل وحاول مرة أخرى.",
  PROVIDER_NOT_CONFIGURED: "لا يوجد مزوّد خدمة فوترة إلكترونية متصل.",
  EINVOICE_INVALID: "راجع الفاتورة: بعض البنود غير متطابقة.",
  EINVOICE_NOT_DRAFT: "تم إرسال هذه الفاتورة بالفعل.",
  EINVOICE_NUMBER_TAKEN: "توجد فاتورة بهذا الرقم بالفعل.",
  EINVOICE_BUYER_NO_PARTICIPANT:
    "يحتاج المشتري إلى رقم تسجيل ضريبي قبل الإرسال.",
  TAX_GROUP_TIN_NOT_USABLE:
    "أدخل رقم تعريفك للفوترة الإلكترونية بصفتك عضواً في مجموعة ضريبية.",
  EINVOICE_NOT_INBOUND: "يمكن مطابقة الفواتير المستلمة فقط.",
  MATCH_TAKEN: "تمت مطابقة هذا الشراء مع فاتورة أخرى بالفعل.",
  ALREADY_MATCHED: "تمت مطابقة هذه الفاتورة بالفعل.",
  NOT_MATCHED: "هذه الفاتورة غير مطابقة.",
  POSSIBLE_DUPLICATE_PURCHASE:
    "قد يكون هذا المستند مسجلاً كمشترى؛ أكّد أنه ليس مكرراً.",
  CALENDAR_OVERLAPS_FILED: "سيقسم هذا التقويم فترة مسجلة كمقدّمة.",
  CT_PERIOD_OVERLAP: "تتداخل هذه الفترة مع ورقة عمل أخرى.",
};
