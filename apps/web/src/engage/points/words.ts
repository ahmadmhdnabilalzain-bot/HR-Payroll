/**
 * The words of recognition points and rewards, in English and Arabic.
 * Points are NOT money: no amounts of currency, no prices, no pay. A
 * redemption is a request that HR signs off or declines. The same keys
 * and placeholders in both languages (a missing Arabic key is a type
 * error). Recognition posts carry no points; these words appear only on
 * the points screens.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN = {
  // My points.
  "pt.title": "My points",
  "pt.lede": "Points follow praise: give up to {n} a month to colleagues. " +
    "Points are recognition, not money.",
  "pt.left": "Left to give this month",
  "pt.received": "Received",
  "pt.balance": "Balance",
  "pt.held": "Held for requests",
  "pt.praise": "Praise you have received",
  "pt.praiseNone": "No praise with points yet.",
  "pt.from": "From {name}, {points}, {date}",
  "pt.requests": "My requests",
  "pt.requestsNone": "You have not asked for a reward yet.",
  "pt.toRedeem": "Request a reward",
  "pt.toWall": "See the recognition wall",
  "pt.basis": "Points have no cash value. They are not paid, and they " +
    "never change a pay figure.",
  "pt.points": "{n} points",
  "pt.onePoint": "1 point",
  // Requests (status words, and one line per request).
  "rs.requested": "Waiting for HR",
  "rs.signed-off": "Signed off by HR",
  "rs.declined": "Declined",
  "rs.reason": "Reason: {reason}",
  "rq.line": "{who}: {item}, {points}, asked {date}",
  // Request a reward.
  "rd.title": "Request a reward",
  "rd.lede": "Ask for an item from the catalogue. HR signs off or " +
    "declines each request. Until HR decides, the points are held.",
  "rd.available": "You can request up to {points} now.",
  "rd.cost": "Costs {points}",
  "rd.request": "Request",
  "rd.short": "You need {n} more points to request this.",
  "rd.none": "There is nothing on the catalogue yet.",
  "rd.sent": "Request sent. HR will sign off or decline it.",
  "rd.readOnly": "This view cannot send a request.",
  // Rewards (HR only).
  "rw.title": "Rewards catalogue",
  "rw.lede": "The items people can request, and what each costs in points. " +
    "An item that is off stays on file but cannot be requested.",
  "rw.none": "The catalogue is empty.",
  "rw.new": "Add an item",
  "rw.edit": "Edit",
  "rw.on": "On the catalogue",
  "rw.off": "Off the catalogue",
  "rw.formNew": "New item",
  "rw.formEdit": "Edit item",
  "rw.name": "Name",
  "rw.description": "Description",
  "rw.cost": "Points (a whole number, at least one, up to ten thousand)",
  "rw.isActive": "Can be requested",
  "rw.save": "Save item",
  "rw.cancel": "Cancel",
  "rw.nameNeeded": "Give the item a name.",
  "rw.costRange": "Points must be a whole number, at least one and up to " +
    "ten thousand.",
  "rw.open": "Requests waiting for HR",
  "rw.openNone": "No requests are waiting.",
  "rw.signOff": "Sign off",
  "rw.decline": "Decline",
  "rw.reason": "Why is it declined?",
  "rw.reasonMin": "Give a reason of at least {n} characters.",
  "rw.declineYes": "Decline request",
  // Points report (HR and the General manager; a manager sees a team).
  "rp.title": "Points report",
  "rp.lede": "Totals only: points given and received, redemptions signed " +
    "off, praise posts and misuse reports.",
  "rp.given": "Points given",
  "rp.received": "Points received",
  "rp.signed": "Redemptions signed off",
  "rp.posts": "Praise posts",
  "rp.reports": "Open misuse reports",
  "rp.byDept": "By department",
  "rp.dept": "Department",
  "rp.people": "People",
  "rp.tooFew": "Too few to show",
  "rp.basis": "A group with fewer than {n} people is not shown, and nor is " +
    "the row that would give it away. Nobody sees one person's points here.",
  "rp.team": "Your team",
  "rp.teamBasis": "Totals for your own team. A team with fewer than {n} " +
    "people is not shown.",
  "rp.teamTooFew": "Your team is too small to show totals.",
  "rp.misuse": "Misuse reports",
  "rp.misuseNone": "No open misuse reports.",
  "rp.by": "Reported by {name}, {date}",
  "rp.reason": "Reason: {reason}",
  "rp.resolution": "What was done",
  "rp.resolve": "Mark resolved",
  "rp.needRes": "Say what was done before marking it resolved.",
  "rp.resolved": "Resolved: {text}",
  // Report a post.
  "rep.toggle": "Report this post",
  "rep.title": "Report this post to HR",
  "rep.lede": "Say what is wrong with it. HR reads every report.",
  "rep.reason": "Why?",
  "rep.send": "Send report",
  "rep.cancel": "Cancel",
  "rep.short": "Give a reason of at least {n} characters.",
  "rep.already": "You have already reported this post.",
  "rep.readOnly": "This view cannot send a report.",
  // Confirmations.
  "toast.reportSent": "Report sent to HR.",
  "toast.rewardSaved": "Catalogue item saved.",
  "toast.signedOff": "Request signed off.",
  "toast.declined": "Request declined.",
  "toast.resolved": "Report marked resolved.",
} as const;

export type PointWord = keyof typeof EN;

export const AR: Record<PointWord, string> = {
  "pt.title": "نقاطي",
  "pt.lede": "تتبع النقاط الشكر: امنح زملاءك حتى {n} نقطة في الشهر. " +
    "النقاط تقدير، وليست مالًا.",
  "pt.left": "المتبقي للمنح هذا الشهر",
  "pt.received": "المستلم",
  "pt.balance": "الرصيد",
  "pt.held": "محجوز للطلبات",
  "pt.praise": "الشكر الذي تلقيته",
  "pt.praiseNone": "لا يوجد شكر مقترن بنقاط بعد.",
  "pt.from": "من {name}، {points}، {date}",
  "pt.requests": "طلباتي",
  "pt.requestsNone": "لم تطلب مكافأة بعد.",
  "pt.toRedeem": "اطلب مكافأة",
  "pt.toWall": "عرض جدار التقدير",
  "pt.basis": "النقاط لا قيمة نقدية لها. لا تُدفع، ولا تغيّر " +
    "أي رقم في الرواتب أبدًا.",
  "pt.points": "{n} نقطة",
  "pt.onePoint": "نقطة واحدة",
  "rs.requested": "بانتظار الموارد البشرية",
  "rs.signed-off": "وقّعته الموارد البشرية",
  "rs.declined": "مرفوض",
  "rs.reason": "السبب: {reason}",
  "rq.line": "{who}: {item}، {points}، طُلب في {date}",
  "rd.title": "اطلب مكافأة",
  "rd.lede": "اطلب عنصرًا من الكتالوج. تعتمد الموارد البشرية كل طلب " +
    "أو ترفضه. وحتى تقرر، تُحجز النقاط.",
  "rd.available": "يمكنك أن تطلب حتى {points} الآن.",
  "rd.cost": "التكلفة {points}",
  "rd.request": "اطلب",
  "rd.short": "تحتاج إلى {n} نقطة إضافية لطلب هذا.",
  "rd.none": "لا يوجد شيء في الكتالوج بعد.",
  "rd.sent": "أُرسل الطلب. ستوقّعه الموارد البشرية أو ترفضه.",
  "rd.readOnly": "لا يمكن إرسال طلب من هذا العرض.",
  "rw.title": "كتالوج المكافآت",
  "rw.lede": "العناصر التي يمكن للناس طلبها، وتكلفة كل منها بالنقاط. " +
    "العنصر الموقوف يبقى في الملف ولا يمكن طلبه.",
  "rw.none": "الكتالوج فارغ.",
  "rw.new": "إضافة عنصر",
  "rw.edit": "تعديل",
  "rw.on": "في الكتالوج",
  "rw.off": "خارج الكتالوج",
  "rw.formNew": "عنصر جديد",
  "rw.formEdit": "تعديل العنصر",
  "rw.name": "الاسم",
  "rw.description": "الوصف",
  "rw.cost": "النقاط (رقم صحيح، لا يقل عن واحد وحتى عشرة آلاف)",
  "rw.isActive": "يمكن طلبه",
  "rw.save": "حفظ العنصر",
  "rw.cancel": "إلغاء",
  "rw.nameNeeded": "أعطِ العنصر اسمًا.",
  "rw.costRange": "يجب أن تكون النقاط رقمًا صحيحًا، لا يقل عن واحد وحتى " +
    "عشرة آلاف.",
  "rw.open": "طلبات بانتظار الموارد البشرية",
  "rw.openNone": "لا توجد طلبات بانتظار.",
  "rw.signOff": "توقيع",
  "rw.decline": "رفض",
  "rw.reason": "لماذا يُرفض؟",
  "rw.reasonMin": "اذكر سببًا لا يقل عن {n} أحرف.",
  "rw.declineYes": "رفض الطلب",
  "rp.title": "تقرير النقاط",
  "rp.lede": "مجاميع فقط: النقاط الممنوحة والمستلمة، والمكافآت الموقّعة، " +
    "ومنشورات الشكر والبلاغات عن إساءة الاستخدام.",
  "rp.given": "النقاط الممنوحة",
  "rp.received": "النقاط المستلمة",
  "rp.signed": "المكافآت الموقّعة",
  "rp.posts": "منشورات الشكر",
  "rp.reports": "بلاغات مفتوحة عن إساءة الاستخدام",
  "rp.byDept": "حسب الإدارة",
  "rp.dept": "الإدارة",
  "rp.people": "الأشخاص",
  "rp.tooFew": "عدد قليل جدًا للعرض",
  "rp.basis": "لا تظهر مجموعة فيها أقل من {n} أشخاص، ولا الصف الذي قد " +
    "يكشفها. لا يرى أحد نقاط شخص بعينه هنا.",
  "rp.team": "فريقك",
  "rp.teamBasis": "مجاميع فريقك وحده. لا يظهر فريق فيه أقل من {n} أشخاص.",
  "rp.teamTooFew": "فريقك صغير جدًا لعرض المجاميع.",
  "rp.misuse": "بلاغات إساءة الاستخدام",
  "rp.misuseNone": "لا توجد بلاغات مفتوحة.",
  "rp.by": "أبلغ عنه {name}، {date}",
  "rp.reason": "السبب: {reason}",
  "rp.resolution": "ما الذي تم",
  "rp.resolve": "تحديد كمحلول",
  "rp.needRes": "اذكر ما تم قبل تحديده كمحلول.",
  "rp.resolved": "محلول: {text}",
  "rep.toggle": "الإبلاغ عن هذا المنشور",
  "rep.title": "الإبلاغ عن هذا المنشور للموارد البشرية",
  "rep.lede": "اذكر ما الخطأ فيه. تقرأ الموارد البشرية كل بلاغ.",
  "rep.reason": "لماذا؟",
  "rep.send": "إرسال البلاغ",
  "rep.cancel": "إلغاء",
  "rep.short": "اذكر سببًا لا يقل عن {n} أحرف.",
  "rep.already": "سبق أن أبلغت عن هذا المنشور.",
  "rep.readOnly": "لا يمكن إرسال بلاغ من هذا العرض.",
  "toast.reportSent": "أُرسل البلاغ إلى الموارد البشرية.",
  "toast.rewardSaved": "حُفظ عنصر الكتالوج.",
  "toast.signedOff": "وُقّع الطلب.",
  "toast.declined": "رُفض الطلب.",
  "toast.resolved": "حُدد البلاغ كمحلول.",
};

type Vars = Record<string, string | number | undefined>;
export type SayPoint = (k: PointWord, v?: Vars) => string;

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayPoint = (lang: "en" | "ar"): SayPoint => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);
