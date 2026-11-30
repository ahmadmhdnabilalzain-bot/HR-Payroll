import { minuteAt } from "./clock";
import type { Article, Canned, Message, MessageKind, Queue, SlaPolicy,
  Ticket, Visit } from "./model";

/**
 * A bank's service desk before anyone acts in the demo: four queues
 * (two for customers, two for staff), two SLA policies, fourteen
 * tickets in every state, six help articles, five canned replies and
 * one site visit. Every name is FICTIONAL (Zarqan Demo Bank, example
 * addresses). The owners are people of the demo roster. The demo day is
 * 2026-10-27 (a Tuesday) and the helpdesk's now is 09:00 that day.
 * Seeded rows fill the pages only: they never reach Home's counts, the
 * goldens or any headline figure (24dm).
 */
const L = (en: string, ar: string) => ({ en, ar });
const at = (day: string, hh: number, mm = 0): number =>
  minuteAt(day, hh, mm);

const TARGETS = (a: [number, number], b: [number, number],
  c: [number, number], d: [number, number]): SlaPolicy["targets"] => ({
  urgent: { firstMin: a[0], resolveMin: a[1] },
  high: { firstMin: b[0], resolveMin: b[1] },
  normal: { firstMin: c[0], resolveMin: c[1] },
  low: { firstMin: d[0], resolveMin: d[1] } });

export const SEED_POLICIES: readonly SlaPolicy[] = [
  { id: "sla-s1", name: L("Standard (working hours)",
    "قياسية (ساعات العمل)"), calendar: "business",
  targets: TARGETS([60, 240], [120, 480], [240, 960], [480, 2400]) },
  { id: "sla-s2", name: L("Always on (every hour)",
    "على مدار الساعة"), calendar: "always",
  targets: TARGETS([30, 240], [60, 480], [240, 1440], [480, 4320]) },
];

const queue = (n: number, kind: Queue["kind"], name: Queue["name"],
  members: string[], auto: Queue["auto"], policyId: string,
  keywords: string[]): Queue => ({ id: `q-s${String(n)}`, name, kind,
  members, lead: members[0]!, auto, policyId, keywords, last: "" });

export const SEED_QUEUES: readonly Queue[] = [
  queue(1, "customer", L("Customer service", "خدمة العملاء"),
    ["emp-011", "emp-012", "emp-013"], "round-robin", "sla-s1",
    ["statement", "card", "account", "fee", "branch", "loan", "cheque",
      "كشف", "بطاقة", "حساب"]),
  queue(2, "customer", L("Digital banking support", "دعم الخدمات الرقمية"),
    ["emp-014", "emp-015"], "least-loaded", "sla-s2",
    ["login", "app", "otp", "transfer", "online", "password", "locked",
      "تطبيق", "دخول"]),
  queue(3, "staff", L("IT help", "مساعدة تقنية المعلومات"),
    ["emp-016", "emp-017"], "least-loaded", "sla-s1",
    ["laptop", "vpn", "printer", "email", "access", "software", "screen",
      "حاسوب", "طابعة"]),
  queue(4, "staff", L("HR help", "مساعدة الموارد البشرية"),
    ["emp-018", "emp-019"], "round-robin", "sla-s1",
    ["leave", "letter", "certificate", "contract", "visa", "payslip",
      "إجازة", "خطاب"]),
];

const D0 = "2026-10-27";
const D1 = "2026-10-26";
const D2 = "2026-10-23";
const D3 = "2026-10-21";

type Over = Partial<Ticket> & { n: number; subject: string; body: string;
  queueId: string; at: number };

const ticket = (o: Over): Ticket => {
  const { n, ...rest } = o;
  return { id: `tk-s${String(n)}`, ref: `HD-${String(n).padStart(4, "0")}`,
    channel: "email", kind: "customer", priority: "normal", status: "open",
    category: "", requesterName: "", requesterEmail: "", customerRef: "",
    employeeId: null, assignee: null, createdAt: o.at,
    firstResponseAt: null, resolvedAt: null, closedAt: null, pauses: [],
    autoLevel: 0, escalatedTo: null, escalationReason: "", survey: null,
    taskId: null, visitId: null, relatedTo: null, routedBy: "default|default",
    ...rest };
};

const survey = (askedAt: number, score: number | null, comment: string,
  by: string) => ({ askedAt, score, comment,
  answeredAt: score === null ? null : askedAt + 600, by });

