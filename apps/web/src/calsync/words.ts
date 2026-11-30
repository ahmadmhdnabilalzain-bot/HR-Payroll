// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude, not yet
// confirmed by a native speaker.
import { useLocale } from "../i18n/LocaleProvider";
import { wordVars } from "../tenant/tenant";

/**
 * Every word of calendar sync, in English and Arabic, kept in the
 * module. Nothing here claims a live link to Google or Outlook: only
 * the labelled Demo calendar works. Same placeholders in both.
 */
export const EN = {
  "title": "Calendar sync",
  "lede": "Write booked leave to a calendar as busy time and bring " +
    "busy time back. Only the Demo calendar works in this demo.",
  "off.title": "Calendar sync is off",
  "off.body": "HR or the General manager can switch it on under Setup, " +
    "Calendar sync.",
  "off.go": "Open Calendar sync setup",
  "outside": "You cannot open this page.",
  "on.label": "Calendar sync is on",
  "on.help": "While it is off nothing is written and nothing is read.",
  "dir.title": "Direction",
  "dir.out": "Out only",
  "dir.outHelp": "Leave goes to the calendar as Out of office. Nothing " +
    "is read back.",
  "dir.in": "In only",
  "dir.inHelp": "Busy time in the calendar shows here as busy blocks. " +
    "Nothing is written.",
  "dir.both": "Both ways",
  "dir.bothHelp": "Leave goes out as Out of office and busy time comes in.",
  "save": "Save settings",
  "saved": "Calendar sync settings saved.",
  "version": "Version {n}, saved on {on}.",
  "noVersion": "No version saved yet: calendar sync is off.",
  "privacy.title": "What is shared",
  "privacy.body": "Only Out of office busy time: the days, and nothing " +
    "else. The leave type and the reason are never sent, and the title " +
    "and details of an event in the other calendar are never read.",
  "conn.title": "Calendars",
  "conn.demo": "Demo calendar",
  "conn.demoHelp": "A labelled stand-in kept in this demo. No outside " +
    "calendar is called.",
  "conn.google": "Google Calendar",
  "conn.outlook": "Outlook calendar",
  "conn.notConnected": "Not connected: needs the client's own app " +
    "registration",
  "conn.company": "Everyone in the company",
  "conn.connected": "Connected for: {who}",
  "conn.none": "Not connected for anyone yet.",
  "conn.pick": "Connect for",
  "conn.button": "Connect the Demo calendar",
  "conn.disconnect": "Disconnect {who}",
  "conn.done": "Demo calendar connected.",
  "conn.gone": "Demo calendar disconnected.",
  "sync.title": "Sync",
  "sync.now": "Sync now",
  "sync.needOn": "Switch calendar sync on and connect the Demo calendar " +
    "first.",
  "sync.done": "Sync finished.",
  "sync.nothing": "Nothing to change.",
  "log.title": "Sync log",
  "log.none": "No sync has run yet.",
  "log.run": "Run {n} on {on}",
  "log.counts": "{created} written, {updated} changed, {deleted} " +
    "removed, {imported} busy blocks in, {flagged} flagged, " +
    "{unchanged} unchanged",
  "log.why": "Why",
  "log.whyTitle": "Why this line",
  "kind.create": "Written as Out of office",
  "kind.update": "Changed",
  "kind.delete": "Removed",
  "kind.forget": "Forgotten",
  "kind.import": "Busy block in",
  "kind.flag": "Flagged, not applied",
  "demo.title": "Try a change in the Demo calendar",
  "demo.help": "To see the rules work, change an Out of office entry " +
    "there. Leave wins over an edit; a removal is flagged, not applied.",
  "demo.shift": "Move an entry by a day",
  "demo.delete": "Remove an entry",
  "demo.none": "No Out of office entry to change yet: sync first.",
  "demo.done": "Demo calendar changed.",
  "mine.title": "My calendar",
  "mine.lede": "Your booked leave as it goes out, and the busy time that " +
    "came in. Only Out of office and busy are shared.",
  "mine.out": "Leave going out",
  "mine.in": "Busy time coming in",
  "mine.noOut": "Booked leave appears here once it is in the calendar.",
  "mine.noIn": "Busy time appears here once it comes in.",
  "mine.gTitle": "My calendar fills when leave is booked or busy time " +
    "comes in",
  "mine.gWhy": "Nothing has gone out or come in yet, so there is " +
    "nothing to show for you here.",
  "mine.gS1": "Book leave and it goes out as Out of office.",
  "mine.gS2": "Busy time from your own calendar comes in as Busy.",
  "mine.gS3": "Only Out of office and Busy are ever shared.",
  "mine.outLabel": "Out of office",
  "mine.busyLabel": "Busy",
  "mine.notShared": "Your calendar is not connected, or sync has not " +
    "run yet.",
  "mine.privacy": "The leave type and the reason are never shared.",
  "dates": "{start} to {end}",
} as const;

export type WordKey = keyof typeof EN;

