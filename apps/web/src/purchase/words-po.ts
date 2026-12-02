// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/**
 * The words of the order screens, the order PDF and the purchase
 * settings (area 3). Keys start `po.` or `set.`. Same placeholders in
 * both languages. Decisions are "sign off" and "decline".
 */
export const EN_PO = {
  "po.title": "Purchase orders",
  "po.intro": "Orders to suppliers: signed off by amount and cost " +
    "centre, given to the supplier as a PDF on the letterhead, then " +
    "received and matched to the supplier's bill.",
  "po.new": "New order",
  "po.onlyBuyer": "Only the purchasing officer starts, changes and " +
    "sends orders.",
  "po.none": "Orders appear here once the first one is started",
  "po.noneWhy": "A purchase order is what is sent to a supplier once " +
    "the buying is agreed.",
  "po.noneS1": "Start one here, or from a signed-off requisition.",
  "po.noneS2": "Or start one from an awarded quote.",
  "po.noneS3": "Sign it off, then send it to the supplier.",
  "po.noneWay": "See requisitions",
  "po.noMatch": "No order matches these filters.",
  "po.filterState": "State", "po.filterSupplier": "Supplier",
  "po.filterReceiving": "Receiving", "po.search": "Search",
  "po.f.all": "All states", "po.f.anySupplier": "Any supplier",
  "po.f.any": "Any",
  "po.count": "{n} of {total} orders shown",
  "po.rowInfo": "{n} lines, {c}, delivery {d}",
  "po.heading": "{n} v{v}",
  "po.back": "All purchase orders",
  "po.gone": "This order is not here. It may have been deleted.",
  "po.st.draft": "Draft", "po.st.waiting": "Waiting for sign-off",
  "po.st.signed-off": "Signed off", "po.st.sent": "Sent",
  "po.st.closed": "Closed", "po.st.cancelled": "Cancelled",
  "po.st.closedAtReceipt": "Closed at receipt",
  "po.rc.not-received": "Nothing received",
  "po.rc.partly-received": "Partly received",
  "po.rc.received": "All received",
  "po.bl.not-billed": "not billed", "po.bl.partly-billed": "partly billed",
  "po.bl.billed": "all billed",
  "po.role.department-head": "Department head",
  "po.role.finance-officer": "Finance officer",
  "po.role.gm": "General manager",
  "po.supplier": "Supplier", "po.centre": "Cost centre",
  "po.madeBy": "Made by", "po.whoWhen": "{name}, {date}",
  "po.from": "Started from", "po.sentOn": "Marked as sent on",
  "po.closedOn": "Closed", "po.cancelledOn": "Cancelled",
  "po.whenWhy": "{date}: {reason}",
  "po.closedAtReceiptNote": "Payables is not switched on: no bill is " +
    "matched here, and this order closes when every line is received.",
  "po.col.line": "Line", "po.col.account": "Account", "po.col.tax": "Tax",
  "po.col.qty": "Ordered", "po.col.received": "Received",
  "po.col.billed": "Billed", "po.col.unit": "Unit price",
  "po.col.net": "Net",
  "po.net": "Net", "po.vat": "VAT", "po.gross": "Total with VAT",
  "po.totalsNote": "VAT is worked out on each line at the rate in " +
    "force on the order's date, rounded half up, then added up.",
  "po.terms": "Terms",
  "po.term.payDays": "Payment", "po.term.deliveryDate": "Delivery date",
  "po.term.deliverTo": "Deliver to", "po.term.notes": "Notes",
  "po.payDaysText": "Within {n} days of the bill",
  "po.route": "Sign-off route",
  "po.routeNone": "The route is fixed by the amount and the cost centre " +
    "when the order is sent for sign-off.",
  "po.routeWillBe": "Sent now, it would be signed off by: {steps}.",
  "po.step.done": "{role}: signed off by {name} on {date}",
  "po.step.declined": "{role}: declined by {name} on {date}. Reason: " +
    "{reason}",
  "po.step.next": "{role}: next to sign",
  "po.step.later": "{role}: after that",
  "po.steps": "What can be done",
  "po.noRoute": "No sign-off route covers this amount and cost centre, " +
    "so it cannot be sent for sign-off. HR or the General manager can " +
    "set one in Purchase settings.",
  "po.needDelivery": "Add the delivery date the supplier promised " +
    "before sending it for sign-off.",
  "po.waitingNote": "Waiting for the {role} to sign off.",
  "po.notYoursToSign": "You made or sent this order, or signed an " +
    "earlier step, so someone else signs it.",
  "po.declineWhy": "Reason (needed to decline)",
  "po.declineTitle": "Decline this purchase order",
  "po.declineSubmit": "Decline the order",
  "po.reasonFor": "Reason (needed to revise, close or cancel)",
  "po.cancelWhy": "Reason (needed to cancel)",
  "po.reasonNote": "Revising keeps this version in the history and " +
    "starts a new draft that is signed off again.",
  "po.sendNote": "The PDF is for the supplier. No message is sent from " +
    "here: download it, give it to the supplier yourself, then mark the " +
    "order as sent.",
  "po.act.edit": "Change draft", "po.act.submit": "Send for sign-off",
  "po.act.delete": "Delete draft", "po.act.send": "Mark as sent",
  "po.act.unsend": "Take back sending", "po.act.revise": "Revise",
  "po.act.close": "Close", "po.act.reopen": "Reopen",
  "po.act.cancel": "Cancel order", "po.act.receive": "Receive goods",
  "po.act.match": "Match a bill",
  "po.pdf": "Download PDF",
  "po.pdfNote": "The PDF is on the company letterhead, with the " +
    "version, the lines, the totals, the terms and who signed it off.",
  "po.t.saved": "Draft saved.", "po.t.submitted": "Sent for sign-off.",
  "po.t.takenBack": "Taken back to draft.", "po.t.signed": "Signed off.",
  "po.t.declined": "Declined.", "po.t.undone": "Your decision is taken " +
    "back.", "po.t.sent": "Marked as sent.",
  "po.t.unsent": "Back to signed off.",
  "po.t.revised": "A new version is a draft.",
  "po.t.closed": "Order closed.", "po.t.reopened": "Order reopened.",
  "po.t.cancelled": "Order cancelled.", "po.t.deleted": "Draft deleted.",
  "po.t.refused": "That step was not taken: the order has changed, or " +
    "your seat may not take it.",
  "po.versions": "Versions",
  "po.versionsNone": "This is the first version.",
  "po.v.row": "Version {v}",
  "po.v.replaced": "Replaced by version {next} on {date} by {name}. " +
    "Reason: {reason}",
  "po.v.diff": "What changed in version {v}:",
  "po.v.same": "Nothing in the lines or terms changed.",
  "po.v.show": "Show version {v}", "po.v.hide": "Hide version {v}",
  "po.d.added": "Line added: {d}", "po.d.removed": "Line removed: {d}",
  "po.d.qty": "Quantity changed: {d}",
  "po.d.price": "Unit price changed: {d}",
  "po.d.tax": "Tax code changed: {d}",
  "po.d.account": "Account changed: {d}",
  "po.d.text": "Description changed: {d}",
  "po.d.term": "Term changed: {t}",
  "po.where": "Where this shows",
  "po.w.list": "In the list of", "po.w.commit": "In",
  "po.w.receipt": "Goods received:", "po.w.bill": "Bill matched:",
  "po.w.payBill": "in Payables as",
  "po.w.audit": "Every step on this order is on the audit trail, with " +
    "names and numbers, never an amount.",
  "po.ex.why": "How this is worked out",
  "po.ex.vatTitle": "VAT on this order",
  "po.ex.totalTitle": "Total of this order",
  "po.ex.vatSummary": "VAT is worked out on each line at the rate for " +
    "its tax code on the order date, rounded half up, then added up.",
  "po.ex.totalSummary": "The total is the net of every line plus the " +
    "VAT on it.",
  "po.ex.rule": "Standard-rated lines carry the standard rate in force " +
    "on the order date; zero-rated, exempt and out-of-scope lines carry " +
    "none.",
  "po.ex.cite": "UAE VAT rates as the rule pack holds them",
  "po.ex.scope": "UAE VAT",
  "po.ex.notDone": "Reverse charge and import VAT are not worked out " +
    "on an order.",
  "po.ex.from": "This order", "po.ex.code": "Tax code {code}",
  "po.ex.qty": "Quantity {q}",
  "po.ex.line": "{d}: {q} at the unit price",
  "po.ex.lineVat": "{d} ({code})",
  "po.form.new": "New purchase order",
  "po.form.edit": "Change {n} v{v}",
  "po.form.intro": "A draft is yours to change until you send it for " +
    "sign-off. The route is fixed by the amount and the cost centre " +
    "when you send it.",
  "po.form.fromReq": "Started from requisition {n}: its lines and " +
    "estimates are copied. Choose the supplier.",
  "po.form.fromRfq": "Started from quote {n}: the supplier it was " +
    "awarded to and its quoted prices are copied.",
  "po.form.fromGone": "The requisition or quote to start from is not " +
    "ready to order from. This is a blank order.",
  "po.form.notYours": "Only the person who made this version may change " +
    "it, and only while it is a draft.",
  "po.form.pick": "Choose",
  "po.form.addSupplier": "A new supplier? Add it in Payables first.",
  "po.form.lockedSupplier": "Goods are received or billed on this " +
    "order, so the supplier cannot change.",
  "po.form.lines": "Lines",
  "po.form.desc": "Line {n}: what is ordered",
  "po.form.qty": "Quantity", "po.form.unit": "Unit price",
  "po.form.tax": "Tax code", "po.form.account": "Expense account",
  "po.form.item": "Stock item (optional)",
  "po.form.addLine": "Add a line", "po.form.removeLine": "Remove line",
  "po.form.lockedLine": "Goods are received or billed on this line: " +
    "at least {q} stays, and its tax code and account cannot change.",
  "po.form.payDays": "Days to pay from the bill",
  "po.form.delivery": "Delivery date the supplier promised",
  "po.form.deliverTo": "Deliver to",
  "po.form.notes": "Notes for the supplier",
  "po.form.save": "Save draft",
  "po.err.supplier": "Choose a supplier from the Payables list.",
  "po.err.centre": "Choose a cost centre.",
  "po.err.payDays": "Type the days to pay as a whole number from 0 to " +
    "365.",
  "po.err.lines": "An order holds 1 to {max} lines.",
  "po.err.desc": "Line {n}: say what is ordered.",
  "po.err.qty": "Line {n}: type a quantity above zero, with three " +
    "decimals at most.",
  "po.err.unit": "Line {n}: type a unit price, for example 125.50.",
  "po.err.account": "Line {n}: choose an expense account.",
  "po.err.floor": "Line {n}: the quantity cannot go below what is " +
    "already received or billed ({q}).",
  "po.err.refused": "The draft was not saved. Check the supplier, the " +
    "dates and the lines, then try again.",
  "po.pdf.title": "Purchase order",
  "po.pdf.sub": "{n}, version {v}",
  "po.pdf.number": "Order number", "po.pdf.version": "Version",
  "po.pdf.date": "Order date", "po.pdf.centre": "Cost centre",
  "po.pdf.trnIs": "TRN {t}",
  "po.pdf.lines": "Lines", "po.pdf.no": "No.",
  "po.pdf.desc": "Description", "po.pdf.account": "Account",
  "po.pdf.qty": "Quantity", "po.pdf.unit": "Unit price",
  "po.pdf.tax": "Tax", "po.pdf.net": "Net", "po.pdf.vat": "VAT",
  "po.pdf.gross": "Total with VAT", "po.pdf.totals": "Totals",
  "po.pdf.terms": "Terms", "po.pdf.payDays": "Payment",
  "po.pdf.payDaysText": "Within {n} days of the bill",
  "po.pdf.delivery": "Delivery date", "po.pdf.deliverTo": "Deliver to",
  "po.pdf.quote": "Please quote order number {n} on the delivery note " +
    "and on the bill.",
  "po.pdf.draft": "Not signed off: the supplier should not act on this " +
    "order yet.",
  "set.title": "Purchase settings",
  "set.na": "Only HR and the General manager change the purchase " +
    "settings.",
  "set.intro": "How closely a supplier's bill must match the order and " +
    "the goods received, and who signs off an order of each size.",
  "set.tol": "Bill matching tolerances",
  "set.tolIntro": "A bill line within these limits matches; a larger " +
    "difference stops it until a finance seat hands it over with a " +
    "reason. Percentages take two decimals, from 0 to 50.",
  "set.qty": "Quantity tolerance (%)", "set.price": "Price tolerance (%)",
  "set.over": "Over-receipt limit (%)",
  "set.abs": "A line difference up to this always matches",
  "set.saveTol": "Save tolerances",
  "set.err.pct": "Type each percentage from 0 to 50, with two decimals " +
    "at most.",
  "set.err.amt": "Type the amount, for example 5.00.",
  "set.routes": "Sign-off routes",
  "set.routesIntro": "Each rule is a ladder of tiers, smallest amount " +
    "first: an order's net total picks the first tier that covers it. " +
    "The last tier has no limit. The rule for every other cost centre " +
    "must stay.",
  "set.ruleFor": "Rule for {c}", "set.star": "every other cost centre",
  "set.tier": "Tier {n}", "set.upTo": "Up to (net)",
  "set.noLimit": "No limit", "set.noLimitAsk": "No limit",
  "set.steps": "Who signs off, in order",
  "set.addTier": "Add a smaller tier", "set.removeTier": "Remove tier",
  "set.addRule": "Add a rule for a cost centre",
  "set.removeRule": "Remove this rule",
  "set.saveRoutes": "Save routes",
  "set.reset": "Back to the starting rules",
  "set.resetDone": "Back to the starting rules.",
  "set.saved": "Saved.",
  "set.unchanged": "Nothing was saved: the settings were refused or " +
    "are the same.",
  "set.err.no-star": "Keep the rule for every other cost centre.",
  "set.err.centre": "A rule names a cost centre that is not one.",
  "set.err.twice": "A cost centre has two rules.",
  "set.err.no-tier": "Each rule needs one to ten tiers.",
  "set.err.steps": "Each tier needs at least one person to sign off.",
  "set.err.order": "Tier amounts must rise, and only the last tier has " +
    "no limit.",
  "set.err.no-limit": "The last tier of each rule must have no limit.",
  "set.err.amount": "Type each tier's amount, above zero.",
  "set.sample": "How an order would be routed",
  "set.sampleAmount": "A net amount to try",
  "set.sampleCentre": "Cost centre",
  "set.sampleBad": "Type an amount to see who would sign it off.",
  "set.sampleFor": "net, for {c}:",
  "set.sampleRule": "The rule used is the one for {c}; the first tier " +
    "that covers the amount applies.",
  "set.sampleOut": "Signed off by: {steps}.",
  "set.sampleNone": "No tier covers it: an order this size cannot be " +
    "sent for sign-off.",
} as const;