export const SEED_TICKETS: readonly Ticket[] = [
  ticket({ n: 1, subject: "Statement for September not showing online",
    body: "I cannot see my September statement in the app.",
    queueId: "q-s1", at: at(D0, 8, 10), status: "new", priority: "normal",
    requesterName: "Hassan Al Rumaithi",
    requesterEmail: "hassan@marsa-fresh.example", customerRef: "cont-s1",
    category: "Statements", routedBy: "word:statement|default" }),
  ticket({ n: 2, subject: "Online banking is down for our finance team",
    body: "Urgent: nobody in our office can log in since this morning.",
    queueId: "q-s2", at: at(D0, 7, 30), status: "open", priority: "urgent",
    assignee: "emp-014", channel: "email", requesterName: "Salma Al Neyadi",
    requesterEmail: "salma@noor-dental.example", customerRef: "cont-s2",
    category: "Sign in", firstResponseAt: null, autoLevel: 1,
    routedBy: "word:login|word:urgent" }),
  ticket({ n: 3, subject: "Card declined abroad",
    body: "My business card was declined at a hotel and I need it fixed.",
    queueId: "q-s1", at: at(D1, 10, 0), status: "open", priority: "high",
    assignee: "emp-012", requesterName: "Omar Al Mazrouei",
    requesterEmail: "omar@dune-logistics.example", channel: "web",
    category: "Cards", firstResponseAt: at(D1, 10, 40), autoLevel: 2,
    routedBy: "word:card|word:cannot" }),
  ticket({ n: 4, subject: "Branch card printer fault, Al Ain",
    body: "The instant card printer at the Al Ain branch stopped working.",
    queueId: "q-s1", at: at(D1, 14, 0), status: "pending",
    priority: "high", assignee: "emp-013", channel: "manual",
    requesterName: "Layla Demo", requesterEmail: "layla@zarqan.example",
    category: "Branch equipment", firstResponseAt: at(D1, 14, 30),
    pauses: [{ from: at(D1, 15, 0), to: null }], visitId: "visit-s1",
    routedBy: "word:card|word:failed" }),
  ticket({ n: 5, subject: "Please update our company address",
    body: "We moved to a new office. Please update the address on file.",
    queueId: "q-s1", at: at(D2, 9, 0), status: "resolved",
    assignee: "emp-011", priority: "low", requesterName: "Tariq Demo",
    requesterEmail: "tariq@falcon-crest.example", customerRef: "cont-s4",
    category: "Account details", firstResponseAt: at(D2, 11, 0),
    resolvedAt: at(D2, 15, 0) }),
  ticket({ n: 6, subject: "Cheque book request",
    body: "We would like a new cheque book for the main account.",
    queueId: "q-s1", at: at(D3, 9, 30), status: "closed",
    assignee: "emp-012", priority: "normal", requesterName: "Noor Demo",
    requesterEmail: "noor@saffron-bay.example", category: "Accounts",
    firstResponseAt: at(D3, 10, 30), resolvedAt: at(D3, 14, 0),
    closedAt: at(D2, 9, 0), survey: survey(at(D2, 9, 0), 5,
      "Quick and clear.", "emp-012") }),
  ticket({ n: 7, subject: "Cannot reset my password",
    body: "The reset link in the app does not arrive.",
    queueId: "q-s2", at: at(D3, 12, 0), status: "closed",
    assignee: "emp-015", priority: "high", channel: "web",
    requesterName: "Reem Demo", requesterEmail: "reem@marsa-fresh.example",
    category: "Sign in", firstResponseAt: at(D3, 12, 20),
    resolvedAt: at(D3, 16, 0), closedAt: at(D2, 9, 0),
    survey: survey(at(D2, 9, 0), 4, "", "emp-015") }),
  ticket({ n: 8, subject: "Fee on my account is unclear",
    body: "I do not understand a fee charged last month.",
    queueId: "q-s1", at: at(D3, 15, 0), status: "closed",
    assignee: "emp-011", priority: "normal", requesterName: "Faris Demo",
    requesterEmail: "faris@noor-dental.example", category: "Fees",
    firstResponseAt: at(D2, 11, 0), resolvedAt: at(D2, 12, 0),
    closedAt: at(D2, 13, 0), survey: survey(at(D2, 13, 0), 2,
      "It took too long.", "emp-011"), autoLevel: 2 }),
  ticket({ n: 9, subject: "Laptop screen flickers", kind: "staff",
    channel: "staff", body: "My laptop screen flickers when it is warm.",
    queueId: "q-s3", at: at(D0, 8, 20), status: "open", priority: "normal",
    assignee: "emp-016", employeeId: "emp-013", category: "Hardware",
    requesterName: "Ahmed Demo", firstResponseAt: at(D0, 8, 50),
    routedBy: "word:laptop|default" }),
  ticket({ n: 10, subject: "VPN does not connect from home", kind: "staff",
    channel: "staff", body: "I cannot connect to the VPN since Sunday.",
    queueId: "q-s3", at: at(D1, 16, 30), status: "new", priority: "high",
    employeeId: "emp-012", category: "Access", requesterName: "Sara Demo",
    routedBy: "word:vpn|word:cannot" }),
  ticket({ n: 11, subject: "Employment letter for a bank", kind: "staff",
    channel: "staff", body: "I need an employment letter for a mortgage.",
    queueId: "q-s4", at: at(D1, 9, 15), status: "pending", priority: "low",
    assignee: "emp-018", employeeId: "emp-014", category: "Letters",
    requesterName: "Khalid Demo", firstResponseAt: at(D1, 11, 0),
    pauses: [{ from: at(D1, 11, 0), to: null }],
    routedBy: "word:letter|default" }),
  ticket({ n: 12, subject: "Check my leave balance", kind: "staff",
    channel: "staff", body: "Please check my annual leave balance.",
    queueId: "q-s4", at: at(D3, 10, 0), status: "closed", priority: "low",
    assignee: "emp-019", employeeId: "emp-015", category: "Leave",
    requesterName: "Mona Demo", firstResponseAt: at(D3, 10, 40),
    resolvedAt: at(D3, 11, 0), closedAt: at(D2, 9, 0),
    survey: survey(at(D2, 9, 0), null, "", "") }),
  ticket({ n: 13, subject: "Install a PDF editor", kind: "staff",
    channel: "staff", body: "I need a PDF editor for contracts.",
    queueId: "q-s3", at: at(D2, 13, 0), status: "resolved",
    priority: "low", assignee: "emp-017", employeeId: "emp-016",
    category: "Software", firstResponseAt: at(D2, 13, 45),
    resolvedAt: at(D1, 10, 0), routedBy: "word:software|default" }),
  ticket({ n: 14, subject: "Wire transfer limit question",
    body: "How do I raise the daily transfer limit for our company?",
    queueId: "q-s2", at: at(D0, 8, 45), status: "new", priority: "normal",
    requesterName: "Dana Demo", requesterEmail: "dana@dune-logistics.example",
    channel: "web", category: "Limits", routedBy: "word:transfer|default" }),
  ticket({ n: 15, subject: "Complaint: fee charged twice on our account",
    body: "A monthly fee was charged twice and nobody has answered " +
      "our first message. This is urgent for our finance team.",
    queueId: "q-s1", at: at(D2, 10, 0), status: "open", priority: "urgent",
    assignee: "emp-012", requesterName: "Mariam Demo",
    requesterEmail: "mariam@marsa-fresh.example", customerRef: "cont-s1",
    category: "Complaint", firstResponseAt: at(D2, 15, 30), autoLevel: 3,
    escalatedTo: "emp-011", escalationReason: "Second contact from the " +
      "same customer; the fee reversal needs a lead.",
    routedBy: "word:fee|word:urgent" }),
  ticket({ n: 16, subject: "Request: letter confirming our account",
    body: "Please send a letter confirming that our company holds an " +
      "account with the bank, for a tender.", queueId: "q-s1",
    at: at(D0, 8, 30), status: "open", priority: "normal",
    assignee: "emp-013", channel: "web", requesterName: "Yousef Demo",
    requesterEmail: "yousef@falcon-crest.example", customerRef: "cont-s4",
    category: "Service request", firstResponseAt: at(D0, 8, 55),
    routedBy: "word:account|default" }),
  ticket({ n: 17, subject: "Access to the complaints register", kind: "staff",
    channel: "staff", body: "I need read access to the complaints " +
      "register for my new role.", queueId: "q-s3", at: at(D1, 11, 0),
    status: "open", priority: "normal", assignee: "emp-017",
    employeeId: "emp-014", category: "Access", requesterName: "Khalid Demo",
    firstResponseAt: at(D1, 12, 0), routedBy: "word:access|default" }),
];