export const AR: Record<WordKey, string> = {
  "title": "مزامنة التقويم",
  "lede": "اكتب الإجازات المحجوزة في التقويم كوقت مشغول وأعد الوقت " +
    "المشغول إلى هنا. التقويم التجريبي وحده يعمل في هذا العرض.",
  "off.title": "مزامنة التقويم متوقفة",
  "off.body": "يمكن للموارد البشرية أو المدير العام تشغيلها من الإعداد، " +
    "مزامنة التقويم.",
  "off.go": "افتح إعداد مزامنة التقويم",
  "outside": "لا يمكنك فتح هذه الصفحة.",
  "on.label": "مزامنة التقويم تعمل",
  "on.help": "وهي متوقفة لا يُكتب شيء ولا يُقرأ شيء.",
  "dir.title": "الاتجاه",
  "dir.out": "خروج فقط",
  "dir.outHelp": "تذهب الإجازة إلى التقويم كـ «خارج المكتب». لا يُقرأ شيء " +
    "عائدًا.",
  "dir.in": "دخول فقط",
  "dir.inHelp": "يظهر الوقت المشغول في التقويم هنا ككتل مشغولة. لا يُكتب " +
    "شيء.",
  "dir.both": "في الاتجاهين",
  "dir.bothHelp": "تخرج الإجازة كـ «خارج المكتب» ويدخل الوقت المشغول.",
  "save": "احفظ الإعدادات",
  "saved": "حُفظت إعدادات مزامنة التقويم.",
  "version": "الإصدار {n}، حُفظ في {on}.",
  "noVersion": "لم يُحفظ أي إصدار بعد: المزامنة متوقفة.",
  "privacy.title": "ما الذي يُشارَك",
  "privacy.body": "وقت «خارج المكتب» المشغول فقط: الأيام ولا شيء غيرها. " +
    "لا يُرسل نوع الإجازة ولا سببها أبدًا، ولا يُقرأ عنوان الحدث أو " +
    "تفاصيله في التقويم الآخر أبدًا.",
  "conn.title": "التقويمات",
  "conn.demo": "التقويم التجريبي",
  "conn.demoHelp": "بديل معنون محفوظ في هذا العرض. لا يُستدعى أي تقويم " +
    "خارجي.",
  "conn.google": "تقويم Google",
  "conn.outlook": "تقويم Outlook",
  "conn.notConnected": "غير متصل: يحتاج إلى تسجيل تطبيق خاص بالعميل",
  "conn.company": "كل من في الشركة",
  "conn.connected": "متصل لـ: {who}",
  "conn.none": "غير متصل لأحد بعد.",
  "conn.pick": "اربط لـ",
  "conn.button": "اربط التقويم التجريبي",
  "conn.disconnect": "افصل {who}",
  "conn.done": "رُبط التقويم التجريبي.",
  "conn.gone": "فُصل التقويم التجريبي.",
  "sync.title": "المزامنة",
  "sync.now": "زامن الآن",
  "sync.needOn": "شغّل مزامنة التقويم واربط التقويم التجريبي أولًا.",
  "sync.done": "انتهت المزامنة.",
  "sync.nothing": "لا شيء يتغير.",
  "log.title": "سجل المزامنة",
  "log.none": "لم تُجرَ أي مزامنة بعد.",
  "log.run": "التشغيل {n} في {on}",
  "log.counts": "{created} مكتوب، {updated} مغيَّر، {deleted} محذوف، " +
    "{imported} كتل مشغولة واردة، {flagged} معلَّم، {unchanged} دون تغيير",
  "log.why": "لماذا",
  "log.whyTitle": "لماذا هذا السطر",
  "kind.create": "كُتب كـ «خارج المكتب»",
  "kind.update": "تغيّر",
  "kind.delete": "حُذف",
  "kind.forget": "نُسي",
  "kind.import": "كتلة مشغولة واردة",
  "kind.flag": "معلَّم، لم يُطبَّق",
  "demo.title": "جرّب تغييرًا في التقويم التجريبي",
  "demo.help": "لترى القواعد تعمل، غيّر بند «خارج المكتب» هناك. تغلب " +
    "الإجازة على التعديل؛ والحذف يُعلَّم ولا يُطبَّق.",
  "demo.shift": "انقل بندًا يومًا",
  "demo.delete": "احذف بندًا",
  "demo.none": "لا يوجد بند «خارج المكتب» لتغييره بعد: زامن أولًا.",
  "demo.done": "تغيّر التقويم التجريبي.",
  "mine.title": "تقويمي",
  "mine.lede": "إجازاتك المحجوزة كما تخرج، والوقت المشغول الذي دخل. " +
    "يُشارَك «خارج المكتب» و«مشغول» فقط.",
  "mine.out": "إجازات خارجة",
  "mine.in": "وقت مشغول داخل",
  "mine.noOut": "تظهر الإجازة المحجوزة هنا متى دخلت التقويم.",
  "mine.noIn": "يظهر الوقت المشغول هنا متى دخل.",
  "mine.gTitle": "يمتلئ تقويمي عند حجز إجازة أو دخول وقت مشغول",
  "mine.gWhy": "لم يخرج شيء ولم يدخل شيء بعد، فلا شيء لعرضه لك هنا.",
  "mine.gS1": "احجز إجازة فتخرج بوصفها «خارج المكتب».",
  "mine.gS2": "الوقت المشغول من تقويمك يدخل بوصفه «مشغول».",
  "mine.gS3": "لا يُشارَك إلا «خارج المكتب» و«مشغول».",
  "mine.outLabel": "خارج المكتب",
  "mine.busyLabel": "مشغول",
  "mine.notShared": "تقويمك غير متصل، أو لم تُجرَ المزامنة بعد.",
  "mine.privacy": "لا يُشارَك نوع الإجازة ولا سببها أبدًا.",
  "dates": "{start} إلى {end}",
};

type Say = (k: WordKey, v?: Record<string, string | number>) => string;

const fill = (text: string, vars: Record<string, string | number>):
  string => text.replace(/\{(\w+)\}/g, (all, n: string) => {
  const v = vars[n];
  return v === undefined ? all : String(v);
});

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], { ...wordVars(lang), ...v });

export function useCalWords(): Say {
  return sayIn(useLocale().lang);
}
