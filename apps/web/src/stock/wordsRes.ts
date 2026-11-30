// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/** English, then Arabic with the very same keys and placeholders. */
export const EN_RES = {
  "res.title": "Reservations",
  "res.intro": "A hold keeps units back for an order or a job. Held " +
    "units cannot be taken out, written off, counted down or " +
    "transferred by anyone else; only the stock out that uses the hold " +
    "may take them.",
  "res.rule": "Free stock is what is on hand at a place less the live " +
    "holds there. A hold may not be larger than the free stock, and it " +
    "stops holding once its last day has passed.",
  "res.filter": "Show holds",
  "res.f.held": "Held", "res.f.expired": "Expired", "res.f.used": "Used",
  "res.f.released": "Released", "res.f.all": "All",
  "res.none": "No reservations to show here.",
  "res.new": "Reserve units",
  "res.sumTitle": "Held and free, by item",
  "res.sumLine": "{n} held, {free} free of {onHand} on hand ({unit})",
  "res.sumNone": "Nothing is held at the moment.",
  "res.line": "{n} {unit} at {place}",
  "res.for": "For: {ref}",
  "res.until": "Until {day}", "res.noExpiry": "No expiry",
  "res.s.held": "Held", "res.s.expired": "Expired",
  "res.s.used": "Used", "res.s.released": "Released",
  "res.use": "Use", "res.release": "Release",
  "res.useLabel": "Use the hold {id} in a stock out",
  "res.releaseLabel": "Release the hold {id}",
  "res.released": "Hold released.", "res.reserved": "Units held.",
  "res.back": "Back to reservations",
  "res.f.title": "Reserve units", "res.f.item": "Item",
  "res.f.place": "Place", "res.f.qty": "Units to hold",
  "res.f.ref": "What it is for (an order, a job, a customer)",
  "res.f.until": "Hold until (optional)",
  "res.f.untilHint": "The last day the hold counts. Leave empty for " +
    "no expiry.",
  "res.f.free": "{free} {unit} free here today ({onHand} on hand, " +
    "{held} held).",
  "res.f.save": "Hold these units",
  "res.d.title": "Reservation {id}",
  "res.d.gone": "That reservation is not on file.",
  "res.d.what": "{n} {unit} of {item} at {place}",
  "res.d.heldNow": "Held here by live holds",
  "res.d.freeNow": "Free here today",
  "res.d.history": "History",
  "res.d.made": "{day}: held by {who}.",
  "res.d.used": "{day}: used up by a stock out.",
  "res.d.released": "{day}: released.",
  "res.d.expired": "{day}: last day passed; the units are free again.",
  "res.d.usedIn": "See the stock out",
  "res.x.freeTitle": "Free stock at a place",
  "res.x.freeSummary": "The units on hand at the place, less each hold " +
    "that is still live. Free units are the most that may leave.",
  "res.x.heldTitle": "Units held at a place",
  "res.x.heldSummary": "Each live hold at the place, added up.",
  "res.x.hold": "Hold {id}: {ref}",
  "res.x.held": "Held", "res.x.free": "Free to use",
  "res.x.rule": "A hold counts from the day it is made until its last " +
    "day. Units held are not free, so no step may take them away.",
  "res.x.notComputed": "Holds that were released, used or have " +
    "expired are not in this figure.",
  "res.x.scope": "Units, not cost",
  "why.reserved": "Those units are already held for something else, " +
    "or are not there. Only the free units at this place can leave or " +
    "be held.",
  "why.res-bad": "That hold cannot be used here: it must be a live " +
    "hold for this item and place, and for no more units than it holds.",
  "why.res-gone": "That hold is not held any more: it was used or " +
    "released.",
  "why.bad-until": "Enter a real day that is not before today, or " +
    "leave it empty.",
} as const;

