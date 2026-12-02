// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).

type Pair = readonly [en: string, ar: string];

/**
 * The words of the expense claim journals and of the Expense accounts
 * screen (LEDGER 24bn), joined to the ledger's own list in words.ts. No
 * text here prints a bare four-digit account code: a code is always
 * printed with its name by the screen.
 */
export const MAP_WORDS = {
  // Claim journals on the existing pages.
  "source.expense-claim": ["Expense claim signed off",
    "مطالبة مصروف موقَّعة"],
  "source.expense-paid": ["Expense claims repaid",
    "تسديد مطالبات المصروفات"],
  "ev.expense-paid": ["Expense claims repaid with the {salaryFile}",
    "تسديد مطالبات المصروفات مع الملف"],
  "wait.no-claims": ["Waits for an expense claim to be signed off",
    "بانتظار توقيع مطالبة مصروف"],
  "term.claimNet": ["the claim before VAT", "المطالبة قبل الضريبة"],
  "term.claimVat": ["VAT shown on the receipt, held until a person " +
    "decides", "الضريبة الظاهرة في الإيصال، محتجزة حتى يقرر شخص"],
  "term.claimGross": ["the claim in full", "المطالبة كاملة"],
  "m.claimNote": ["A claim posts to the account its category names on " +
    "the Expense accounts screen in Setup. The VAT shown on the receipt " +
    "is held in the pending VAT account until a person decides; when " +
    "none is entered, none is posted. A claim is repaid with the " +
    "{salaryFile}, outside the file.",
  "تُرحَّل المطالبة إلى الحساب الذي تحدده فئتها في شاشة حسابات " +
    "المصروفات ضمن الإعداد. تُحتجز الضريبة الظاهرة في الإيصال في حساب " +
    "الضريبة المعلقة حتى يقرر شخص؛ وإن لم تُدخل فلا تُرحَّل ضريبة. " +
    "تُسدَّد المطالبة مع الملف خارجه."],
  "j.flags": ["Findings", "ملاحظات"],
  "flag.CATEGORY_NOT_MAPPED": ["No account is chosen for this category: " +
    "it went to the review account with VAT Not decided",
  "لم يُختر حساب لهذه الفئة: رُحِّلت إلى حساب المراجعة والضريبة لم " +
    "تُحدد"],
  "flag.ACCOUNT_NOT_OPEN": ["The account is not open in this chart",
    "الحساب غير مفتوح في هذا الدليل"],
  "flag.VAT_ON_RATED_KIND": ["VAT was entered on a mileage or per diem " +
    "claim, which carries none", "أُدخلت ضريبة على مطالبة مسافة أو بدل " +
    "يومي ولا ضريبة عليهما"],
  "why.map-invalid": ["A choice is not allowed: pick an open expense " +
    "account that is not a pay account, and a tax code from the table.",
  "اختيار غير مسموح: اختر حساب مصروف مفتوحًا ليس حساب رواتب، ورمز " +
    "ضريبة من الجدول."],
  "why.map-nothing": ["Nothing differs from what is in force.",
    "لا شيء يختلف عما هو معمول به."],
  "why.map-waiting": ["A change is already waiting for sign-off.",
    "يوجد تغيير بانتظار التوقيع."],

  // On a claim's page.
  "cl.title": ["In the ledger", "في الدفتر"],
  "cl.category": ["Category", "الفئة"],
  "cl.account": ["Ledger account", "حساب الدفتر"],
  "cl.vat": ["VAT on the receipt", "الضريبة في الإيصال"],
  "cl.vatHeld": ["Held in the pending VAT account until a person " +
    "decides", "محتجزة في حساب الضريبة المعلقة حتى يقرر شخص"],
  "cl.vatNone": ["None entered, so none is posted",
    "لم تُدخل ضريبة فلا تُرحَّل"],
  "cl.vatCode": ["VAT code", "رمز الضريبة"],
  "cl.confirm": ["A starting choice. Confirm it with the accountant.",
    "اختيار مبدئي. أكّده مع المحاسب."],
  "cl.noEntry": ["This category has no entry on the map, so the claim " +
    "goes to the review account, VAT Not decided.",
  "لا إدخال لهذه الفئة في الخريطة، لذا تذهب المطالبة إلى حساب " +
    "المراجعة والضريبة لم تُحدد."],
  "cl.waiting": ["Posts when the claim is signed off.",
    "تُرحَّل عند توقيع المطالبة."],
  "cl.earlier": ["Signed off before this demo: the demo posts nothing " +
    "for it", "موقَّعة قبل هذا العرض: لا يرحّل العرض شيئًا لها"],
  "cl.posted": ["Posted to the ledger", "رُحِّلت إلى الدفتر"],
  "cl.map": ["Open the Expense accounts screen",
    "افتح شاشة حسابات المصروفات"],

  // The Expense accounts screen.
  "em.title": ["Expense accounts", "حسابات المصروفات"],
  "em.lede": ["Which ledger account each kind of expense claim posts " +
    "to. These are starting choices from our own design, not advice: " +
    "confirm each with the company's accountant. A change needs a reason " +
    "and a second person to sign it off, and it applies to claims signed " +
    "off after that.",
  "أي حساب في الدفتر تُرحَّل إليه كل فئة من مطالبات المصروفات. هذه " +
    "اختيارات مبدئية من تصميمنا وليست نصيحة: أكّد كل منها مع محاسب " +
    "الشركة. يحتاج التغيير إلى سبب وإلى توقيع شخص ثانٍ، ويسري على " +
    "المطالبات الموقَّعة بعده."],
  "em.vatNote": ["VAT code Not decided means a person decides later. " +
    "The product never decides whether VAT can be taken back. Mileage " +
    "and per diem carry no VAT line. Confirm every VAT code with the " +
    "accountant.", "رمز الضريبة «لم يُحدد» يعني أن شخصًا يقرر لاحقًا. لا " +
    "يقرر المنتج أبدًا إمكانية استرداد الضريبة. المسافة والبدل اليومي " +
    "بلا بند ضريبة. أكّد كل رمز ضريبة مع المحاسب."],
  "em.col.category": ["Category", "الفئة"],
  "em.col.account": ["Account", "الحساب"],
  "em.col.vat": ["VAT code", "رمز الضريبة"],
  "em.col.receipt": ["Receipt", "الإيصال"],
  "em.col.route": ["Route", "المسار"],
  "em.col.source": ["Source", "المصدر"],
  "em.col.state": ["State", "الحالة"],
  "em.col.act": ["Change", "تغيير"],
  "em.receipt.yes": ["Required", "مطلوب"],
  "em.receipt.no": ["Not needed", "غير مطلوب"],
  "em.route.claim": ["Claim", "مطالبة"],
  "em.route.ap-first": ["Supplier bill first", "فاتورة المورد أولًا"],
  "em.vat.none": ["No VAT line", "بلا بند ضريبة"],
  "em.vat.UND": ["Not decided", "لم يُحدد"],
  "em.vat.SR": ["Standard rate", "السعر المعياري"],
  "em.vat.ZR": ["Zero rate", "السعر الصفري"],
  "em.vat.EX": ["Exempt", "معفى"],
  "em.vat.OOS": ["Out of scope", "خارج النطاق"],
  "em.source.design": ["Design choice, confirm with the accountant",
    "اختيار تصميمي، أكّده مع المحاسب"],
  "em.source.company": ["The company's choice", "اختيار الشركة"],
  "em.state.default": ["Starting choice", "اختيار مبدئي"],
  "em.state.changed": ["Changed by the company", "غيّرته الشركة"],
  "em.state.waiting": ["Change waiting for sign-off",
    "تغيير بانتظار التوقيع"],
  "em.d17": ["Check against FTA Decision 17 case: {case}",
    "راجع حالة قرار الهيئة 17: {case}"],
  "em.change": ["Change", "غيّر"],
  "em.cancel": ["Not now", "ليس الآن"],
  "em.send": ["Send for sign-off", "أرسل للتوقيع"],
  "em.sent": ["Sent to {name} to sign off", "أُرسل إلى {name} للتوقيع"],
  "em.form": ["Change for {category}", "تغيير لـ {category}"],
  "em.f.account": ["Ledger account", "حساب الدفتر"],
  "em.f.vat": ["VAT code", "رمز الضريبة"],
  "em.f.receipt": ["A receipt is required", "الإيصال مطلوب"],
  "em.f.route": ["Route", "المسار"],
  "em.f.reason": ["Why it changes", "سبب التغيير"],
  "em.f.back": ["Go back to the starting choice",
    "العودة إلى الاختيار المبدئي"],
  "em.readOnly": ["You can look but not change.",
    "يمكنك الاطلاع دون التغيير."],
  "em.waiting.title": ["Waiting for sign-off", "بانتظار التوقيع"],
  "em.waiting.by": ["Asked by {name} on {date}: {reason}",
    "طلب {name} في {date}: {reason}"],
  "em.waiting.for": ["Waiting for the General manager",
    "بانتظار المدير العام"],
  "em.sign": ["Sign off", "وقّع"],
  "em.decline": ["Decline", "ارفض"],
  "em.declineTitle": ["Decline this expense account change",
    "رفض تغيير خريطة حسابات المصروفات"],
  "em.declineSubmit": ["Decline the change", "ارفض التغيير"],
  "em.declineWhy": ["Why are you declining?", "لماذا ترفض؟"],
  "em.declineSend": ["Decline with this reason", "ارفض بهذا السبب"],
  "em.signed": ["Signed off. It applies to claims signed off from now.",
    "تم التوقيع. يسري على المطالبات الموقَّعة من الآن."],
  "em.declined": ["Declined. Nothing changed.",
    "تم الرفض. لم يتغير شيء."],
  "em.history.title": ["Changes so far", "التغييرات حتى الآن"],
  "em.history.none": ["No change has been asked for. Every category is " +
    "on its starting choice.", "لم يُطلب أي تغيير. كل فئة على اختيارها " +
    "المبدئي."],
  "em.history.signed": ["Signed off by {name} on {date}",
    "وقّعه {name} في {date}"],
  "em.history.declined": ["Declined by {name} on {date}: {note}",
    "رفضه {name} في {date}: {note}"],
  "em.change.account": ["{category}: account {account}",
    "{category}: الحساب {account}"],
  "em.change.vat": ["{category}: VAT code {value}",
    "{category}: رمز الضريبة {value}"],
  "em.change.receipt": ["{category}: receipt {value}",
    "{category}: الإيصال {value}"],
  "em.change.route": ["{category}: route {value}",
    "{category}: المسار {value}"],
  "em.change.d17case": ["{category}: Decision 17 case {value}",
    "{category}: حالة القرار 17 {value}"],
  "em.change.fallback": ["Review account: {account}",
    "حساب المراجعة: {account}"],
  "em.change.fallbackBack": ["Review account: back to the starting " +
    "choice", "حساب المراجعة: عودة إلى الاختيار المبدئي"],
  "em.change.back": ["{what}: back to the starting choice",
    "{what}: عودة إلى الاختيار المبدئي"],
  "em.fallback.title": ["A category with no entry",
    "فئة بلا إدخال"],
  "em.fallback.text": ["A claim whose category has no entry posts to " +
    "the account below with VAT Not decided, and says so on the journal. " +
    "It is never blocked and never put on a guessed account.",
  "المطالبة التي لا إدخال لفئتها تُرحَّل إلى الحساب أدناه والضريبة لم " +
    "تُحدد، ويُذكر ذلك في القيد. لا تُمنع ولا تُوضع على حساب مخمَّن."],
  "em.unmapped.title": ["Categories claims use that have no entry",
    "فئات تستخدمها المطالبات بلا إدخال"],
  "em.unmapped.none": ["Every category in use has an entry.",
    "لكل فئة مستخدمة إدخال."],
  "em.unmapped.choose": ["Choose an account", "اختر حسابًا"],
  "em.unmapped.note": ["Chosen by the company, not from our map.",
    "اختيار الشركة، ليس من خريطتنا."],
  "em.own.title": ["The company's own categories", "فئات الشركة الخاصة"],
} as const satisfies Record<string, Pair>;
