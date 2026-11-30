// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/**
 * Words of supplier ageing (the second section of the Suppliers
 * page): keys `age.`. Neutral words: amounts and days past a due
 * date, never a rating or a statement about any supplier.
 */
export const EN_AGE = {
  "age.title": "Supplier ageing: what is owed",
  "age.note": "Bills booked in Payables and not paid yet, at their gross " +
    "(net plus VAT), by how many days past the due date they are on " +
    "{date}. Each row opens its bills; each figure shows how it is " +
    "worked out.",
  "age.off": "Payables is off, so there are no supplier bills to age " +
    "here.",
  "age.empty": "No booked bill is waiting to be paid, so nothing is owed " +
    "to a supplier on this day.",
  "age.waiting": "{n} bills are in draft or waiting for sign-off in " +
    "Payables: not yet owed, so not counted above.",
  "age.waitingOne": "1 bill is in draft or waiting for sign-off in " +
    "Payables: not yet owed, so not counted above.",
  "age.total": "Total",
  "age.col.supplier": "Supplier",
  "age.col.notDue": "Not yet due",
  "age.col.d30": "1 to 30 days",
  "age.col.d60": "31 to 60 days",
  "age.col.d90": "61 to 90 days",
  "age.col.over90": "Over 90 days",
  "age.col.noDue": "No due date",
  "age.col.total": "Total owed",
  "age.col.oldest": "Oldest overdue",
  "age.f.sort": "Sort ageing by",
  "age.f.byTotal": "Total owed",
  "age.f.byOldest": "Oldest overdue",
  "age.days": "{n} days",
  "age.day": "1 day",
  "age.noneLate": "None overdue",
  "age.d.bills": "Bills owed to {name}",
  "age.d.due": "due {date},",
  "age.d.noDue": "no due date,",
  "age.d.notLate": "not past due:",
  "age.d.late": "{n} days past due:",
  "age.d.lateOne": "1 day past due:",
  "age.x.waiting": "Not yet owed",
  "age.x.all": "All suppliers",
  "age.x.rule.notDue": "Each booked, unpaid bill due on {date} or later, " +
    "at its gross (net plus VAT), added up. Due on that day is not yet " +
    "due.",
  "age.x.rule.d30": "Each booked, unpaid bill 1 to 30 days past its due " +
    "date on {date}, at its gross (net plus VAT), added up.",
  "age.x.rule.d60": "Each booked, unpaid bill 31 to 60 days past its due " +
    "date on {date}, at its gross (net plus VAT), added up.",
  "age.x.rule.d90": "Each booked, unpaid bill 61 to 90 days past its due " +
    "date on {date}, at its gross (net plus VAT), added up.",
  "age.x.rule.over90": "Each booked, unpaid bill more than 90 days past " +
    "its due date on {date}, at its gross (net plus VAT), added up.",
  "age.x.rule.noDue": "Each booked, unpaid bill with no due date typed, " +
    "at its gross (net plus VAT), added up.",
  "age.x.rule.total": "Every booked, unpaid bill, at its gross (net plus " +
    "VAT), added up across all the columns.",
  "age.x.rule.oldest": "The most days past due of any booked, unpaid " +
    "bill: the days from its due date to {date}.",
  "age.x.rule.waiting": "Bills in Payables still in draft or waiting for " +
    "sign-off. They are not booked, so they are not owed yet.",
  "age.x.bill": "{number}, due {due}: {late}",
  "age.x.billNoDue": "{number}, no due date",
  "age.x.notLate": "not past due",
  "age.x.late": "{n} days past due",
  "age.x.waitingBill": "{number}, {state}",
  "age.x.draft": "draft",
  "age.x.toSign": "waiting for sign-off",
  "age.x.from": "Payables bill, at #/payables/bills/{id}",
  "age.x.cite": "Our own working, from Payables' bills here",
  "age.x.nothing": "No bill falls here.",
  "age.x.not": "Paid and declined bills are left out, and so are bills " +
    "not booked yet. This counts amounts and dates only; it says " +
    "nothing about any supplier.",
  "age.x.scope": "Payables bills as of {date}",
} as const;

