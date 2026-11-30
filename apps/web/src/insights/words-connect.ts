// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
/** Words for the connect screen, the file alternative and the privacy
 * connections block. No text here claims a live link or a partnership. */
type Pair = readonly [en: string, ar: string];
export const WORDS_CONNECT = {
  "cn.title": ["Connect {platform}", "ربط {platform}"],
  "cn.titleSite": ["Connect your website", "ربط موقعك الإلكتروني"],
  "cn.lede": ["A short look at what Connect does, before anything is " +
    "attached.", "نظرة قصيرة على ما يفعله الربط، قبل إرفاق أي شيء."],
  "cn.site": ["Website", "الموقع الإلكتروني"],
  "cn.reads.h": ["What we read", "ما نقرؤه"],
  "cn.never.h": ["What we never read", "ما لا نقرؤه أبدًا"],
  "cn.read.followers": ["How many followers the account has, and how " +
    "that changes", "عدد متابعي الحساب وكيف يتغير"],
  "cn.read.posts": ["The account's posts, as a list of titles",
    "منشورات الحساب، كقائمة عناوين"],
  "cn.read.counts": ["For each post, its reach and engagement counts " +
    "(likes, comments, shares, saves, clicks)", "لكل منشور، أعداد الوصول " +
    "والتفاعل (الإعجابات والتعليقات والمشاركات والحفظ والنقرات)"],
  "cn.read.times": ["The time each post went out",
    "وقت نشر كل منشور"],
  "cn.read.visits": ["Visit totals for the website",
    "إجماليات زيارات الموقع"],
  "cn.read.sources": ["Where the visits came from, as totals",
    "مصادر الزيارات، كإجماليات"],
  "cn.read.pages": ["Which pages were read, as totals",
    "الصفحات التي قُرئت، كإجماليات"],
  "cn.read.signups": ["How many sign-ups or applications followed, as " +
    "a count", "عدد التسجيلات أو الطلبات التي تلت ذلك، كعدد"],
  "cn.never.messages": ["Messages, of any kind", "الرسائل، بأي نوع"],
  "cn.never.private": ["Private profiles", "الملفات الشخصية الخاصة"],
  "cn.never.names": ["The names of followers", "أسماء المتابعين"],
  "cn.never.person": ["Any person's data", "بيانات أي شخص"],
  "cn.never.visitors": ["The names or addresses of visitors",
    "أسماء الزوار أو عناوينهم"],
  "cn.never.tracking": ["No tracking code and no cookie is added to " +
    "the website", "لا تُضاف شيفرة تتبع ولا ملف تعريف ارتباط إلى الموقع"],
  "cn.demo.h": ["Demo connection", "اتصال تجريبي"],
  "cn.demo.text": ["This is a Demo connection. Sample data is " +
    "attached, and nothing is sent to or fetched from any platform.",
    "هذا اتصال تجريبي. تُرفق بيانات عيّنة، ولا يُرسل شيء إلى أي منصة " +
    "ولا يُجلب منها."],
  "cn.account": ["The account that will be linked",
    "الحساب الذي سيُربط"],
  "cn.account.demo": ["Demo account", "حساب تجريبي"],
  "cn.connect": ["Connect", "اربط"],
  "cn.cancel": ["Cancel", "إلغاء"],
  "cn.done": ["{platform} is connected as a Demo connection. Sample " +
    "data is attached.", "تم ربط {platform} كاتصال تجريبي. أُرفقت " +
    "بيانات عيّنة."],
  "cn.already": ["{platform} is already connected.",
    "{platform} مرتبط بالفعل."],
  "cn.openDash": ["Open the dashboard", "افتح لوحة المتابعة"],
  "cn.unknown": ["We do not know that platform",
    "لا نعرف هذه المنصة"],
  "cn.back": ["Back to {module}", "العودة إلى {module}"],
  "cn.noSeat": ["Your seat can read Insights but cannot connect an " +
    "account. HR and the General manager connect accounts.",
    "يمكن لمقعدك قراءة الرؤى لكن لا يمكنه ربط حساب. الموارد البشرية " +
    "والمدير العام يربطان الحسابات."],
  "cn.x.btn": ["What does Connect do?", "ماذا يفعل الربط؟"],
  "cn.x.title": ["What Connect does", "ماذا يفعل الربط"],
  "cn.x.summary": ["Connect attaches sample figures for {platform} to " +
    "the dashboards and writes one line to the log. It reads page " +
    "insights only.", "يُرفق الربط أرقام عيّنة لـ {platform} بلوحات " +
    "المتابعة ويكتب سطرًا واحدًا في السجل. ويقرأ رؤى الصفحة فقط."],
  "cn.x.result": ["Sample data attached", "أُرفقت بيانات عيّنة"],
  "cn.x.step1": ["You choose Connect on this screen",
    "تختار «اربط» في هذه الشاشة"],
  "cn.x.step2": ["One line, with the account name Demo account, is " +
    "added to the log", "يُضاف سطر واحد باسم الحساب «حساب تجريبي» إلى " +
    "السجل"],
  "cn.x.step3": ["The dashboards show sample figures for it; nothing is " +
    "sent or fetched", "تعرض لوحات المتابعة أرقام عيّنة له؛ لا يُرسل شيء " +
    "ولا يُجلب"],
  "cn.x.rule": ["Only page insights are in scope. Disconnecting removes " +
    "the sample data again.", "نطاق الربط رؤى الصفحة فقط. وفصل الاتصال " +
    "يزيل بيانات العيّنة."],
  "cn.x.from": ["This screen", "هذه الشاشة"],
  "cn.x.not": ["Any figure from a real account: there is none in this " +
    "demo", "أي رقم من حساب حقيقي: لا يوجد في هذا العرض"],
  // The file alternative.
  "cn.file.title": ["Add data by file", "إضافة بيانات بملف"],
  "cn.file.note": ["Most people connect an account instead:",
    "يربط معظم الناس حسابًا بدلًا من ذلك:"],
  // Privacy connections.
  "cn.pv.h": ["Connections", "الاتصالات"],
  "cn.pv.none": ["No account is connected.", "لا يوجد حساب مرتبط."],
  "cn.pv.line": ["{name}: Demo connection (sample data), account " +
    "{account}", "{name}: اتصال تجريبي (بيانات عيّنة)، الحساب {account}"],
  "cn.pv.reads": ["A connection reads: {list}.",
    "يقرأ الاتصال: {list}."],
  "cn.pv.never": ["A connection never reads: {list}.",
    "لا يقرأ الاتصال أبدًا: {list}."],
  "cn.pv.how": ["To disconnect an account, open the module and " +
    "disconnect it there. Disconnecting removes that account's sample " +
    "data from the dashboards.", "لفصل حساب، افتح الوحدة وافصله من هناك. " +
    "فصل الاتصال يزيل بيانات العيّنة لذلك " +
    "الحساب من لوحات المتابعة."],
  "cn.pv.go": ["Open {module}", "افتح {module}"],
} as const satisfies Record<string, Pair>;
