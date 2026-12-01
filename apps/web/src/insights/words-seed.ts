// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude.
type Pair = readonly [en: string, ar: string];

/** The seeded demo names (en and ar). Every key starts with `sd.`. */
export const WORDS_SEED = {
  "sd.rule.1": ["Website visits fall by 20 percent on the week",
    "تراجع زيارات الموقع بنسبة 20 بالمئة خلال الأسبوع"],
  "sd.rule.2": ["Social engagement rate below 1 percent",
    "معدل التفاعل الاجتماعي أقل من 1 بالمئة"],
  "sd.rule.3": ["Applications fall by 25 percent on the week",
    "تراجع الطلبات بنسبة 25 بالمئة خلال الأسبوع"],
  "sd.view.1": ["Website, last four weeks",
    "الموقع الإلكتروني، آخر أربعة أسابيع"],
  "sd.view.2": ["Where visitors come from", "من أين يأتي الزوار"],
  "sd.view.3": ["Social, last four weeks against the four before",
    "التواصل الاجتماعي، آخر أربعة أسابيع مقابل الأربعة السابقة"],
  "sd.owner": ["demo-company-account", "حساب الشركة التجريبي"],
  "sd.post.1": ["We are hiring in Dubai", "نحن نوظّف في دبي"],
  "sd.post.2": ["Our Emiratisation journey", "رحلتنا في التوطين"],
  "sd.post.3": ["Life at the company", "الحياة في الشركة"],
  "sd.post.4": ["Meet the finance team", "تعرّف على فريق المالية"],
  "sd.post.5": ["Office day in pictures", "يوم في المكتب بالصور"],
  "sd.post.6": ["Ramadan working hours", "ساعات العمل في رمضان"],
  "sd.post.7": ["Welcome our new colleagues", "نرحّب بزملائنا الجدد"],
  "sd.post.8": ["Join our team", "انضم إلى فريقنا"],
  "sd.post.9": ["A note on our new careers page",
    "ملاحظة عن صفحة الوظائف الجديدة"],
  "sd.post.10": ["A day in the office", "يوم في المكتب"],
  "sd.post.11": ["Behind the scenes", "خلف الكواليس"],
  "sd.post.week": ["Weekly update {n}", "التحديث الأسبوعي {n}"],
  "sd.post.tour": ["Office tour part {n}", "جولة في المكتب، الجزء {n}"],
} as const satisfies Record<string, Pair>;
