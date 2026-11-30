// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/** English, then Arabic with the very same keys and placeholders. */
export const EN_CNT = {
  "cnt.title": "Stock counts",
  "cnt.intro": "A count freezes what the system holds at a place, you " +
    "enter what is on the shelf, and the close adjusts only the " +
    "difference from the freeze.",
  "cnt.banner": "Movements continue while you count; they are applied " +
    "on top, so nothing is lost or invented.",
  "cnt.start": "Start a count",
  "cnt.none": "A count appears here once one is started",
  "cnt.noneWhy": "A count is a check of what is on the shelf against " +
    "what the system holds at one place.",
  "cnt.noneS1": "Choose a place and the items to count.",
  "cnt.noneS2": "Enter what is on the shelf for each line.",
  "cnt.noneS3": "Close the count and only the difference is adjusted.",
  "cnt.noneWay": "See stock by item",
  "cnt.back": "All counts",
  "cnt.row": "{place}, dated {day}: {done} of {total} lines counted",
  "cnt.s.open": "Open", "cnt.s.closed": "Closed",
  "cnt.s.cancelled": "Cancelled",
  "cnt.varUnits": "Variance {n} units",
  "cnt.newTitle": "Start a count",
  "cnt.place": "Place to count", "cnt.items": "Items to count",
  "cnt.itemsNote": "Items with stock at the place are ticked. Untick " +
    "any you will not count.",
  "cnt.addMore": "Add another item", "cnt.addNone": "Choose an item",
  "cnt.note": "Note (optional)", "cnt.startGo": "Freeze and start",
  "cnt.freezeNote": "Starting freezes the units the system holds now. " +
    "Nothing is locked: stock goes on moving.",
  "cnt.started": "Count started.",
  "cnt.sheet": "Count {id}",
  "cnt.head": "{place}, dated {day}. Status: {status}.",
  "cnt.gone": "That count is not on file.",
  "cnt.snap": "System at the freeze",
  "cnt.since": "Movements since the freeze",
  "cnt.sinceNone": "No movements since the freeze.",
  "cnt.sinceNet": "Net {n} units moved since the freeze, so the system " +
    "now holds {now}. They are applied on top of your count.",
  "cnt.counted": "Units counted", "cnt.save": "Save",
  "cnt.saveAll": "Save all lines", "cnt.saved": "Count saved.",
  "cnt.var": "Variance", "cnt.varNote": "Counted less the system at " +
    "the freeze",
  "cnt.expected": "Expected now", "cnt.expectedNote": "Freeze plus " +
    "movements since",
  "cnt.after": "System after the close",
  "cnt.will": "What the close will do",
  "cnt.willNone": "Nothing for this line: it matches the freeze.",
  "cnt.willUp": "Add {n} units (count up).",
  "cnt.willDown": "Take off {n} units (count down).",
  "cnt.willWait": "Enter the units counted.",
  "cnt.close": "Close the count", "cnt.cancel": "Cancel the count",
  "cnt.closed": "Count closed.", "cnt.cancelled": "Count cancelled.",
  "cnt.blocked": "The count cannot close yet: {item}. {why}",
  "cnt.blockedGeneral": "The count cannot close yet. {why}",
  "cnt.closeNote": "Closing books one adjustment for each line that " +
    "differs from the freeze. If any line is refused, nothing is booked.",
  "cnt.closedOn": "Closed on {day}.", "cnt.cancelledOn":
    "Cancelled on {day}. Nothing was adjusted.",
  "cnt.value": "Value of the adjustment",
  "cnt.noAdjust": "No adjustment",
  "cnt.journal": "Journal {n}", "cnt.noJournal": "No journal",
  "cnt.move": "Adjustment {id}",
  "cnt.noWork": "Your seat can read counts but not change them.",
  "cnt.lineLabel": "{code}: units counted",
  "cnt.x.title": "Count variance",
  "cnt.x.summaryDone": "The adjustment is the units counted less the " +
    "system at the freeze. Movements since the freeze stay as they are " +
    "and are applied on top, so the book moves by the variance and not " +
    "by counted less the system now.",
  "cnt.x.summaryOpen": "Expected now is the system at the freeze plus " +
    "the movements recorded since. Once counted, the adjustment will be " +
    "the units counted less the system at the freeze.",
  "cnt.x.freeze": "System at the freeze",
  "cnt.x.counted": "Units counted",
  "cnt.x.variance": "Variance (the adjustment)",
  "cnt.x.expected": "Expected now",
  "cnt.x.since": "Movement since the freeze",
  "cnt.x.after": "System after the close: counted plus movements since",
  "cnt.x.source": "Count sheet", "cnt.x.fromMoves": "Movements",
  "why.count-bad": "Enter the units counted as a whole number, 0 or more.",
  "why.count-open": "This place already has a count open. Close or " +
    "cancel it first.",
  "why.count-gone": "That count is not on file.",
  "why.count-closed": "That count is already closed or cancelled.",
  "why.count-uncounted": "Every line must be counted before the count " +
    "closes.",
  "why.count-empty": "Choose at least one item to count.",
} as const;