const message = (t: number, kind: MessageKind, by: string, when: number,
  text: string, key = "", arg = ""): Message => ({
  id: "", ticketId: `tk-s${String(t)}`, kind, by, at: when, text, key, arg,
  cannedId: null });

const RAW: readonly Message[] = [
  ...SEED_TICKETS.map((t) => message(Number(t.id.slice(4)), "customer",
    "", t.createdAt, t.body)),
  message(2, "system", "", at(D0, 7, 30), "", "assigned", "emp-014"),
  message(2, "system", "", at(D0, 8, 30), "", "auto1"),
  message(3, "reply", "emp-012", at(D1, 10, 40),
    "Thank you. We have asked the card team to check the decline."),
  message(3, "note", "emp-012", at(D1, 11, 0),
    "Card team needs the hotel's terminal id before they can look."),
  message(3, "system", "", at(D1, 17, 0), "", "auto2"),
  message(4, "reply", "emp-013", at(D1, 14, 30),
    "We are arranging a visit to the branch."),
  message(4, "customer", "", at(D1, 14, 50),
    "The branch is open until 17:00 and the printer is in the back office."),
  message(5, "reply", "emp-011", at(D2, 11, 0),
    "Thanks. Could you send the new address in writing on letterhead?"),
  message(5, "customer", "", at(D2, 12, 0),
    "Sent by e-mail just now."),
  message(5, "reply", "emp-011", at(D2, 15, 0),
    "The address on file is updated. This is resolved."),
  message(6, "reply", "emp-012", at(D3, 10, 30),
    "We have ordered the cheque book. It will be ready at the branch."),
  message(6, "reply", "emp-012", at(D3, 14, 0),
    "The cheque book is ready for collection."),
  message(9, "reply", "emp-016", at(D0, 8, 50),
    "Thanks. Please bring the laptop to the IT desk on the 2nd floor."),
  message(11, "reply", "emp-018", at(D1, 11, 0),
    "Which bank is the letter addressed to? We will wait for your answer."),
  message(15, "reply", "emp-012", at(D2, 15, 30),
    "We are sorry. We are checking the statement for the second charge."),
  message(15, "customer", "", at(D1, 9, 0),
    "Still no answer. Please call us today."),
  message(15, "note", "emp-012", at(D1, 9, 20),
    "Fee reversal above my limit: asked the queue lead to decide."),
  message(15, "system", "", at(D2, 17, 0), "", "auto2"),
  message(15, "system", "", at(D1, 17, 0), "", "auto3"),
  message(15, "system", "emp-012", at(D1, 9, 30), "", "escalated",
    "emp-011"),
  message(16, "reply", "emp-013", at(D0, 8, 55),
    "Thank you. The letter is prepared for sign-off by the branch."),
  message(17, "reply", "emp-017", at(D1, 12, 0),
    "Your manager's sign off is needed before access is given."),
];

