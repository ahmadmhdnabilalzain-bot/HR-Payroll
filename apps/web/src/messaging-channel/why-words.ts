// NEEDS NATIVE REVIEW: the Arabic texts are authored by Claude.

/** Why a step was refused, one sentence per stable code. */
export const WHY_WORDS = {
  "why.MSG_NOT_CONNECTED": ["The messaging app is not connected.",
    "تطبيق المراسلة غير موصول."],
  "why.MSG_PHONE_FORMAT": ["Write the number with its country code, " +
    "for example +971 50 000 0042.",
  "اكتب الرقم مع رمز الدولة، مثل 0042 000 50 971+."],
  "why.MSG_PHONE_NOT_DEMO": ["This is a demo. Use a demo number from " +
    "+971 50 000 0000 to +971 50 000 9999.",
  "هذا عرض تجريبي. استخدم رقمًا تجريبيًا من 0000 000 50 971+ إلى " +
    "9999 000 50 971+."],
  "why.MSG_PARAM_MISSING": ["The message is missing a part.",
    "الرسالة ينقصها جزء."],
  "why.MSG_PARAM_UNKNOWN": ["The message has a part it may not carry.",
    "في الرسالة جزء لا يجوز أن تحمله."],
  "why.MSG_PARAM_AMOUNT": ["A message may not carry an amount.",
    "لا يجوز أن تحمل الرسالة مبلغًا."],
  "why.MSG_PARAM_EMPTY": ["A part of the message is empty.",
    "جزء من الرسالة فارغ."],
  "why.MSG_SEQ_INVALID": ["The delivery number is not valid.",
    "رقم التسليم غير صالح."],
  "why.MSG_ONLY_SELF": ["Only the person can do this for their own " +
    "phone.", "الشخص وحده يستطيع فعل ذلك لهاتفه."],
  "why.MSG_ALREADY_ON": ["Notices are already on.",
    "الإشعارات مفعّلة بالفعل."],
  "why.MSG_NOT_PENDING": ["Nothing waits for confirmation.",
    "لا شيء بانتظار التأكيد."],
  "why.MSG_CONFIRM_MISMATCH": ["Those are not the last four digits of " +
    "the number you gave.",
  "هذه ليست آخر أربعة أرقام من الرقم الذي أدخلته."],
  "why.MSG_NOT_CONSENTED": ["The number is not the one the person " +
    "confirmed.", "الرقم ليس الرقم الذي أكّده الشخص."],
  "why.MSG_NOTICE_OFF": ["This type of notice is off in Setup.",
    "هذا النوع من الإشعارات متوقف في الإعدادات."],
  "why.MSG_NOT_OPTED_IN": ["This person has not turned notices on.",
    "لم يفعّل هذا الشخص الإشعارات."],
  "why.MSG_NOTHING_QUEUED": ["No delivery is waiting for a status.",
    "لا توجد عملية تسليم بانتظار الحالة."],
  "why.MSG_CHANNEL_NOT_DEMO": ["The channel is not the Demo channel.",
    "القناة ليست القناة التجريبية."],
  "why.MSG_CONSENT_VERSION": ["That is not the current consent text.",
    "هذا ليس نص الموافقة الحالي."],
} as const satisfies Record<string, readonly [string, string]>;