export const AR_PO: Record<keyof typeof EN_PO, string> = {
  "po.title": "أوامر الشراء",
  "po.intro": "أوامر إلى الموردين: توقَّع حسب المبلغ ومركز التكلفة، " +
    "وتُعطى للمورد ملف PDF على ورق الشركة، ثم تُستلم وتُطابق مع فاتورة " +
    "المورد.",
  "po.new": "أمر جديد",
  "po.onlyBuyer": "مسؤول المشتريات وحده يبدأ الأوامر ويغيّرها ويرسلها.",
  "po.none": "تظهر الأوامر هنا حين يبدأ أول أمر",
  "po.noneWhy": "أمر الشراء هو ما يُرسل إلى المورد حين يتفق الطرفان على " +
    "الشراء.",
  "po.noneS1": "ابدأ أمرًا هنا، أو من طلب شراء موقَّع.",
  "po.noneS2": "أو ابدأ أمرًا من عرض سعر تمت ترسيته.",
  "po.noneS3": "وقّعه ثم أرسله إلى المورد.",
  "po.noneWay": "عرض طلبات الشراء",
  "po.noMatch": "لا يوجد أمر يطابق هذه التصفية.",
  "po.filterState": "الحالة", "po.filterSupplier": "المورد",
  "po.filterReceiving": "الاستلام", "po.search": "بحث",
  "po.f.all": "كل الحالات", "po.f.anySupplier": "أي مورد",
  "po.f.any": "الكل",
  "po.count": "يظهر {n} من {total} أمرًا",
  "po.rowInfo": "{n} بنود، {c}، التسليم {d}",
  "po.heading": "{n} الإصدار {v}",
  "po.back": "كل أوامر الشراء",
  "po.gone": "هذا الأمر غير موجود. ربما حُذف.",
  "po.st.draft": "مسودة", "po.st.waiting": "بانتظار التوقيع",
  "po.st.signed-off": "موقَّع", "po.st.sent": "مُرسل",
  "po.st.closed": "مغلق", "po.st.cancelled": "ملغى",
  "po.st.closedAtReceipt": "أُغلق عند الاستلام",
  "po.rc.not-received": "لم يُستلم شيء",
  "po.rc.partly-received": "استُلم جزئيًا",
  "po.rc.received": "استُلم بالكامل",
  "po.bl.not-billed": "لم يُفوتر", "po.bl.partly-billed": "فوتر جزئيًا",
  "po.bl.billed": "فوتر بالكامل",
  "po.role.department-head": "رئيس القسم",
  "po.role.finance-officer": "مسؤول المالية",
  "po.role.gm": "المدير العام",
  "po.supplier": "المورد", "po.centre": "مركز التكلفة",
  "po.madeBy": "أعدّه", "po.whoWhen": "{name}، {date}",
  "po.from": "بدأ من", "po.sentOn": "سُجّل إرساله في",
  "po.closedOn": "أُغلق", "po.cancelledOn": "أُلغي",
  "po.whenWhy": "{date}: {reason}",
  "po.closedAtReceiptNote": "وحدة الذمم الدائنة غير مفعّلة: لا تُطابق " +
    "فواتير هنا، ويُغلق هذا الأمر عند استلام كل بنوده.",
  "po.col.line": "البند", "po.col.account": "الحساب",
  "po.col.tax": "الضريبة", "po.col.qty": "المطلوب",
  "po.col.received": "المستلم", "po.col.billed": "المفوتر",
  "po.col.unit": "سعر الوحدة", "po.col.net": "الصافي",
  "po.net": "الصافي", "po.vat": "ضريبة القيمة المضافة",
  "po.gross": "الإجمالي مع الضريبة",
  "po.totalsNote": "تُحسب الضريبة على كل بند بالسعر النافذ في تاريخ " +
    "الأمر، وتُقرّب نصفًا إلى أعلى، ثم تُجمع.",
  "po.terms": "الشروط",
  "po.term.payDays": "الدفع", "po.term.deliveryDate": "تاريخ التسليم",
  "po.term.deliverTo": "التسليم إلى", "po.term.notes": "ملاحظات",
  "po.payDaysText": "خلال {n} يومًا من الفاتورة",
  "po.route": "مسار التوقيع",
  "po.routeNone": "يُحدد المسار بالمبلغ ومركز التكلفة عند إرسال الأمر " +
    "للتوقيع.",
  "po.routeWillBe": "لو أُرسل الآن لوقّعه: {steps}.",
  "po.step.done": "{role}: وقّعه {name} في {date}",
  "po.step.declined": "{role}: رفضه {name} في {date}. السبب: {reason}",
  "po.step.next": "{role}: التوقيع التالي",
  "po.step.later": "{role}: بعد ذلك",
  "po.steps": "ما يمكن فعله",
  "po.noRoute": "لا يغطي أي مسار توقيع هذا المبلغ ومركز التكلفة، فلا " +
    "يمكن إرساله للتوقيع. يمكن للموارد البشرية أو المدير العام ضبط " +
    "مسار في إعدادات المشتريات.",
  "po.needDelivery": "أضف تاريخ التسليم الذي وعد به المورد قبل إرسال " +
    "الأمر للتوقيع.",
  "po.waitingNote": "بانتظار توقيع {role}.",
  "po.notYoursToSign": "أنت أعددت هذا الأمر أو أرسلته أو وقّعت خطوة " +
    "سابقة، لذا يوقّعه شخص آخر.",
  "po.declineWhy": "السبب (مطلوب للرفض)",
  "po.declineTitle": "رفض أمر الشراء هذا",
  "po.declineSubmit": "ارفض أمر الشراء",
  "po.reasonFor": "السبب (مطلوب للتعديل أو الإغلاق أو الإلغاء)",
  "po.cancelWhy": "السبب (مطلوب للإلغاء)",
  "po.reasonNote": "التعديل يحفظ هذا الإصدار في السجل ويبدأ مسودة " +
    "جديدة توقَّع من جديد.",
  "po.sendNote": "ملف PDF للمورد. لا تُرسل أي رسالة من هنا: نزّله " +
    "وأعطه للمورد بنفسك، ثم سجّل الأمر مُرسلًا.",
  "po.act.edit": "تغيير المسودة", "po.act.submit": "إرسال للتوقيع",
  "po.act.delete": "حذف المسودة", "po.act.send": "تسجيل كمُرسل",
  "po.act.unsend": "استرجاع الإرسال", "po.act.revise": "تعديل",
  "po.act.close": "إغلاق", "po.act.reopen": "إعادة فتح",
  "po.act.cancel": "إلغاء الأمر", "po.act.receive": "استلام البضائع",
  "po.act.match": "مطابقة فاتورة",
  "po.pdf": "تنزيل PDF",
  "po.pdfNote": "ملف PDF على ورق الشركة، فيه الإصدار والبنود " +
    "والإجماليات والشروط ومن وقّعه.",
  "po.t.saved": "حُفظت المسودة.", "po.t.submitted": "أُرسل للتوقيع.",
  "po.t.takenBack": "أُعيد إلى مسودة.", "po.t.signed": "تم التوقيع.",
  "po.t.declined": "تم الرفض.", "po.t.undone": "استُرجع قرارك.",
  "po.t.sent": "سُجّل كمُرسل.", "po.t.unsent": "عاد إلى موقَّع.",
  "po.t.revised": "إصدار جديد في المسودة.",
  "po.t.closed": "أُغلق الأمر.", "po.t.reopened": "أُعيد فتح الأمر.",
  "po.t.cancelled": "أُلغي الأمر.", "po.t.deleted": "حُذفت المسودة.",
  "po.t.refused": "لم تُتخذ هذه الخطوة: تغيّر الأمر، أو لا يسمح بها " +
    "مقعدك.",
  "po.versions": "الإصدارات",
  "po.versionsNone": "هذا هو الإصدار الأول.",
  "po.v.row": "الإصدار {v}",
  "po.v.replaced": "حلّ محله الإصدار {next} في {date} بواسطة {name}. " +
    "السبب: {reason}",
  "po.v.diff": "ما تغيّر في الإصدار {v}:",
  "po.v.same": "لم يتغير شيء في البنود أو الشروط.",
  "po.v.show": "عرض الإصدار {v}", "po.v.hide": "إخفاء الإصدار {v}",
  "po.d.added": "بند مضاف: {d}", "po.d.removed": "بند محذوف: {d}",
  "po.d.qty": "تغيّرت الكمية: {d}",
  "po.d.price": "تغيّر سعر الوحدة: {d}",
  "po.d.tax": "تغيّر رمز الضريبة: {d}",
  "po.d.account": "تغيّر الحساب: {d}",
  "po.d.text": "تغيّر الوصف: {d}",
  "po.d.term": "تغيّر شرط: {t}",
  "po.where": "أين يظهر هذا",
  "po.w.list": "في قائمة", "po.w.commit": "في",
  "po.w.receipt": "بضائع مستلمة:", "po.w.bill": "فاتورة مطابقة:",
  "po.w.payBill": "في الذمم الدائنة باسم",
  "po.w.audit": "كل خطوة على هذا الأمر في سجل التدقيق، بالأسماء " +
    "والأرقام، ولا مبالغ أبدًا.",
  "po.ex.why": "كيف يُحسب هذا",
  "po.ex.vatTitle": "ضريبة القيمة المضافة على هذا الأمر",
  "po.ex.totalTitle": "إجمالي هذا الأمر",
  "po.ex.vatSummary": "تُحسب الضريبة على كل بند بسعر رمزه الضريبي في " +
    "تاريخ الأمر، وتُقرّب نصفًا إلى أعلى، ثم تُجمع.",
  "po.ex.totalSummary": "الإجمالي هو صافي كل البنود مضافًا إليه " +
    "ضريبتها.",
  "po.ex.rule": "البنود الخاضعة للسعر المعياري تحمل السعر النافذ في " +
    "تاريخ الأمر؛ والبنود الصفرية والمعفاة وخارج النطاق لا تحمل شيئًا.",
  "po.ex.cite": "أسعار ضريبة القيمة المضافة في الإمارات كما في حزمة " +
    "القواعد",
  "po.ex.scope": "ضريبة القيمة المضافة في الإمارات",
  "po.ex.notDone": "لا تُحسب الضريبة العكسية ولا ضريبة الاستيراد على " +
    "الأمر.",
  "po.ex.from": "هذا الأمر", "po.ex.code": "رمز الضريبة {code}",
  "po.ex.qty": "الكمية {q}",
  "po.ex.line": "{d}: {q} بسعر الوحدة",
  "po.ex.lineVat": "{d} ({code})",
  "po.form.new": "أمر شراء جديد",
  "po.form.edit": "تغيير {n} الإصدار {v}",
  "po.form.intro": "المسودة لك تغيّرها حتى ترسلها للتوقيع. يُحدد المسار " +
    "بالمبلغ ومركز التكلفة عند الإرسال.",
  "po.form.fromReq": "بدأ من طلب الشراء {n}: نُسخت بنوده وتقديراته. " +
    "اختر المورد.",
  "po.form.fromRfq": "بدأ من عرض السعر {n}: نُسخ المورد الذي رُسي عليه " +
    "وأسعاره المعروضة.",
  "po.form.fromGone": "طلب الشراء أو عرض السعر غير جاهز للطلب منه. هذا " +
    "أمر فارغ.",
  "po.form.notYours": "لا يغيّر هذا الإصدار إلا من أعدّه، وما دام " +
    "مسودة فقط.",
  "po.form.pick": "اختر",
  "po.form.addSupplier": "مورد جديد؟ أضفه في الذمم الدائنة أولًا.",
  "po.form.lockedSupplier": "استُلمت بضائع أو فوترت على هذا الأمر، لذا " +
    "لا يتغير المورد.",
  "po.form.lines": "البنود",
  "po.form.desc": "البند {n}: ما المطلوب",
  "po.form.qty": "الكمية", "po.form.unit": "سعر الوحدة",
  "po.form.tax": "رمز الضريبة", "po.form.account": "حساب المصروف",
  "po.form.item": "صنف المخزون (اختياري)",
  "po.form.addLine": "إضافة بند", "po.form.removeLine": "حذف البند",
  "po.form.lockedLine": "استُلمت بضائع أو فوترت على هذا البند: تبقى " +
    "{q} على الأقل، ولا يتغير رمز الضريبة ولا الحساب.",
  "po.form.payDays": "أيام الدفع من الفاتورة",
  "po.form.delivery": "تاريخ التسليم الذي وعد به المورد",
  "po.form.deliverTo": "التسليم إلى",
  "po.form.notes": "ملاحظات للمورد",
  "po.form.save": "حفظ المسودة",
  "po.err.supplier": "اختر موردًا من قائمة الذمم الدائنة.",
  "po.err.centre": "اختر مركز تكلفة.",
  "po.err.payDays": "اكتب أيام الدفع رقمًا صحيحًا من 0 إلى 365.",
  "po.err.lines": "يحمل الأمر من 1 إلى {max} بندًا.",
  "po.err.desc": "البند {n}: اذكر ما المطلوب.",
  "po.err.qty": "البند {n}: اكتب كمية أكبر من صفر، بثلاث خانات عشرية " +
    "على الأكثر.",
  "po.err.unit": "البند {n}: اكتب سعر الوحدة، مثل 125.50.",
  "po.err.account": "البند {n}: اختر حساب مصروف.",
  "po.err.floor": "البند {n}: لا تقل الكمية عما استُلم أو فوتر ({q}).",
  "po.err.refused": "لم تُحفظ المسودة. راجع المورد والتواريخ والبنود ثم " +
    "حاول مجددًا.",
  "po.pdf.title": "أمر شراء",
  "po.pdf.sub": "{n}، الإصدار {v}",
  "po.pdf.number": "رقم الأمر", "po.pdf.version": "الإصدار",
  "po.pdf.date": "تاريخ الأمر", "po.pdf.centre": "مركز التكلفة",
  "po.pdf.trnIs": "الرقم الضريبي {t}",
  "po.pdf.lines": "البنود", "po.pdf.no": "رقم",
  "po.pdf.desc": "الوصف", "po.pdf.account": "الحساب",
  "po.pdf.qty": "الكمية", "po.pdf.unit": "سعر الوحدة",
  "po.pdf.tax": "الضريبة", "po.pdf.net": "الصافي",
  "po.pdf.vat": "ضريبة القيمة المضافة",
  "po.pdf.gross": "الإجمالي مع الضريبة", "po.pdf.totals": "الإجماليات",
  "po.pdf.terms": "الشروط", "po.pdf.payDays": "الدفع",
  "po.pdf.payDaysText": "خلال {n} يومًا من الفاتورة",
  "po.pdf.delivery": "تاريخ التسليم", "po.pdf.deliverTo": "التسليم إلى",
  "po.pdf.quote": "يرجى ذكر رقم الأمر {n} على إشعار التسليم وعلى " +
    "الفاتورة.",
  "po.pdf.draft": "غير موقَّع: لا يتصرف المورد بناءً على هذا الأمر بعد.",
  "set.title": "إعدادات المشتريات",
  "set.na": "الموارد البشرية والمدير العام وحدهم يغيّرون إعدادات " +
    "المشتريات.",
  "set.intro": "مدى تطابق فاتورة المورد مع الأمر والبضائع المستلمة، " +
    "ومن يوقّع أمرًا بكل حجم.",
  "set.tol": "حدود التسامح في مطابقة الفواتير",
  "set.tolIntro": "بند الفاتورة ضمن هذه الحدود يطابق؛ والفرق الأكبر " +
    "يوقفه حتى يسلّمه مقعد مالي مع سبب. النسب بخانتين عشريتين، من 0 " +
    "إلى 50.",
  "set.qty": "تسامح الكمية (%)", "set.price": "تسامح السعر (%)",
  "set.over": "حد الاستلام الزائد (%)",
  "set.abs": "فرق البند حتى هذا المبلغ يطابق دائمًا",
  "set.saveTol": "حفظ حدود التسامح",
  "set.err.pct": "اكتب كل نسبة من 0 إلى 50، بخانتين عشريتين على الأكثر.",
  "set.err.amt": "اكتب المبلغ، مثل 5.00.",
  "set.routes": "مسارات التوقيع",
  "set.routesIntro": "كل قاعدة سلّم من الشرائح، الأصغر أولًا: صافي " +
    "الأمر يختار أول شريحة تغطيه. الشريحة الأخيرة بلا حد. قاعدة كل " +
    "مراكز التكلفة الأخرى يجب أن تبقى.",
  "set.ruleFor": "قاعدة {c}", "set.star": "كل مراكز التكلفة الأخرى",
  "set.tier": "الشريحة {n}", "set.upTo": "حتى (صافي)",
  "set.noLimit": "بلا حد", "set.noLimitAsk": "بلا حد",
  "set.steps": "من يوقّع، بالترتيب",
  "set.addTier": "إضافة شريحة أصغر", "set.removeTier": "حذف الشريحة",
  "set.addRule": "إضافة قاعدة لمركز تكلفة",
  "set.removeRule": "حذف هذه القاعدة",
  "set.saveRoutes": "حفظ المسارات",
  "set.reset": "العودة إلى القواعد الأولى",
  "set.resetDone": "عادت القواعد الأولى.",
  "set.saved": "حُفظ.",
  "set.unchanged": "لم يُحفظ شيء: رُفضت الإعدادات أو هي نفسها.",
  "set.err.no-star": "أبقِ قاعدة كل مراكز التكلفة الأخرى.",
  "set.err.centre": "قاعدة تسمّي مركز تكلفة غير صحيح.",
  "set.err.twice": "لمركز تكلفة قاعدتان.",
  "set.err.no-tier": "كل قاعدة تحتاج من شريحة إلى عشر شرائح.",
  "set.err.steps": "كل شريحة تحتاج شخصًا واحدًا على الأقل يوقّع.",
  "set.err.order": "مبالغ الشرائح تتصاعد، والشريحة الأخيرة وحدها بلا حد.",
  "set.err.no-limit": "الشريحة الأخيرة في كل قاعدة بلا حد.",
  "set.err.amount": "اكتب مبلغ كل شريحة، أكبر من صفر.",
  "set.sample": "كيف يُوجَّه أمر",
  "set.sampleAmount": "مبلغ صافٍ للتجربة",
  "set.sampleCentre": "مركز التكلفة",
  "set.sampleBad": "اكتب مبلغًا لترى من يوقّعه.",
  "set.sampleFor": "صافٍ، لـ {c}:",
  "set.sampleRule": "القاعدة المستخدمة هي قاعدة {c}؛ تُطبق أول شريحة " +
    "تغطي المبلغ.",
  "set.sampleOut": "يوقّعه: {steps}.",
  "set.sampleNone": "لا تغطيه أي شريحة: لا يمكن إرسال أمر بهذا الحجم " +
    "للتوقيع.",
};