export const AR_AGE: Record<keyof typeof EN_AGE, string> = {
  "age.title": "أعمار مستحقات الموردين: ما هو مستحق",
  "age.note": "فواتير مقيّدة في الذمم الدائنة ولم تُدفع بعد، بإجماليها " +
    "(الصافي مع ضريبة القيمة المضافة)، حسب عدد الأيام بعد تاريخ " +
    "الاستحقاق في {date}. كل صف يفتح فواتيره؛ وكل رقم يبيّن طريقة حسابه.",
  "age.off": "الذمم الدائنة متوقفة، فلا توجد فواتير موردين لحساب " +
    "أعمارها هنا.",
  "age.empty": "لا توجد فاتورة مقيّدة تنتظر الدفع، فلا شيء مستحق لأي " +
    "مورّد في هذا اليوم.",
  "age.waiting": "{n} فواتير مسودة أو بانتظار التوقيع في الذمم الدائنة: " +
    "غير مستحقة بعد، فلا تُحسب أعلاه.",
  "age.waitingOne": "فاتورة واحدة مسودة أو بانتظار التوقيع في الذمم " +
    "الدائنة: غير مستحقة بعد، فلا تُحسب أعلاه.",
  "age.total": "الإجمالي",
  "age.col.supplier": "المورّد",
  "age.col.notDue": "لم تستحق بعد",
  "age.col.d30": "من 1 إلى 30 يومًا",
  "age.col.d60": "من 31 إلى 60 يومًا",
  "age.col.d90": "من 61 إلى 90 يومًا",
  "age.col.over90": "أكثر من 90 يومًا",
  "age.col.noDue": "بلا تاريخ استحقاق",
  "age.col.total": "إجمالي المستحق",
  "age.col.oldest": "أقدم تأخير",
  "age.f.sort": "رتّب أعمار المستحقات حسب",
  "age.f.byTotal": "إجمالي المستحق",
  "age.f.byOldest": "أقدم تأخير",
  "age.days": "{n} يومًا",
  "age.day": "يوم واحد",
  "age.noneLate": "لا تأخير",
  "age.d.bills": "الفواتير المستحقة لـ {name}",
  "age.d.due": "تستحق في {date}،",
  "age.d.noDue": "بلا تاريخ استحقاق،",
  "age.d.notLate": "لم يمض تاريخ استحقاقها:",
  "age.d.late": "{n} يومًا بعد الاستحقاق:",
  "age.d.lateOne": "يوم واحد بعد الاستحقاق:",
  "age.x.waiting": "غير مستحقة بعد",
  "age.x.all": "كل الموردين",
  "age.x.rule.notDue": "كل فاتورة مقيّدة غير مدفوعة تستحق في {date} أو " +
    "بعده، بإجماليها (الصافي مع الضريبة)، مجموعة. ما يستحق في ذلك اليوم " +
    "لم يستحق بعد.",
  "age.x.rule.d30": "كل فاتورة مقيّدة غير مدفوعة مضى على تاريخ " +
    "استحقاقها من 1 إلى 30 يومًا في {date}، بإجماليها، مجموعة.",
  "age.x.rule.d60": "كل فاتورة مقيّدة غير مدفوعة مضى على تاريخ " +
    "استحقاقها من 31 إلى 60 يومًا في {date}، بإجماليها، مجموعة.",
  "age.x.rule.d90": "كل فاتورة مقيّدة غير مدفوعة مضى على تاريخ " +
    "استحقاقها من 61 إلى 90 يومًا في {date}، بإجماليها، مجموعة.",
  "age.x.rule.over90": "كل فاتورة مقيّدة غير مدفوعة مضى على تاريخ " +
    "استحقاقها أكثر من 90 يومًا في {date}، بإجماليها، مجموعة.",
  "age.x.rule.noDue": "كل فاتورة مقيّدة غير مدفوعة بلا تاريخ استحقاق، " +
    "بإجماليها (الصافي مع الضريبة)، مجموعة.",
  "age.x.rule.total": "كل فاتورة مقيّدة غير مدفوعة، بإجماليها (الصافي " +
    "مع الضريبة)، مجموعة عبر كل الأعمدة.",
  "age.x.rule.oldest": "أكبر عدد أيام بعد الاستحقاق لأي فاتورة مقيّدة " +
    "غير مدفوعة: الأيام من تاريخ استحقاقها إلى {date}.",
  "age.x.rule.waiting": "فواتير في الذمم الدائنة ما زالت مسودة أو " +
    "بانتظار التوقيع. لم تُقيّد، فهي غير مستحقة بعد.",
  "age.x.bill": "{number}، تستحق في {due}: {late}",
  "age.x.billNoDue": "{number}، بلا تاريخ استحقاق",
  "age.x.notLate": "لم يمض تاريخ استحقاقها",
  "age.x.late": "{n} يومًا بعد الاستحقاق",
  "age.x.waitingBill": "{number}، {state}",
  "age.x.draft": "مسودة",
  "age.x.toSign": "بانتظار التوقيع",
  "age.x.from": "فاتورة في الذمم الدائنة، في #/payables/bills/{id}",
  "age.x.cite": "حسابنا نحن، من فواتير الذمم الدائنة هنا",
  "age.x.nothing": "لا فاتورة هنا.",
  "age.x.not": "الفواتير المدفوعة والمرفوضة مستبعدة، وكذلك الفواتير غير " +
    "المقيّدة بعد. هذا يعدّ المبالغ والتواريخ فقط؛ ولا يقول شيئًا عن أي " +
    "مورّد.",
  "age.x.scope": "فواتير الذمم الدائنة في {date}",
};
