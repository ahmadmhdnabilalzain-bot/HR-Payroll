/**
 * Copy for the Demo provider. Each entry is [English, Arabic].
 * The English must never claim authority, accreditation, acceptance or
 * validity by any authority.
 */
export const WORDS = {
  banner: [
    "Demo only: no network. Nothing is sent to any authority.",
    // NEEDS NATIVE REVIEW
    "عرض توضيحي فقط: لا توجد شبكة. لا يُرسل شيء إلى أي جهة رسمية.",
  ],
  exchanged: [
    "Exchanged through the Demo provider.",
    // NEEDS NATIVE REVIEW
    "تم التبادل عبر المزود التجريبي.",
  ],
  switchOff: [
    "Exchange is switched off. Nothing was sent or recorded.",
    // NEEDS NATIVE REVIEW
    "التبادل متوقف. لم يُرسل شيء ولم يُسجَّل شيء.",
  ],
  queued: [
    "Queued in the Demo provider.",
    // NEEDS NATIVE REVIEW
    "في الانتظار لدى المزود التجريبي.",
  ],
  acceptedForExchange: [
    "Accepted for exchange in the Demo provider.",
    // NEEDS NATIVE REVIEW
    "مقبولة للتبادل لدى المزود التجريبي.",
  ],
  rejected: [
    "Rejected by the Demo provider.",
    // NEEDS NATIVE REVIEW
    "مرفوضة من المزود التجريبي.",
  ],
  notReady: [
    "Not ready to send. Fix the points listed first.",
    // NEEDS NATIVE REVIEW
    "الفاتورة غير جاهزة للإرسال. أصلح النقاط المذكورة أولاً.",
  ],
  alreadySent: [
    "This invoice number was sent before.",
    // NEEDS NATIVE REVIEW
    "سبق إرسال رقم هذه الفاتورة.",
  ],
  draft: [
    "Draft supplier bill. Not booked.",
    // NEEDS NATIVE REVIEW
    "مسودة فاتورة مورد. غير مُرحَّلة.",
  ],
  alreadyReceived: [
    "Already received, so skipped.",
    // NEEDS NATIVE REVIEW
    "سبق استلامها، لذلك تم تخطيها.",
  ],
  logTitle: [
    "Message log (only added to)",
    // NEEDS NATIVE REVIEW
    "سجل الرسائل (إضافة فقط)",
  ],
} as const;

export type WordKey = keyof typeof WORDS;
