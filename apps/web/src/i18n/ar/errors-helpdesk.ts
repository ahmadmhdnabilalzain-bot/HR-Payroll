// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { helpdeskErrors as en } from "../en/errors-helpdesk";

export const helpdeskErrors: Record<keyof typeof en, string> = {
  HELPDESK_READ_ONLY: "مقعدك يقرأ مكتب الخدمة ولا يغيّره.",
  HELPDESK_MANAGER_ONLY: "مدير مكتب الخدمة وحده يفعل ذلك.",
  HELPDESK_AGENT_ONLY: "العاملون على التذاكر وحدهم يفعلون ذلك.",
  HELPDESK_STAFF_ONLY: "مقعدك يفتح طلبات الموظفين ويراها فقط.",
  HELPDESK_NOT_FOUND: "لم يُعثر على التذكرة أو الطابور أو السياسة.",
  HELPDESK_TICKET_CLOSED: "هذه التذكرة مغلقة.",
  HELPDESK_BAD_TRANSITION: "لا يمكن نقل التذكرة إلى هذه الحالة من " +
    "حالتها الحالية.",
  HELPDESK_SURVEY_STATE: "لا يوجد استبيان مفتوح على هذه التذكرة.",
  HELPDESK_NO_QUEUE: "لا يوجد طابور لهذا النوع من التذاكر بعد.",
  HELPDESK_QUEUE_KIND: "هذا الطابور للنوع الآخر من التذاكر.",
  HELPDESK_NOT_MEMBER: "هذا الشخص ليس عضواً في الشركة أو في الطابور.",
  HELPDESK_BAD_QUEUE: "يحتاج الطابور إلى اسم ومسؤول من بين أعضائه.",
  HELPDESK_BAD_POLICY: "اختر سياسة موجودة؛ يحتاج كل مستوى أولوية إلى " +
    "هدف للرد الأول وهدف أطول للحل.",
  HELPDESK_BAD_SETTINGS: "يجب أن يفتح المكتب قبل أن يغلق.",
};