export const AR_RES: Record<keyof typeof EN_RES, string> = {
  "res.title": "الحجوزات",
  "res.intro": "الحجز يحتفظ بوحدات لطلب أو لعمل. لا يستطيع أحد سحب " +
    "الوحدات المحجوزة أو شطبها أو إنقاصها بالجرد أو تحويلها؛ فقط " +
    "إخراج المخزون الذي يستخدم الحجز يستطيع أخذها.",
  "res.rule": "المخزون الحر هو الموجود في المكان ناقصاً الحجوزات " +
    "السارية فيه. لا يجوز أن يزيد الحجز على المخزون الحر، ويتوقف " +
    "الحجز بعد مرور آخر يوم له.",
  "res.filter": "عرض الحجوزات",
  "res.f.held": "محجوز", "res.f.expired": "منتهٍ", "res.f.used": "مستخدم",
  "res.f.released": "مفرَج عنه", "res.f.all": "الكل",
  "res.none": "لا توجد حجوزات للعرض هنا.",
  "res.new": "حجز وحدات",
  "res.sumTitle": "المحجوز والحر حسب الصنف",
  "res.sumLine": "{n} محجوز، {free} حر من {onHand} في المخزون ({unit})",
  "res.sumNone": "لا يوجد شيء محجوز حالياً.",
  "res.line": "{n} {unit} في {place}",
  "res.for": "من أجل: {ref}",
  "res.until": "حتى {day}", "res.noExpiry": "بلا انتهاء",
  "res.s.held": "محجوز", "res.s.expired": "منتهٍ",
  "res.s.used": "مستخدم", "res.s.released": "مفرَج عنه",
  "res.use": "استخدام", "res.release": "إفراج",
  "res.useLabel": "استخدام الحجز {id} في إخراج مخزون",
  "res.releaseLabel": "الإفراج عن الحجز {id}",
  "res.released": "تم الإفراج عن الحجز.", "res.reserved": "تم حجز الوحدات.",
  "res.back": "العودة إلى الحجوزات",
  "res.f.title": "حجز وحدات", "res.f.item": "الصنف",
  "res.f.place": "المكان", "res.f.qty": "عدد الوحدات المراد حجزها",
  "res.f.ref": "الغرض من الحجز (طلب أو عمل أو عميل)",
  "res.f.until": "الحجز حتى (اختياري)",
  "res.f.untilHint": "آخر يوم يُحتسب فيه الحجز. اتركه فارغاً لعدم " +
    "تحديد انتهاء.",
  "res.f.free": "{free} {unit} حرة هنا اليوم ({onHand} في المخزون، " +
    "{held} محجوزة).",
  "res.f.save": "حجز هذه الوحدات",
  "res.d.title": "الحجز {id}",
  "res.d.gone": "هذا الحجز غير موجود.",
  "res.d.what": "{n} {unit} من {item} في {place}",
  "res.d.heldNow": "المحجوز هنا بحجوزات سارية",
  "res.d.freeNow": "الحر هنا اليوم",
  "res.d.history": "السجل",
  "res.d.made": "{day}: حجزه {who}.",
  "res.d.used": "{day}: استُنفد بإخراج مخزون.",
  "res.d.released": "{day}: تم الإفراج عنه.",
  "res.d.expired": "{day}: مرّ آخر يوم له؛ الوحدات حرة من جديد.",
  "res.d.usedIn": "عرض إخراج المخزون",
  "res.x.freeTitle": "المخزون الحر في مكان",
  "res.x.freeSummary": "الوحدات الموجودة في المكان ناقصاً كل حجز ما " +
    "زال ساريًا. الوحدات الحرة هي أقصى ما يجوز أن يخرج.",
  "res.x.heldTitle": "الوحدات المحجوزة في مكان",
  "res.x.heldSummary": "كل حجز ساري في المكان، مجموعاً.",
  "res.x.hold": "الحجز {id}: {ref}",
  "res.x.held": "محجوز", "res.x.free": "حر للاستخدام",
  "res.x.rule": "يُحتسب الحجز من يوم إنشائه حتى آخر يوم له. الوحدات " +
    "المحجوزة ليست حرة، فلا يجوز لأي خطوة أن تأخذها.",
  "res.x.notComputed": "الحجوزات التي أُفرج عنها أو استُخدمت أو " +
    "انتهت ليست في هذا الرقم.",
  "res.x.scope": "وحدات وليست تكلفة",
  "why.reserved": "هذه الوحدات محجوزة لغرض آخر أو غير موجودة. لا يخرج " +
    "أو يُحجز إلا المخزون الحر في هذا المكان.",
  "why.res-bad": "لا يمكن استخدام هذا الحجز هنا: يجب أن يكون حجزاً " +
    "ساريًا لهذا الصنف وهذا المكان، وألا يزيد على وحداته.",
  "why.res-gone": "هذا الحجز لم يعد قائماً: فقد استُخدم أو أُفرج عنه.",
  "why.bad-until": "أدخل يوماً حقيقياً لا يسبق اليوم، أو اتركه فارغاً.",
};