/** Stable ids by position: msg-s1, msg-s2, ... */
export const SEED_MESSAGES: readonly Message[] = RAW.map((m, i) => ({
  ...m, id: `msg-s${String(i + 1)}` }));

export const SEED_CANNED: readonly Canned[] = [
  { id: "can-s1", queueId: null,
    title: L("We are looking into it", "نحن ندرس الأمر"),
    text: L("Thank you for getting in touch. We are looking into this " +
      "and will come back to you soon.",
    "شكراً لتواصلكم. نحن ندرس الأمر وسنعود إليكم قريباً.") },
  { id: "can-s2", queueId: null,
    title: L("Please send a screenshot", "يرجى إرسال لقطة شاشة"),
    text: L("Could you send a screenshot or a short description of what " +
      "you see on the screen? It helps us find the cause faster.",
    "هل يمكنكم إرسال لقطة شاشة أو وصف مختصر لما يظهر؟ يساعدنا ذلك " +
      "على معرفة السبب أسرع.") },
  { id: "can-s3", queueId: null,
    title: L("Closing note", "ملاحظة الإغلاق"),
    text: L("We believe this is now resolved. If it is not, reply to " +
      "this message and we will open it again.",
    "نعتقد أن المسألة حُلّت. إن لم يكن كذلك فردّوا على هذه الرسالة " +
      "وسنعيد فتحها.") },
  { id: "can-s4", queueId: "q-s4",
    title: L("Letter needs a sign-off", "الخطاب يحتاج إلى توقيع"),
    text: L("Your request needs a sign-off from your manager first. We " +
      "will carry on as soon as it is given.",
    "طلبكم يحتاج إلى توقيع مديركم أولاً. سنتابع فور ذلك.") },
  { id: "can-s5", queueId: "q-s1",
    title: L("Branch visit booked", "تم حجز زيارة الفرع"),
    text: L("We have booked a visit to the branch. Our engineer will " +
      "contact the branch manager on the day.",
    "حجزنا زيارة للفرع. سيتواصل مهندسنا مع مدير الفرع في ذلك اليوم.") },
];

