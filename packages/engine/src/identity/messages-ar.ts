// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { MessageSet } from "./messages";

export const AR: MessageSet = {
  IDENTITY_EMAIL_UNVERIFIED: "لا يوجد بريد إلكتروني صالح ومؤكد.",
  IDENTITY_DOMAIN_NOT_ALLOWED: "النطاق {domain} غير مسموح به.",
  IDENTITY_WRONG_TENANT: "الرمز صادر من دليل آخر.",
  IDENTITY_NO_SUBJECT: "لم يرسل المزوّد {claim}.",
  IDENTITY_TOKEN_INVALID: "الرمز بلا وقت إصدار.",
  IDENTITY_TOKEN_FROM_FUTURE: "صدر الرمز قبل الوقت الحالي بـ {seconds} ثانية.",
  IDENTITY_TOKEN_TOO_OLD: "صدر الرمز منذ {seconds} ثانية.",
  SCIM_BODY_NOT_USER: "يجب أن يكون المحتوى مستخدم SCIM.",
  SCIM_USERNAME_INVALID: "يجب أن يكون userName عنوان بريد إلكتروني.",
  SCIM_USERNAME_REQUIRED: "userName مطلوب.",
  SCIM_PATCH_BODY_INVALID: "يجب أن يكون المحتوى PatchOp من SCIM.",
  SCIM_OP_UNSUPPORTED: "العملية {op} غير مدعومة.",
  SCIM_OP_UNKNOWN: "عملية غير معروفة {op}.",
  SCIM_OP_NOT_OBJECT: "يجب أن تكون كل عملية كائناً.",
  SCIM_FILTER_UNSUPPORTED:
    "المدعوم فقط مرشحا userName eq وexternalId eq.",
  SCIM_GROUP_FILTER_UNSUPPORTED:
    "المدعوم فقط مرشحا displayName eq وexternalId eq.",
  SCIM_BODY_NOT_GROUP: "يجب أن يكون المحتوى مجموعة.",
  SCIM_TOO_MANY_MEMBERS: "عدد الأعضاء كبير جداً في طلب واحد.",
  SCIM_DISPLAYNAME_INVALID: "displayName مطلوب (256 حرفاً كحد أقصى).",
  SCIM_PATH_UNSUPPORTED: "العملية {op} {path} غير مدعومة.",
};
