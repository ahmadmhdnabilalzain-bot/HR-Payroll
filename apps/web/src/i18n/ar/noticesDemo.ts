// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { noticesDemo as en } from "../en/noticesDemo";
import type { ArOf } from "../types";

export const noticesDemo: ArOf<typeof en> = {
  matrixTitle: "الإشعارات وأين تصل إليك",
  matrixLede: "اختر لكل نوع من الإشعارات قائمة التطبيق والبريد الإلكتروني. " +
    "الإشعارات الأساسية تصل إليك عبر القناتين دائماً، ولا يمكنك " +
    "إيقافها.",
  colNotice: "الإشعار",
  colInApp: "داخل التطبيق",
  colEmail: "البريد الإلكتروني",
  colChat: "الدردشة",
  required: "أساسي",
  chatOff: "غير متصل: يمكن ربط موصل دردشة هنا",
  demoTag: "تجريبي",
  digestTitle: "الملخص",
  digestLede: "الفوري يرسل كل إشعار عند حدوثه. الملخص اليومي يجمع " +
    "إشعاراتك المحجوزة في رسالة بريد واحدة الساعة {time} بتوقيت الإمارات.",
  digestImmediate: "فوري",
  digestDaily: "ملخص يومي",
  heldRule: "تُرسل الرسائل المحجوزة عند انتهاء ساعات الهدوء. الإشعارات " +
    "الأساسية لا تُحجز أبداً، لا في ساعات الهدوء ولا في الملخص.",
  requiredNote: "إشعار أساسي: لا يمكنك إيقاف هذا النوع.",
  unsubscribe: "إلغاء الاشتراك في هذا النوع عبر البريد",
  unsubscribed: "تم إلغاء الاشتراك. لن تصلك هذا النوع عبر البريد.",
  footerOptional: "تصلك هذه الرسالة لأنك اخترتها عبر البريد.",
  openLink: "افتح في التطبيق",
  channelsTitle: "حالة القنوات",
  chInApp: "داخل التطبيق: مفعّل للجميع؛ لا يمكن إيقاف الإشعارات " +
    "الأساسية.",
  chEmail: "البريد الإلكتروني: يعمل فقط إذا كان مفتاح الشركة أعلاه مفعلاً.",
  chChat: "الدردشة: غير متصلة. لا يُرسل أي شيء عبر الدردشة.",
  chDigest: "وقت الملخص اليومي: {time} (بتوقيت الإمارات).",
  logChannel: "القناة",
  chAll: "كل القنوات",
  chEmailOnly: "البريد الإلكتروني",
  chChatOnly: "الدردشة",
  chatEmpty: "الدردشة غير متصلة، لذلك لا تُسجَّل إشعارات دردشة.",
  mailOff: "صندوق البريد التجريبي غير مفعّل لشركتك.",
  chatTrafficLeave: "طلب الإجازة الخاص بـ{name} بانتظار قرار.",
  chatTrafficOpen: "افتح التطبيق للتوقيع عليه أو رفضه.",
  chatTrafficPapers: "ينتهي {paper} الخاص بـ{name} في {date}. يرجى إرسال " +
    "النسخة المجددة إلى الموارد البشرية.",
};

declare module "../types" {
  interface ArCatalogParts { noticesDemo: typeof noticesDemo }
}