const ART = (n: number, en: string, ar: string, enBody: string,
  arBody: string, tags: string[], audience: Article["audience"],
  helpful: number, notHelpful: number, views: number): Article => ({
  id: `art-s${String(n)}`, title: L(en, ar), body: L(enBody, arBody), tags,
  audience, published: true, views, helpful, notHelpful,
  updatedOn: "2026-10-12" });

export const SEED_ARTICLES: readonly Article[] = [
  ART(1, "Reset your online banking password",
    "إعادة تعيين كلمة مرور الخدمات المصرفية",
    "Choose Forgot password on the sign-in page. Enter your user name " +
      "and follow the link sent to your registered address. If no link " +
      "arrives within ten minutes, check the spam folder, then contact " +
      "us.",
    "اختر نسيت كلمة المرور في صفحة الدخول. أدخل اسم المستخدم واتبع " +
      "الرابط المرسل إلى عنوانك المسجل. إن لم يصل الرابط خلال عشر دقائق " +
      "فتحقق من البريد غير المرغوب ثم تواصل معنا.",
    ["password", "login", "reset", "locked", "online"], "customers",
    42, 6, 310),
  ART(2, "Report a lost or stolen card", "الإبلاغ عن بطاقة مفقودة",
    "Block the card from the app under Cards, then open a request with " +
      "us. We arrange a replacement and tell you when it is ready at " +
      "your branch.",
    "أوقف البطاقة من التطبيق ضمن البطاقات ثم افتح طلباً معنا. نرتب " +
      "بطاقة بديلة ونخبرك عندما تكون جاهزة في فرعك.",
    ["card", "lost", "stolen", "block", "declined"], "customers",
    31, 3, 198),
  ART(3, "Download an account statement", "تنزيل كشف الحساب",
    "Open Accounts, choose the account and the month, then Download " +
      "statement. Statements for the last twelve months are listed. If a " +
      "month is missing, tell us the account and the month.",
    "افتح الحسابات واختر الحساب والشهر ثم تنزيل الكشف. تظهر كشوف آخر " +
      "اثني عشر شهراً. إن غاب شهر فأخبرنا بالحساب والشهر.",
    ["statement", "download", "account", "month"], "customers", 27, 5,
    254),
  ART(4, "Connect to the office VPN from home",
    "الاتصال بالشبكة الخاصة للمكتب من المنزل",
    "Open the VPN app, choose the office profile and sign in with your " +
      "work account. If it fails, restart the app, check your internet " +
      "and then raise an IT request with the error shown.",
    "افتح تطبيق الشبكة الخاصة واختر ملف المكتب وسجّل الدخول بحساب " +
      "العمل. إن فشل فأعد تشغيل التطبيق وتحقق من الإنترنت ثم افتح طلباً " +
      "لتقنية المعلومات مع الخطأ الظاهر.",
    ["vpn", "remote", "connect", "home", "access"], "staff", 18, 2, 96),
  ART(5, "Ask for an employment letter",
    "طلب خطاب تعريف بالعمل",
    "Raise an HR request, say who the letter is for and what it must " +
      "state. HR prepares it for sign-off and tells you when it is " +
      "ready. Allow working days, not hours.",
    "افتح طلباً للموارد البشرية وحدد الجهة وما يجب أن يتضمنه الخطاب. " +
      "تعده الموارد البشرية للتوقيع وتخبرك عند الجاهزية. احسب أياماً " +
      "وليس ساعات.", ["letter", "employment", "certificate", "bank"],
    "staff", 22, 1, 121),
  ART(6, "Set up work e-mail on your phone",
    "إعداد بريد العمل على الهاتف",
    "Install the mail app, add a work account and accept the device " +
      "settings when asked. Do not forward work e-mail to a personal " +
      "account.",
    "ثبّت تطبيق البريد وأضف حساب العمل ووافق على إعدادات الجهاز عند " +
      "الطلب. لا تحوّل بريد العمل إلى حساب شخصي.",
    ["email", "mail", "phone", "mobile", "setup"], "staff", 14, 4, 88),
];

export const SEED_VISITS: readonly Visit[] = [
  { id: "visit-s1", ticketId: "tk-s4", site: "Al Ain branch, back office",
    from: "2026-10-28", to: "2026-10-29",
    note: "Instant card printer. Branch is open until 17:00.",
    state: "requested", assignee: null, by: "emp-013",
    at: at(D1, 14, 40) },
];
