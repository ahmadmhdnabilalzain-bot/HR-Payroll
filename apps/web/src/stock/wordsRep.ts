// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/** English, then Arabic with the very same keys and placeholders. */
export const EN_REP = {
  "rep.loc": "Location", "rep.inTransit": "In transit",
  "rep.places": "Stock at locations", "rep.transit": "Stock in transit",
  "rep.transitTitle": "Stock in transit",
  "rep.transitSummary": "Each transfer that has left a location and is " +
    "not yet received, at the value it left with.",
  "rep.xferStep": "{id}, sent {day}, {n} units",
  "rep.sumSummary": "Each line's recorded value, added up. Nothing is " +
    "worked out again from an average.",
  "rep.unitsSummary": "The units on each line, added up.",
  "rep.valNote": "The value of stock is the stock at every location " +
    "plus the stock in transit, each as recorded when it moved.",
  "rep.bpTitle": "Stock by location",
  "rep.bpAsAt": "As at {day}",
  "rep.bpLoc": "Location", "rep.bpKind": "Kind", "rep.bpItems": "Items",
  "rep.bpUnits": "Units", "rep.bpValue": "Value",
  "rep.bpReserved": "Reserved units", "rep.bpFree": "Free units",
  "rep.kind.warehouse": "Warehouse", "rep.kind.location": "Location",
  "rep.kind.bin": "Bin",
  "rep.bpNote": "Each row is what is held at that location itself, not " +
    "the locations under it. The rows and the line in transit add up " +
    "to the value of stock.",
  "rep.vrTitle": "Count variances",
  "rep.vrAsAt": "Closed counts up to {day}",
  "rep.vrCount": "Count", "rep.vrDay": "Closed", "rep.vrPlace": "Location",
  "rep.vrItem": "Item", "rep.vrSnap": "System at freeze",
  "rep.vrSince": "Moved since", "rep.vrCounted": "Counted",
  "rep.vrUnits": "Variance, units", "rep.vrValue": "Variance value",
  "rep.vrNone": "No count has been closed yet.",
  "rep.vrNoneWhy": "A variance appears here when a count is closed.",
  "rep.vrTotal": "Net variance",
  "rep.vrGained": "Gained: {n} units",
  "rep.vrLost": "Lost: {n} units",
  "rep.vrGainedValue": "Value gained", "rep.vrLostValue": "Value lost",
  "rep.vrSummary": "Gained and lost, from closed counts",
  "rep.vrNote": "A variance is the units counted less the units at the " +
    "freeze, at the item's cost. Movements after the freeze are not " +
    "variances.",
  "rep.varTitle": "Count variance value",
  "rep.varSummary": "The units counted less the units frozen when the " +
    "count started, at the item's cost, as the close recorded it.",
  "rep.varNot": "Not counted less what the system holds now: movements " +
    "since the freeze are real stock that came or went, not a variance.",
  "rep.varValue": "Variance value", "rep.varFrozen": "System at freeze",
  "rep.varCounted": "Counted", "rep.varSince": "Moved since the freeze",
  "rep.varUnits": "Variance, units", "rep.varDiff": "Counted less frozen",
  "rep.varStep": "The count's adjustment, at the item's cost",
} as const;
export const AR_REP: Record<keyof typeof EN_REP, string> = {
  "rep.loc": "الموقع", "rep.inTransit": "قيد النقل",
  "rep.places": "المخزون في المواقع", "rep.transit": "المخزون قيد النقل",
  "rep.transitTitle": "المخزون قيد النقل",
  "rep.transitSummary": "كل تحويل غادر موقعاً ولم يُستلم بعد، بالقيمة " +
    "التي غادر بها.",
  "rep.xferStep": "{id}، أُرسل {day}، {n} وحدة",
  "rep.sumSummary": "قيمة كل بند كما سُجلت، مجموعة. لا يُعاد حساب شيء " +
    "من المتوسط.",
  "rep.unitsSummary": "وحدات كل بند، مجموعة.",
  "rep.valNote": "قيمة المخزون هي المخزون في كل موقع مضافاً إليه " +
    "المخزون قيد النقل، كلٌّ كما سُجل عند حركته.",
  "rep.bpTitle": "المخزون حسب الموقع",
  "rep.bpAsAt": "حتى {day}",
  "rep.bpLoc": "الموقع", "rep.bpKind": "النوع", "rep.bpItems": "الأصناف",
  "rep.bpUnits": "الوحدات", "rep.bpValue": "القيمة",
  "rep.bpReserved": "الوحدات المحجوزة", "rep.bpFree": "الوحدات الحرة",
  "rep.kind.warehouse": "مخزن", "rep.kind.location": "موقع",
  "rep.kind.bin": "حاوية",
  "rep.bpNote": "كل صف هو ما يُحتفظ به في ذلك الموقع نفسه، لا في " +
    "المواقع تحته. الصفوف والسطر قيد النقل تساوي مجتمعةً قيمة المخزون.",
  "rep.vrTitle": "فروقات الجرد",
  "rep.vrAsAt": "الجرود المغلقة حتى {day}",
  "rep.vrCount": "الجرد", "rep.vrDay": "تاريخ الإغلاق",
  "rep.vrPlace": "الموقع", "rep.vrItem": "الصنف",
  "rep.vrSnap": "النظام عند التجميد", "rep.vrSince": "حُرّك منذئذٍ",
  "rep.vrCounted": "المعدود", "rep.vrUnits": "الفرق بالوحدات",
  "rep.vrValue": "قيمة الفرق",
  "rep.vrNone": "لم يُغلق أي جرد بعد.",
  "rep.vrNoneWhy": "يظهر الفرق هنا عند إغلاق الجرد.",
  "rep.vrTotal": "صافي الفرق",
  "rep.vrGained": "زيادة: {n} وحدة",
  "rep.vrLost": "نقص: {n} وحدة",
  "rep.vrGainedValue": "قيمة الزيادة", "rep.vrLostValue": "قيمة النقص",
  "rep.vrSummary": "الزيادة والنقص من الجرود المغلقة",
  "rep.vrNote": "الفرق هو الوحدات المعدودة ناقص وحدات التجميد، بتكلفة " +
    "الصنف. الحركات بعد التجميد ليست فروقات.",
  "rep.varTitle": "قيمة فرق الجرد",
  "rep.varSummary": "الوحدات المعدودة ناقص الوحدات المجمدة عند بدء " +
    "الجرد، بتكلفة الصنف كما سجّلها الإغلاق.",
  "rep.varNot": "ليس المعدود ناقص ما يحتفظ به النظام الآن: الحركات " +
    "بعد التجميد مخزون فعلي دخل أو خرج وليست فرقاً.",
  "rep.varValue": "قيمة الفرق", "rep.varFrozen": "النظام عند التجميد",
  "rep.varCounted": "المعدود", "rep.varSince": "حُرّك منذ التجميد",
  "rep.varUnits": "الفرق بالوحدات", "rep.varDiff": "المعدود ناقص المجمد",
  "rep.varStep": "تسوية الجرد بتكلفة الصنف",
};
