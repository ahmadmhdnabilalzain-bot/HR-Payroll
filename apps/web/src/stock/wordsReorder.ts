// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/** English, then Arabic with the very same keys and placeholders. */
export const EN_REO = {
  "reo.onHand": "On hand", "reo.held": "Held", "reo.free": "Free",
  "reo.incoming": "Incoming", "reo.requested": "Requested",
  "reo.level": "Reorder level", "reo.max": "Order up to",
  "reo.maxNone": "Not set",
  "reo.suggest": "Suggested order: {n} {unit}",
  "reo.ruleMax": "Rule: order up to {max}, less free stock and units " +
    "already coming.",
  "reo.ruleTwice": "Rule: no maximum is set, so order up to twice the " +
    "reorder level ({max}), less free stock and units already coming.",
  "reo.intro": "Free stock is what is on hand less what is held for " +
    "someone. Units already on open purchase orders count as coming.",
  "reo.raise.purchase": "Raise a purchase requisition",
  "reo.raise.stock": "Raise a reorder request",
  "reo.raised": "Requested",
  "reo.raisedNote": "{n} {unit} are already in an open request.",
  "reo.toast.purchase": "Purchase requisition raised",
  "reo.toast.already": "A purchase requisition for this item is " +
    "already open.",
  "reo.toast.stock": "Reorder request kept in Stock",
  "reo.noPurchase": "Purchase is not switched on in this copy, so a " +
    "reorder request is kept in Stock. Goods are received with Stock in " +
    "on Movements.",
  "reo.viaPurchase": "Requisitions go to Purchase as drafts for sign " +
    "off, and the request is kept here too so this list shows it.",
  "reo.purchaseLink": "Open Purchase requisitions",
  "reo.reqs": "Reorder requests", "reo.reqNone": "No reorder requests.",
  "reo.req.line": "{id}, {day}: {lines}",
  "reo.req.item": "{code} {n} {unit}",
  "reo.via.stock": "Kept in Stock", "reo.via.purchase": "Sent to Purchase",
  "reo.status.open": "Open", "reo.status.closed": "Closed",
  "reo.close": "Close", "reo.closed": "Request closed",
  "reo.pdf": "Download the list as a PDF",
  "reo.pdfTitle": "Low stock list", "reo.pdfAsAt": "As at {day}",
  "reo.col.item": "Item",
  "reo.x.title": "Suggested order",
  "reo.x.summary": "Order up to the target, less the free stock and the " +
    "units already coming.",
  "reo.x.target": "Order up to (max)",
  "reo.x.targetTwice": "Twice the reorder level (no max set)",
  "reo.x.free": "Free stock", "reo.x.incoming": "Incoming on open orders",
  "reo.x.total": "Suggested order",
  "reo.x.rule": "Order up to the item's max, or twice its reorder level " +
    "when no max is set, less free stock and incoming units.",
  "reo.x.scope": "This item, all places",
  "reo.x.not": "Units in an open reorder request are shown but not taken " +
    "off the suggestion.",
  "reo.x.units": "{n} units", "reo.x.from": "Stock and open orders",
  "reo.x.open": "Why this quantity",
  "reo.itemMax": "Order up to (max)",
  "reo.itemMaxNote": "0 means none: the rule is then twice the reorder " +
    "level. Otherwise it must be more than the reorder level.",
  "rcv.title": "Receipts",
  "rcv.intro": "Open purchase order lines. Receive goods against a " +
    "line, and the units still to come drop. Nothing is stored for " +
    "that: it is worked out from the receipts.",
  "rcv.none": "No open purchase order lines.",
  "rcv.recent": "Goods received recently",
  "rcv.absent": "Purchase is not switched on in this copy, so there is " +
    "nothing to receive against here. Goods are received with Stock in " +
    "on Movements.",
  "rcv.viaPurchase": "Goods are received in Purchase, on Goods " +
    "received. They arrive in Stock by themselves, so nothing is " +
    "received here. These are the open order lines, for reading only.",
  "rcv.viaLink": "Receive in Purchase",
  "rcv.absentLink": "Go to Movements",
  "rcv.po": "Order", "rcv.supplier": "Supplier", "rcv.item": "Item",
  "rcv.remaining": "Still to come", "rcv.expected": "Expected",
  "rcv.noDay": "Not given", "rcv.receive": "Receive",
  "rcv.formTitle": "Receive goods", "rcv.back": "Back to receipts",
  "rcv.gone": "That order line is not open any more.",
  "rcv.about": "Order {po}, {supplier}: {item}. {n} {unit} still to " +
    "come, expected {day}.",
  "rcv.place": "Place", "rcv.qty": "Units received",
  "rcv.cost": "Cost per unit", "rcv.date": "Date received",
  "rcv.ref": "Reference", "rcv.save": "Receive the goods",
  "rcv.saved": "Goods received",
  "rcv.value": "Value received:",
  "rcv.after": "Still to come after this: {n} {unit}.",
  "rcv.posts": "It posts to the books as goods received, to be matched " +
    "when the supplier's bill is booked.",
  "why.po-unknown": "That order line is not open, or it is not for this " +
    "item.",
  "why.po-over": "That is more than is still to come on the order line.",
  "why.bad-max": "Order up to must be 0 (none), or a whole number above " +
    "the reorder level.",
  "why.req-bad": "Choose at least one item, with a whole number of " +
    "units, and a real day that is not after today.",
  "why.req-gone": "That request is not open.",
} as const;

