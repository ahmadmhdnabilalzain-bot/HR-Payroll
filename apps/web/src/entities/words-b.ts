// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
import { AR_LED, EN_LED } from "./b-words-led";
import { AR_PAY, EN_PAY } from "./b-words-pay";

export const EN_B: Record<string, string> = {
  "b.cancel": "Cancel", "b.explain": "How this is worked out",
  "b.rate.title": "Exchange rates",
  "b.rate.honest": "Rates are entered by a person from a source they " +
    "name. There is no live feed.",
  "b.rate.latest": "Latest per currency",
  "b.rate.none": "No rate yet", "b.rate.asOf": "Dated {date}",
  "b.rate.add": "Add a rate", "b.rate.addGo": "Add rate",
  "b.rate.ccy": "Currency", "b.rate.date": "Date",
  "b.rate.value": "Rate (dirhams for one unit)",
  "b.rate.source": "Source",
  "b.rate.readOnly": "Your seat reads the rates; the Finance officer " +
    "enters them.",
  "b.rate.filter": "Show currency", "b.rate.allCcy": "All currencies",
  "b.rate.table": "Exchange rates, newest first",
  "b.rate.valueCol": "Rate (AED for 1)", "b.rate.by": "Entered by",
  "b.rate.byOn": "{who}, {on}", "b.rate.sample": "Sample row",
  "b.rate.status": "Status", "b.rate.action": "Action",
  "b.rate.st.force": "In force today", "b.rate.st.superseded": "Superseded",
  "b.rate.st.voided": "Voided", "b.rate.st.later": "Dated later",
  "b.rate.void": "Void", "b.rate.voidGo": "Void rate",
  "b.rate.reason": "Reason for voiding",
  "b.rate.reasonErr": "Say why the rate is voided.",
  "b.rate.voidedWhy": "Voided: {reason}",
  ...EN_PAY, ...EN_LED,
};
export const AR_B: Record<string, string> = {
  "b.cancel": "إلغاء", "b.explain": "كيف حُسب هذا",
  "b.rate.title": "أسعار الصرف",
  "b.rate.honest": "يُدخل الأسعار شخص من مصدر يسميه. لا يوجد تغذية " +
    "مباشرة.",
  "b.rate.latest": "آخر سعر لكل عملة",
  "b.rate.none": "لا يوجد سعر بعد", "b.rate.asOf": "بتاريخ {date}",
  "b.rate.add": "أضف سعرًا", "b.rate.addGo": "أضف السعر",
  "b.rate.ccy": "العملة", "b.rate.date": "التاريخ",
  "b.rate.value": "السعر (بالدرهم للوحدة الواحدة)",
  "b.rate.source": "المصدر",
  "b.rate.readOnly": "مقعدك يقرأ الأسعار؛ ويُدخلها موظف المالية.",
  "b.rate.filter": "اعرض العملة", "b.rate.allCcy": "كل العملات",
  "b.rate.table": "أسعار الصرف، الأحدث أولًا",
  "b.rate.valueCol": "السعر (درهم لكل 1)", "b.rate.by": "أدخله",
  "b.rate.byOn": "{who}، {on}", "b.rate.sample": "صف تجريبي",
  "b.rate.status": "الحالة", "b.rate.action": "الإجراء",
  "b.rate.st.force": "ساري اليوم", "b.rate.st.superseded": "حلّ محله غيره",
  "b.rate.st.voided": "ملغى", "b.rate.st.later": "بتاريخ لاحق",
  "b.rate.void": "إلغاء", "b.rate.voidGo": "ألغِ السعر",
  "b.rate.reason": "سبب الإلغاء",
  "b.rate.reasonErr": "اذكر سبب إلغاء السعر.",
  "b.rate.voidedWhy": "ملغى: {reason}",
  ...AR_PAY, ...AR_LED,
};
