/**
 * Wording of the approval flow engine. Logic returns stable codes and
 * string parameters; this file holds the words. Both catalogues have the
 * same keys and the same {placeholders} (a test checks it).
 */
export const EN: Record<string, string> = {
  "problem.FIELD_VALUE_NEEDED": "Give the value the field is compared with.",
  "problem.FIELD_LIST_NEEDED": "List at least one value.",
  "problem.FIELD_RANGE_NEEDED": "A between range needs both ends.",
  "problem.FIELD_SUM_LINE_ONLY": "Only line fields can be totalled.",
  "problem.EXPR_CONDITION_SHAPE": "A condition is incomplete.",
  "problem.EXPR_NUMBER": "Enter a whole number.",
  "problem.EXPR_RANGE_NEEDED": "A between range needs both amounts.",
  "problem.EXPR_RANGE_ORDER":
    "In a between range the first amount must be the smaller one.",
  "problem.EXPR_DATE": "Enter dates as a full date.",
  "problem.EXPR_DATE_RANGE_NEEDED": "A date range needs both dates.",
  "problem.EXPR_DATE_ORDER":
    "In a date range the first date must be the earlier one.",
  "problem.EXPR_LIST_EMPTY": "Choose at least one value.",
  "problem.EXPR_TOO_MANY":
    "An expression can have at most {max} conditions and groups.",
  "problem.EXPR_TOO_DEEP": "Groups can be nested at most {max} deep.",
  "problem.EXPR_GROUP_SHAPE":
    "A group needs all of or any of, and its conditions.",
  "problem.EXPR_GROUP_EMPTY":
    "A group has no conditions. Add one or remove the group.",
  "problem.SUB_STEP_NAME": "Give every step of a branch a name.",
  "problem.SUB_STEP_SHAPE": "Step {step} is incomplete.",
  "problem.SUB_STEP_APPROVER":
    "Step {step} of {branch} needs either a role or named people.",
  "problem.SUB_BRANCH_NAME": "Give every branch a name.",
  "problem.SUB_BRANCH_EMPTY": "Every branch needs at least one step.",
  "problem.SUB_STEPS_MAX": "A branch can have at most {max} steps.",
  "problem.SUB_BRANCHES_MIN": "Parallel sub-chains need two branches.",
  "problem.SUB_BRANCHES_MAX": "A level can have at most {max} branches.",
  "problem.RULESET_SHAPE": "The rule set is incomplete.",
  "problem.RULESET_AMOUNT": "An amount must be whole fils as digits.",
  "problem.RULESET_LEVELS": "A rule needs one to {max} levels.",
  "problem.RULESET_RULES": "A rule set needs one to {max} rules.",
  "problem.CONSECUTIVE_LEVEL":
    "You signed off the previous level, so someone else must sign this one.",
  "problem.DELEGATE_SELF": "Choose someone else to cover your sign-offs.",
  "problem.DELEGATE_DATES":
    "The last day of cover is before the first day. Check the dates.",
  "problem.DELEGATE_PAST":
    "The cover ends in the past. Choose dates from today onwards.",
  "problem.DELEGATE_TOO_LONG":
    "Cover can last at most {max} days. Add a new one after that.",
  "problem.FALLBACK_NO_ROLE": "There is no role {role}.",
  "problem.FALLBACK_NO_TARGET":
    "There is no role {role} to send the requests of {from} to.",
  "problem.FALLBACK_LOOP":
    "The chain loops through {role}: every chain must end at a top role.",
  "problem.BULK_NEVER":
    "This kind of document moves money or a control: sign it off alone.",
  "problem.BULK_OVER_ITEM":
    "{amount} is above your bulk limit of {limit}: sign it off alone.",
  "problem.BULK_OVER_TOTAL":
    "The ticked items add up to {total}, above your limit of {limit}.",
  "problem.BULK_OFF": "Bulk sign-off is switched off for this company.",
  "problem.BULK_NONE": "Tick at least one request.",
  "problem.BULK_TOO_MANY": "Sign off at most {max} requests at once.",
  "op.eq": "is", "op.ne": "is not", "op.gt": "is more than",
  "op.gte": "is at least", "op.lt": "is less than", "op.lte": "is at most",
  "op.between": "is between", "op.contains": "contains",
  "op.in": "is one of", "op.notIn": "is none of", "op.empty": "is empty",
  "op.notEmpty": "is filled in",
  "num.gte": "at least", "num.gt": "more than", "num.lte": "at most",
  "num.lt": "less than", "num.eq": "exactly",
  "field.amount": "Amount", "field.discountBps": "Discount",
  "field.rateDeviationBps": "Rate deviation", "field.docDate":
    "Document date", "field.department": "Department",
  "field.branch": "Branch", "field.costCentre": "Cost centre",
  "field.itemGroup": "Item group", "field.party": "Supplier or customer",
  "field.project": "Project", "field.requesterPosition":
    "Requester's position", "field.requesterGrade": "Requester's grade",
  "subject.sum": "Total of the lines' {name}",
  "subject.all": "Every line's {name}", "subject.any": "Any line's {name}",
  "text.cond": "{subject} {op} {value}", "text.empty": "{subject} {op}",
  "text.between": "{subject} is between {a} and {b}",
  "text.num": "{field} {op} {value}",
  "text.numBetween": "{field} between {a} and {b}",
  "text.onOrAfter": "Document date on or after {value}",
  "text.onOrBefore": "Document date on or before {value}",
  "text.dateRange": "Document date from {a} to {b}",
  "text.listIs": "{field} is {values}",
  "text.listIsNot": "{field} is not {values}",
  "text.budgetNONE": "No budget covers it",
  "text.budgetOVER": "Over budget", "text.budgetWITHIN": "Within budget",
  "text.and": " and ", "text.or": " or ",
  "miss.notMet": "not met: {text}",
  "miss.none": "none of these is met: {text}",
  "level.up": "{name} ({n} up)",
  "level.noManager": "{name} (no manager on record)",
  "level.noLimit": "{name} (no manager with a high enough limit)",
  "level.person": "{name}: {person}",
  "bulk.summary": "Signed off {done} of {total}.",
  "bulk.summaryRefused":
    "Signed off {done} of {total}. Not signed off: {list}",
  "bulk.item": "{ref} ({reason})",
};

// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
export const AR: Record<string, string> = {
  "problem.FIELD_VALUE_NEEDED": "أدخل القيمة التي يُقارَن بها الحقل.",
  "problem.FIELD_LIST_NEEDED": "اذكر قيمة واحدة على الأقل.",
  "problem.FIELD_RANGE_NEEDED": "النطاق (بين) يحتاج الطرفين.",
  "problem.FIELD_SUM_LINE_ONLY": "يمكن جمع حقول البنود فقط.",
  "problem.EXPR_CONDITION_SHAPE": "الشرط غير مكتمل.",
  "problem.EXPR_NUMBER": "أدخل عددًا صحيحًا.",
  "problem.EXPR_RANGE_NEEDED": "النطاق (بين) يحتاج المبلغين.",
  "problem.EXPR_RANGE_ORDER":
    "في النطاق (بين) يجب أن يكون المبلغ الأول هو الأصغر.",
  "problem.EXPR_DATE": "أدخل التاريخ كاملًا.",
  "problem.EXPR_DATE_RANGE_NEEDED": "نطاق التاريخ يحتاج تاريخين.",
  "problem.EXPR_DATE_ORDER":
    "في نطاق التاريخ يجب أن يكون التاريخ الأول هو الأسبق.",
  "problem.EXPR_LIST_EMPTY": "اختر قيمة واحدة على الأقل.",
  "problem.EXPR_TOO_MANY":
    "يمكن أن يضم التعبير {max} شرطًا ومجموعة على الأكثر.",
  "problem.EXPR_TOO_DEEP": "يمكن تداخل المجموعات {max} مستويات على الأكثر.",
  "problem.EXPR_GROUP_SHAPE": "المجموعة تحتاج (كل) أو (أي) مع شروطها.",
  "problem.EXPR_GROUP_EMPTY": "المجموعة بلا شروط. أضف شرطًا أو احذفها.",
  "problem.SUB_STEP_NAME": "أعطِ كل خطوة في الفرع اسمًا.",
  "problem.SUB_STEP_SHAPE": "الخطوة {step} غير مكتملة.",
  "problem.SUB_STEP_APPROVER":
    "الخطوة {step} في {branch} تحتاج دورًا أو أشخاصًا محددين.",
  "problem.SUB_BRANCH_NAME": "أعطِ كل فرع اسمًا.",
  "problem.SUB_BRANCH_EMPTY": "كل فرع يحتاج خطوة واحدة على الأقل.",
  "problem.SUB_STEPS_MAX": "يمكن أن يضم الفرع {max} خطوات على الأكثر.",
  "problem.SUB_BRANCHES_MIN": "السلاسل الفرعية المتوازية تحتاج فرعين.",
  "problem.SUB_BRANCHES_MAX": "يمكن أن يضم المستوى {max} فروع على الأكثر.",
  "problem.RULESET_SHAPE": "مجموعة القواعد غير مكتملة.",
  "problem.RULESET_AMOUNT": "يجب أن يكون المبلغ فلسات كاملة بأرقام فقط.",
  "problem.RULESET_LEVELS": "القاعدة تحتاج من مستوى إلى {max} مستويات.",
  "problem.RULESET_RULES": "مجموعة القواعد تحتاج من قاعدة إلى {max} قواعد.",
  "problem.CONSECUTIVE_LEVEL":
    "وقّعتَ على المستوى السابق، لذا يجب أن يوقّع شخص آخر هذا المستوى.",
  "problem.DELEGATE_SELF": "اختر شخصًا آخر ينوب عنك في التوقيع.",
  "problem.DELEGATE_DATES": "آخر يوم للإنابة قبل أول يوم. راجع التواريخ.",
  "problem.DELEGATE_PAST": "تنتهي الإنابة في الماضي. اختر تواريخ من اليوم.",
  "problem.DELEGATE_TOO_LONG":
    "تدوم الإنابة {max} يومًا على الأكثر. أضف إنابة جديدة بعدها.",
  "problem.FALLBACK_NO_ROLE": "لا يوجد دور باسم {role}.",
  "problem.FALLBACK_NO_TARGET":
    "لا يوجد دور باسم {role} لتوجيه طلبات {from} إليه.",
  "problem.FALLBACK_LOOP":
    "السلسلة تدور عبر {role}: يجب أن تنتهي كل سلسلة عند دور أعلى.",
  "problem.BULK_NEVER":
    "هذا النوع من المستندات يحرّك مالًا أو ضبطًا: وقّعه منفردًا.",
  "problem.BULK_OVER_ITEM":
    "{amount} أعلى من حدّك الجماعي البالغ {limit}: وقّعه منفردًا.",
  "problem.BULK_OVER_TOTAL":
    "مجموع البنود المحددة {total}، وهو أعلى من حدّك البالغ {limit}.",
  "problem.BULK_OFF": "التوقيع الجماعي متوقف في هذه الشركة.",
  "problem.BULK_NONE": "حدّد طلبًا واحدًا على الأقل.",
  "problem.BULK_TOO_MANY": "وقّع على {max} طلبات على الأكثر دفعة واحدة.",
  "op.eq": "يساوي", "op.ne": "لا يساوي", "op.gt": "أكبر من",
  "op.gte": "لا يقل عن", "op.lt": "أقل من", "op.lte": "لا يزيد على",
  "op.between": "بين", "op.contains": "يحتوي على",
  "op.in": "واحد من", "op.notIn": "ليس أيًّا من", "op.empty": "فارغ",
  "op.notEmpty": "مملوء",
  "num.gte": "لا يقل عن", "num.gt": "أكبر من", "num.lte": "لا يزيد على",
  "num.lt": "أقل من", "num.eq": "يساوي تمامًا",
  "field.amount": "المبلغ", "field.discountBps": "الخصم",
  "field.rateDeviationBps": "انحراف السعر", "field.docDate":
    "تاريخ المستند", "field.department": "القسم",
  "field.branch": "الفرع", "field.costCentre": "مركز التكلفة",
  "field.itemGroup": "مجموعة الصنف", "field.party": "المورّد أو العميل",
  "field.project": "المشروع", "field.requesterPosition":
    "وظيفة مقدّم الطلب", "field.requesterGrade": "درجة مقدّم الطلب",
  "subject.sum": "مجموع {name} في البنود",
  "subject.all": "{name} في كل بند", "subject.any": "{name} في أي بند",
  "text.cond": "{subject} {op} {value}", "text.empty": "{subject} {op}",
  "text.between": "{subject} بين {a} و{b}",
  "text.num": "{field} {op} {value}",
  "text.numBetween": "{field} بين {a} و{b}",
  "text.onOrAfter": "تاريخ المستند في {value} أو بعده",
  "text.onOrBefore": "تاريخ المستند في {value} أو قبله",
  "text.dateRange": "تاريخ المستند من {a} إلى {b}",
  "text.listIs": "{field} هو {values}",
  "text.listIsNot": "{field} ليس {values}",
  "text.budgetNONE": "لا توجد ميزانية تغطيه",
  "text.budgetOVER": "فوق الميزانية", "text.budgetWITHIN": "ضمن الميزانية",
  "text.and": " و", "text.or": " أو ",
  "miss.notMet": "غير متحقق: {text}",
  "miss.none": "لا يتحقق أيٌّ من هذه: {text}",
  "level.up": "{name} (المستوى {n} للأعلى)",
  "level.noManager": "{name} (لا يوجد مدير مسجّل)",
  "level.noLimit": "{name} (لا يوجد مدير بحدّ كافٍ)",
  "level.person": "{name}: {person}",
  "bulk.summary": "جرى التوقيع على {done} من {total}.",
  "bulk.summaryRefused":
    "جرى التوقيع على {done} من {total}. لم يُوقَّع على: {list}",
  "bulk.item": "{ref} ({reason})",
};

/** The text for `key` in `lang` with {placeholders} filled in. */
export function say(
  lang: "en" | "ar",
  key: string,
  params: Record<string, string> = {},
): string {
  const text = (lang === "ar" ? AR : EN)[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_m, name: string) =>
    params[name] ?? `{${name}}`);
}