export const AR_REO: Record<keyof typeof EN_REO, string> = {
  "reo.onHand": "المتوفر", "reo.held": "المحجوز", "reo.free": "الحر",
  "reo.incoming": "القادم", "reo.requested": "المطلوب",
  "reo.level": "حد إعادة الطلب", "reo.max": "الطلب حتى",
  "reo.maxNone": "غير محدد",
  "reo.suggest": "الطلب المقترح: {n} {unit}",
  "reo.ruleMax": "القاعدة: اطلب حتى {max} بعد خصم المخزون الحر والوحدات " +
    "القادمة.",
  "reo.ruleTwice": "القاعدة: لا حد أقصى محدد، فاطلب حتى ضعف حد إعادة " +
    "الطلب ({max}) بعد خصم المخزون الحر والوحدات القادمة.",
  "reo.intro": "المخزون الحر هو المتوفر ناقص المحجوز لأحد. والوحدات " +
    "الموجودة في أوامر شراء مفتوحة تُحسب قادمة.",
  "reo.raise.purchase": "ارفع طلب شراء",
  "reo.raise.stock": "ارفع طلب إعادة طلب",
  "reo.raised": "مطلوب",
  "reo.raisedNote": "{n} {unit} موجودة أصلاً في طلب مفتوح.",
  "reo.toast.purchase": "رُفع طلب الشراء",
  "reo.toast.already": "يوجد طلب شراء مفتوح لهذا الصنف بالفعل.",
  "reo.toast.stock": "حُفظ طلب إعادة الطلب في المخزون",
  "reo.noPurchase": "المشتريات غير مفعّلة في هذه النسخة، لذلك يُحفظ " +
    "طلب إعادة الطلب في المخزون. تُستلم البضاعة بإدخال المخزون في " +
    "الحركات.",
  "reo.viaPurchase": "تذهب طلبات الشراء إلى المشتريات كمسودات للتوقيع، " +
    "ويُحفظ الطلب هنا أيضاً لتظهره هذه القائمة.",
  "reo.purchaseLink": "افتح طلبات الشراء في المشتريات",
  "reo.reqs": "طلبات إعادة الطلب", "reo.reqNone": "لا طلبات إعادة طلب.",
  "reo.req.line": "{id}، {day}: {lines}",
  "reo.req.item": "{code} {n} {unit}",
  "reo.via.stock": "محفوظ في المخزون", "reo.via.purchase": "أُرسل للمشتريات",
  "reo.status.open": "مفتوح", "reo.status.closed": "مغلق",
  "reo.close": "أغلق", "reo.closed": "أُغلق الطلب",
  "reo.pdf": "نزّل القائمة بصيغة PDF",
  "reo.pdfTitle": "قائمة المخزون المنخفض", "reo.pdfAsAt": "حتى {day}",
  "reo.col.item": "الصنف",
  "reo.x.title": "الطلب المقترح",
  "reo.x.summary": "اطلب حتى الهدف بعد خصم المخزون الحر والوحدات " +
    "القادمة.",
  "reo.x.target": "الطلب حتى (الحد الأقصى)",
  "reo.x.targetTwice": "ضعف حد إعادة الطلب (لا حد أقصى)",
  "reo.x.free": "المخزون الحر", "reo.x.incoming": "قادم في أوامر مفتوحة",
  "reo.x.total": "الطلب المقترح",
  "reo.x.rule": "اطلب حتى الحد الأقصى للصنف، أو ضعف حد إعادة الطلب " +
    "إن لم يُحدد حد أقصى، بعد خصم المخزون الحر والوحدات القادمة.",
  "reo.x.scope": "هذا الصنف، في كل المواقع",
  "reo.x.not": "الوحدات في طلب إعادة طلب مفتوح تظهر لكنها لا تُخصم من " +
    "المقترح.",
  "reo.x.units": "{n} وحدة", "reo.x.from": "المخزون والأوامر المفتوحة",
  "reo.x.open": "لماذا هذه الكمية",
  "reo.itemMax": "الطلب حتى (الحد الأقصى)",
  "reo.itemMaxNote": "0 يعني بلا حد: فالقاعدة ضعف حد إعادة الطلب. وإلا " +
    "فيجب أن يزيد على حد إعادة الطلب.",
  "rcv.title": "الاستلام",
  "rcv.intro": "بنود أوامر الشراء المفتوحة. استلم البضاعة على بند " +
    "فتنقص الوحدات المتبقية. لا يُخزَّن شيء لذلك: تُحسب من الاستلامات.",
  "rcv.none": "لا بنود أوامر شراء مفتوحة.",
  "rcv.recent": "بضاعة استُلمت مؤخراً",
  "rcv.absent": "المشتريات غير مفعّلة في هذه النسخة، فلا شيء هنا " +
    "للاستلام عليه. تُستلم البضاعة بإدخال المخزون في الحركات.",
  "rcv.absentLink": "اذهب إلى الحركات",
  "rcv.viaPurchase": "تُستلم البضاعة في المشتريات، في استلام البضائع، " +
    "وتصل إلى المخزون تلقائياً، فلا استلام هنا. هذه بنود الأوامر " +
    "المفتوحة للاطلاع فقط.",
  "rcv.viaLink": "استلم في المشتريات",
  "rcv.po": "الأمر", "rcv.supplier": "المورّد", "rcv.item": "الصنف",
  "rcv.remaining": "المتبقي", "rcv.expected": "المتوقع",
  "rcv.noDay": "غير مذكور", "rcv.receive": "استلم",
  "rcv.formTitle": "استلام البضاعة", "rcv.back": "العودة إلى الاستلام",
  "rcv.gone": "بند الأمر هذا لم يعد مفتوحاً.",
  "rcv.about": "الأمر {po}، {supplier}: {item}. المتبقي {n} {unit}، " +
    "المتوقع {day}.",
  "rcv.place": "الموقع", "rcv.qty": "الوحدات المستلمة",
  "rcv.cost": "تكلفة الوحدة", "rcv.date": "تاريخ الاستلام",
  "rcv.ref": "المرجع", "rcv.save": "استلم البضاعة",
  "rcv.saved": "استُلمت البضاعة",
  "rcv.value": "القيمة المستلمة:",
  "rcv.after": "المتبقي بعد هذا: {n} {unit}.",
  "rcv.posts": "يُرحَّل إلى الدفاتر كبضاعة مستلمة، لتُطابَق عند تسجيل " +
    "فاتورة المورّد.",
  "why.po-unknown": "بند الأمر هذا غير مفتوح، أو ليس لهذا الصنف.",
  "why.po-over": "هذا أكثر من المتبقي على بند الأمر.",
  "why.bad-max": "الطلب حتى يجب أن يكون 0 (بلا حد)، أو عدداً صحيحاً " +
    "أكبر من حد إعادة الطلب.",
  "why.req-bad": "اختر صنفاً واحداً على الأقل بعدد صحيح من الوحدات، " +
    "وتاريخاً حقيقياً لا يتجاوز اليوم.",
  "why.req-gone": "هذا الطلب غير مفتوح.",
};
