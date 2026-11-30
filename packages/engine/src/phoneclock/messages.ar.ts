// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
export const AR: Record<string, string> = {
  PHONE_NO_POSITION: "لم يرسل الهاتف موقعًا صالحًا.",
  PHONE_NO_FENCE:
    "لا يوجد سياج موقع لأي موقع عمل بعد. اطلب من الموارد البشرية تحديده.",
  PHONE_WEAK_FIX:
    "دقة موقع الهاتف {accuracy} م فقط. انتقل إلى مكان مكشوف وحاول مجددًا " +
    "(الحد الأقصى {max} م).",
  PHONE_OUTSIDE_FENCE: "أنت على بعد {distance} م من {site}؛ السياج {fence} م.",
  PHONE_IMPOSSIBLE_TRAVEL: "الانتقال منذ آخر تسجيل أسرع من السفر بالسيارة.",
};
