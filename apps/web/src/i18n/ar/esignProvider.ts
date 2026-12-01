// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { esignProvider as en } from "../en/esignProvider";
import type { ArOf } from "../types";

export const esignProvider: ArOf<typeof en> = {
  // ---- registry and switch (Setup) ----
  setupTitle: "مزودو التوقيع",
  setupLede: "يمكن توقيع المستندات عبر خدمة توقيع خارجية. يبقى التوقيع " +
    "المدمج هو الخيار الافتراضي والبديل.",
  registryTitle: "سجل المزودين",
  registryLede: "يُدرج كل مزود مع نوع الاتصال الذي يستخدمه.",
  providerName: "مزود توقيع تجريبي",
  connectorName: "موصل تجريبي",
  providerNote: "لا يتصل الموصل التجريبي بأي خدمة توقيع. الأظرف والحالات " +
    "والملفات الموقعة خيالية.",
  switchLabel: "استخدام مزودي التوقيع",
  switchOn: "مفعّل",
  switchOff: "متوقف",
  switchHelp: "الوضع المتوقف هو الافتراضي. عند الإيقاف يُوقَّع كل مستند " +
    "بالطريقة المدمجة.",
  offLine: "مزودو التوقيع متوقفون. تُوقَّع المستندات بالطريقة المدمجة.",
  toastOn: "مزودو التوقيع مفعّلون.",
  toastOff: "مزودو التوقيع متوقفون.",
  // ---- sending ----
  sendTitle: "إرسال للتوقيع",
  sendLede: "اختر المسار لكل مستند ثم أرسله. الإرسال الذي لا يمكن إتمامه " +
    "يُحفظ بالطريقة المدمجة مع السبب.",
  sendNone: "لا توجد مستندات بانتظار التوقيع.",
  colDocument: "المستند",
  colRoute: "المسار",
  chainLabel: "ترتيب التوقيع",
  routeProvider: "مزود توقيع تجريبي",
  routeBuiltIn: "التوقيع المدمج",
  sendButton: "إرسال",
  sentToast: "أُرسل. الظرف {id}.",
  keptToast: "أُبقي على التوقيع المدمج.",
  sentLine: "أُرسل إلى مزود التوقيع التجريبي، الظرف {id}.",
  keptLine: "بالتوقيع المدمج: {reason}.",
  reasonChosen: "تم اختيار الطريقة المدمجة",
  reasonSwitchedOff: "مزودو التوقيع متوقفون",
  reasonUnavailable: "الموصل لا يستجيب",
  reasonSendFailed: "رفض المزود الإرسال",
  openBuiltIn: "التوقيع بالطريقة المدمجة",
  sendAgain: "إعادة الإرسال إلى المزود",
  // ---- status ----
  statusTitle: "حالة التوقيع",
  statusLede: "كل مستند أُرسل للتوقيع، مع موضع ظرفه الحالي.",
  statusEmpty: "لم يُرسل أي مستند للتوقيع بعد.",
  colState: "حالة المزود",
  colChanged: "آخر تغيير",
  stateSent: "أُرسل",
  stateViewed: "عُرض",
  stateSigned: "موقّع",
  stateBuiltIn: "مدمج",
  outCount: "خارج للتوقيع",
  outWhy: "لماذا هذا الرقم",
  outWhyText: "يحسب المستندات التي ذهب آخر إرسال لها إلى المزود ولم " +
    "تُوقَّع بعد.",
  panelProvider: "المزود",
  panelEnvelope: "الظرف",
  panelRoute: "المسار",
  panelState: "الحالة",
  panelChecks: "فحوصات الحالة: {n}",
  checkStatus: "فحص الحالة",
  checkNote: "كل فحص يقدّم العرض خطوة: أُرسل ثم عُرض ثم موقّع.",
  checksWhy: "كل فحص يضيف واحداً إلى العدد. يتقدم العرض التجريبي خطوة " +
    "مع كل فحص.",
  statusToast: "تم فحص الحالة: {state}.",
  signedFile: "الملف الموقّع",
  signedFileNote: "نسخة تجريبية بنص عادي، محفوظة مع المستند.",
  certTitle: "سجل الشهادة",
  certNote: "سجل للتبادل. وليس شهادة مؤهلة.",
  certFingerprint: "البصمة (بصمة تجريبية ثابتة)",
  certSigners: "الموقّعون",
  signedAt: "وُقّع {date}، {time}",
  certRecorded: "سُجّل {date}، {time}",
  sentAt: "أُرسل {date}، {time}",
  historyTitle: "السجل",
  historyNote: "يبقى كل إرسال وفحص مسجلاً. يُستبدل الظرف الأقدم بإرسال " +
    "أحدث.",
  superseded: "مستبدل",
  current: "الحالي",
  notFound: "لا يوجد سجل توقيع لهذا المستند.",
};

declare module "../types" {
  interface ArCatalogParts { esignProvider: typeof esignProvider }
}