export const AR_CNT: Record<keyof typeof EN_CNT, string> = {
  "cnt.title": "جرد المخزون",
  "cnt.intro": "يجمّد الجرد ما يحتسبه النظام في الموقع، وتدخل أنت ما " +
    "على الرف، ثم لا يعدّل الإقفال إلا الفرق عن لحظة التجميد.",
  "cnt.banner": "تستمر الحركات أثناء الجرد؛ وتُطبَّق فوق الجرد، فلا " +
    "يضيع شيء ولا يُختلق شيء.",
  "cnt.start": "ابدأ جرداً", "cnt.none": "يظهر الجرد هنا حين يبدأ أول جرد",
  "cnt.noneWhy": "الجرد مطابقة ما على الرف مع ما يحتفظ به النظام في " +
    "مكان واحد.",
  "cnt.noneS1": "اختر المكان والبنود المراد جردها.",
  "cnt.noneS2": "أدخل ما على الرف لكل سطر.",
  "cnt.noneS3": "أقفل الجرد فيُعدَّل الفرق وحده.",
  "cnt.noneWay": "عرض المخزون بحسب البند",
  "cnt.back": "كل عمليات الجرد",
  "cnt.row": "{place}، بتاريخ {day}: {done} من {total} بنداً مجرودة",
  "cnt.s.open": "مفتوح", "cnt.s.closed": "مقفل",
  "cnt.s.cancelled": "ملغى",
  "cnt.varUnits": "الفرق {n} وحدة",
  "cnt.newTitle": "ابدأ جرداً",
  "cnt.place": "الموقع المراد جرده", "cnt.items": "الأصناف المراد جردها",
  "cnt.itemsNote": "الأصناف التي لها مخزون في الموقع محددة. ألغِ تحديد " +
    "ما لن تجرده.",
  "cnt.addMore": "أضف صنفاً آخر", "cnt.addNone": "اختر صنفاً",
  "cnt.note": "ملاحظة (اختيارية)", "cnt.startGo": "جمّد وابدأ",
  "cnt.freezeNote": "البدء يجمّد الوحدات التي يحتسبها النظام الآن. لا " +
    "شيء يُقفل: يستمر المخزون في الحركة.",
  "cnt.started": "بدأ الجرد.",
  "cnt.sheet": "الجرد {id}",
  "cnt.head": "{place}، بتاريخ {day}. الحالة: {status}.",
  "cnt.gone": "هذا الجرد غير مسجَّل.",
  "cnt.snap": "النظام عند التجميد",
  "cnt.since": "الحركات منذ التجميد",
  "cnt.sinceNone": "لا حركات منذ التجميد.",
  "cnt.sinceNet": "تحرّك صافي {n} وحدة منذ التجميد، فيحتسب النظام الآن " +
    "{now}. تُطبَّق فوق جردك.",
  "cnt.counted": "الوحدات المجرودة", "cnt.save": "حفظ",
  "cnt.saveAll": "احفظ كل البنود", "cnt.saved": "حُفظ الجرد.",
  "cnt.var": "الفرق", "cnt.varNote": "المجرود ناقص النظام عند التجميد",
  "cnt.expected": "المتوقع الآن", "cnt.expectedNote": "التجميد زائد " +
    "الحركات منذ ذلك",
  "cnt.after": "النظام بعد الإقفال",
  "cnt.will": "ما سيفعله الإقفال",
  "cnt.willNone": "لا شيء لهذا البند: يطابق التجميد.",
  "cnt.willUp": "إضافة {n} وحدة (زيادة جرد).",
  "cnt.willDown": "خصم {n} وحدة (نقص جرد).",
  "cnt.willWait": "أدخل الوحدات المجرودة.",
  "cnt.close": "أقفل الجرد", "cnt.cancel": "ألغِ الجرد",
  "cnt.closed": "أُقفل الجرد.", "cnt.cancelled": "أُلغي الجرد.",
  "cnt.blocked": "لا يمكن إقفال الجرد بعد: {item}. {why}",
  "cnt.blockedGeneral": "لا يمكن إقفال الجرد بعد. {why}",
  "cnt.closeNote": "يسجّل الإقفال تعديلاً واحداً لكل بند يختلف عن " +
    "التجميد. إذا رُفض أي بند فلا يُسجَّل شيء.",
  "cnt.closedOn": "أُقفل في {day}.", "cnt.cancelledOn":
    "أُلغي في {day}. لم يُعدَّل شيء.",
  "cnt.value": "قيمة التعديل",
  "cnt.noAdjust": "لا تعديل",
  "cnt.journal": "القيد {n}", "cnt.noJournal": "لا قيد",
  "cnt.move": "التعديل {id}",
  "cnt.noWork": "مقعدك يقرأ الجرد ولا يغيّره.",
  "cnt.lineLabel": "{code}: الوحدات المجرودة",
  "cnt.x.title": "فرق الجرد",
  "cnt.x.summaryDone": "التعديل هو المجرود ناقص النظام عند التجميد. " +
    "تبقى الحركات منذ التجميد كما هي وتُطبَّق فوقه، فيتحرك الدفتر بقدر " +
    "الفرق وليس بقدر المجرود ناقص النظام الآن.",
  "cnt.x.summaryOpen": "المتوقع الآن هو النظام عند التجميد زائد " +
    "الحركات المسجَّلة منذ ذلك. بعد الجرد يكون التعديل المجرود ناقص " +
    "النظام عند التجميد.",
  "cnt.x.freeze": "النظام عند التجميد",
  "cnt.x.counted": "الوحدات المجرودة",
  "cnt.x.variance": "الفرق (التعديل)",
  "cnt.x.expected": "المتوقع الآن",
  "cnt.x.since": "حركة منذ التجميد",
  "cnt.x.after": "النظام بعد الإقفال: المجرود زائد الحركات منذ التجميد",
  "cnt.x.source": "ورقة الجرد", "cnt.x.fromMoves": "الحركات",
  "why.count-bad": "أدخل الوحدات المجرودة عدداً صحيحاً، 0 أو أكثر.",
  "why.count-open": "في هذا الموقع جرد مفتوح. أقفله أو ألغه أولاً.",
  "why.count-gone": "هذا الجرد غير مسجَّل.",
  "why.count-closed": "هذا الجرد مقفل أو ملغى بالفعل.",
  "why.count-uncounted": "يجب جرد كل بند قبل إقفال الجرد.",
  "why.count-empty": "اختر صنفاً واحداً على الأقل للجرد.",
};
