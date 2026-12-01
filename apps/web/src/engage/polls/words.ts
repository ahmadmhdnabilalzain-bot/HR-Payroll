/**
 * Every word of Polls, in English and Arabic, here and not in the shared
 * catalogue. The same keys and the same {placeholders} in both (a missing
 * Arabic key is a type error). A poll is "sent", a vote is "in", and a
 * result is "shown" only once enough people have voted. Nothing here has
 * an amount, price or points.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN = {
  "pl.title": "Polls",
  "pl.lede": "Quick questions to the company or one team. One vote each, " +
    "and results appear only once enough people have voted.",
  "pl.back": "Engagement",
  "pl.allPolls": "All polls",
  "pl.new": "New poll",
  "pl.none": "There are no polls yet.",
  "pl.basis": "Results are shown only once at least five people have " +
    "voted, so nobody's choice can be picked out. HR and the General " +
    "manager see every poll.",
  "pl.line": "For {who}, {from} to {to}",
  "pl.anon": "Anonymous",
  "pl.named": "Named",
  "pl.notSent": "Not sent yet",
  "pl.votes": "{n} people have voted",
  "pl.voted": "You have voted",
  "pl.voteNow": "Vote now",
  "pl.phase.draft": "Draft",
  "pl.phase.scheduled": "Scheduled",
  "pl.phase.open": "Open",
  "pl.phase.closed": "Closed",
  "pl.aud.company": "Whole company",
  "pl.aud.department": "One department",
  "pl.aud.list": "A named list",
  "pl.aud.listN": "{n} chosen people",
  "pl.kind.single": "Choose one",
  "pl.kind.multi": "Choose any that apply",
  "pl.status": "Status",
  "pl.audience": "Who is asked",
  "pl.asked": "People asked",
  "pl.in": "Votes in",
  "pl.opens": "Opens",
  "pl.closes": "Closes",
  "pl.anonNote": "Anonymous: votes are kept without names.",
  "pl.namedNote": "Named: HR can see who has voted, never what they chose.",
  "pl.draftNote": "This is a draft. Nobody is asked until it is published.",
  "pl.opensOn": "It opens on {date}. Votes are taken until it closes.",
  "pl.closedOn": "Voting closed on {date}.",
  "pl.notAsked": "You are not in the group this poll is sent to.",
  "pl.readOnly": "Your view is read-only, so you cannot vote here.",
  "pl.thanks": "Thank you. Your vote is in.",
  "pl.vote": "Vote",
  "pl.pickOne": "Choose one option.",
  "pl.pickSome": "Choose at least one option.",
  "pl.options": "Options",
  "pl.results": "Results",
  "pl.count": "{n} of {total}",
  "pl.resultsAt": "Results appear once {n} people have voted. So far " +
    "{total} have.",
  "pl.resultsPrivate": "Results are shown to HR, the General manager " +
    "and the author.",
  "pl.whoVoted": "Who has voted",
  "pl.whoNote": "A named poll: this lists who has voted, not what they " +
    "chose.",
  "pl.did": "Voted",
  "pl.notYet": "Not yet",
  "pl.edit": "Edit in the builder",
  "pl.manage": "Manage in the builder",
  "pl.na.title": "Not available",
  "pl.na.lede": "This poll may have been removed, or it is not yours to " +
    "open.",
  // The builder.
  "pl.bd.title": "Poll builder",
  "pl.bd.lede": "One question, two to eight options, and who is asked. " +
    "Save keeps a draft; Publish checks it first.",
  "pl.bd.locked": "This poll has been sent, so its question and options " +
    "cannot be changed.",
  "pl.bd.question": "Question",
  "pl.bd.option": "Option {n}",
  "pl.bd.addOption": "Add option",
  "pl.bd.remove": "Remove",
  "pl.bd.kind": "Answer",
  "pl.bd.dept": "Department",
  "pl.bd.pick": "People asked",
  "pl.bd.anon": "Anonymous votes (no names are kept)",
  "pl.bd.min": "Smallest group for results ({n} or more)",
  "pl.bd.minNote": "Results stay hidden until at least this many people " +
    "have voted.",
  "pl.bd.opens": "Opens on",
  "pl.bd.closes": "Closes on",
  "pl.bd.share": "Results also shared with",
  "pl.bd.save": "Save draft",
  "pl.publish": "Publish poll",
  "pl.share.author": "Only HR, the General manager and the author",
  "pl.share.voters": "Those three, and everyone who has voted",
  "pl.closeNow": "Close now",
  "pl.closeAsk": "Close it now? Votes stop being taken.",
  "pl.yesClose": "Yes, close it",
  "pl.cancel": "Cancel",
  "pl.toast.saved": "Draft saved.",
  "pl.toast.published": "Poll published.",
  "pl.toast.closed": "Poll closed.",
  "pl.toast.voted": "Your vote is in.",
  "pl.pb.question": "Write the question.",
  "pl.pb.options": "Give at least two options.",
  "pl.pb.dupes": "Two options say the same thing. Make each option " +
    "different.",
  "pl.pb.max": "Use no more than {n} options.",
  "pl.pb.dates": "Choose both an opening and a closing date.",
  "pl.pb.order": "The poll closes before it opens.",
  "pl.pb.past": "The closing date has already passed.",
  "pl.pb.min": "The smallest group must be at least {n}.",
  "pl.pb.dept": "Choose a department.",
  "pl.pb.people": "Choose at least one person.",
};

export type PollWord = keyof typeof EN;

export const AR: Record<PollWord, string> = {
  "pl.title": "الاستطلاعات",
  "pl.lede": "أسئلة قصيرة إلى الشركة كلها أو إلى فريق واحد. صوت واحد " +
    "لكل شخص، ولا تظهر النتائج إلا بعد أن يصوّت عدد كافٍ من الناس.",
  "pl.back": "المشاركة",
  "pl.allPolls": "كل الاستطلاعات",
  "pl.new": "استطلاع جديد",
  "pl.none": "لا توجد استطلاعات بعد.",
  "pl.basis": "لا تظهر النتائج إلا بعد أن يصوّت خمسة أشخاص على الأقل، " +
    "حتى لا يمكن تمييز اختيار أحد. يرى الموارد البشرية والمدير العام كل " +
    "استطلاع.",
  "pl.line": "إلى {who}، من {from} حتى {to}",
  "pl.anon": "مجهول الهوية",
  "pl.named": "بالأسماء",
  "pl.notSent": "لم يُرسل بعد",
  "pl.votes": "صوّت {n} من الأشخاص",
  "pl.voted": "لقد صوّتَ",
  "pl.voteNow": "صوّت الآن",
  "pl.phase.draft": "مسودة",
  "pl.phase.scheduled": "مجدول",
  "pl.phase.open": "مفتوح",
  "pl.phase.closed": "مغلق",
  "pl.aud.company": "الشركة كلها",
  "pl.aud.department": "قسم واحد",
  "pl.aud.list": "قائمة بأسماء",
  "pl.aud.listN": "{n} من الأشخاص المختارين",
  "pl.kind.single": "اختر واحدًا",
  "pl.kind.multi": "اختر كل ما ينطبق",
  "pl.status": "الحالة",
  "pl.audience": "من يُسأل",
  "pl.asked": "عدد من سُئلوا",
  "pl.in": "الأصوات الواردة",
  "pl.opens": "يفتح في",
  "pl.closes": "يغلق في",
  "pl.anonNote": "مجهول الهوية: تُحفظ الأصوات دون أسماء.",
  "pl.namedNote": "بالأسماء: تستطيع الموارد البشرية أن ترى من صوّت، لا ما " +
    "اختاره.",
  "pl.draftNote": "هذه مسودة. لا يُسأل أحد عنها قبل نشرها.",
  "pl.opensOn": "يفتح في {date}. تُقبل الأصوات حتى يغلق.",
  "pl.closedOn": "أُغلق التصويت في {date}.",
  "pl.notAsked": "لستَ ضمن المجموعة التي أُرسل إليها هذا الاستطلاع.",
  "pl.readOnly": "عرضك للقراءة فقط، ولا يمكنك التصويت هنا.",
  "pl.thanks": "شكرًا لك. وصل صوتك.",
  "pl.vote": "صوّت",
  "pl.pickOne": "اختر خيارًا واحدًا.",
  "pl.pickSome": "اختر خيارًا واحدًا على الأقل.",
  "pl.options": "الخيارات",
  "pl.results": "النتائج",
  "pl.count": "{n} من {total}",
  "pl.resultsAt": "تظهر النتائج بعد أن يصوّت {n} من الأشخاص. حتى الآن " +
    "صوّت {total}.",
  "pl.resultsPrivate": "تُعرض النتائج على الموارد البشرية والمدير العام " +
    "ومنشئ الاستطلاع.",
  "pl.whoVoted": "من صوّت",
  "pl.whoNote": "استطلاع بالأسماء: تعرض هذه القائمة من صوّت، لا ما اختاره.",
  "pl.did": "صوّت",
  "pl.notYet": "لم يصوّت بعد",
  "pl.edit": "تعديل في أداة الإنشاء",
  "pl.manage": "إدارة في أداة الإنشاء",
  "pl.na.title": "غير متاح",
  "pl.na.lede": "ربما أُزيل هذا الاستطلاع، أو ليس من حقك فتحه.",
  "pl.bd.title": "أداة إنشاء الاستطلاع",
  "pl.bd.lede": "سؤال واحد، من خيارين إلى ثمانية، ومن يُسأل. يحفظ «حفظ " +
    "المسودة» العمل، و«نشر» يتحقق منه أولًا.",
  "pl.bd.locked": "أُرسل هذا الاستطلاع، لذلك لا يمكن تغيير سؤاله أو خياراته.",
  "pl.bd.question": "السؤال",
  "pl.bd.option": "الخيار {n}",
  "pl.bd.addOption": "أضف خيارًا",
  "pl.bd.remove": "احذف",
  "pl.bd.kind": "نوع الإجابة",
  "pl.bd.dept": "القسم",
  "pl.bd.pick": "الأشخاص المدعوون",
  "pl.bd.anon": "أصوات مجهولة الهوية (لا تُحفظ أسماء)",
  "pl.bd.min": "أصغر مجموعة لعرض النتائج ({n} أو أكثر)",
  "pl.bd.minNote": "تبقى النتائج مخفية حتى يصوّت هذا العدد على الأقل.",
  "pl.bd.opens": "يفتح في",
  "pl.bd.closes": "يغلق في",
  "pl.bd.share": "تُعرض النتائج أيضًا على",
  "pl.bd.save": "حفظ المسودة",
  "pl.publish": "نشر الاستطلاع",
  "pl.share.author": "منشئ الاستطلاع والموارد البشرية والمدير العام فقط",
  "pl.share.voters": "هؤلاء الثلاثة، وكل من صوّت",
  "pl.closeNow": "أغلقه الآن",
  "pl.closeAsk": "أغلقه الآن؟ تتوقف الأصوات.",
  "pl.yesClose": "نعم، أغلقه",
  "pl.cancel": "إلغاء",
  "pl.toast.saved": "حُفظت المسودة.",
  "pl.toast.published": "نُشر الاستطلاع.",
  "pl.toast.closed": "أُغلق الاستطلاع.",
  "pl.toast.voted": "وصل صوتك.",
  "pl.pb.question": "اكتب السؤال.",
  "pl.pb.options": "أدخل خيارين على الأقل.",
  "pl.pb.dupes": "خياران يقولان الشيء نفسه. اجعل كل خيار مختلفًا.",
  "pl.pb.max": "لا تستخدم أكثر من {n} خيارات.",
  "pl.pb.dates": "اختر تاريخ الفتح وتاريخ الإغلاق.",
  "pl.pb.order": "يُغلق الاستطلاع قبل أن يفتح.",
  "pl.pb.past": "تاريخ الإغلاق مضى بالفعل.",
  "pl.pb.min": "يجب أن تكون أصغر مجموعة {n} أو أكثر.",
  "pl.pb.dept": "اختر قسمًا.",
  "pl.pb.people": "اختر شخصًا واحدًا على الأقل.",
};

type Vars = Record<string, string | number | undefined>;
export type SayPoll = (k: PollWord, v?: Vars) => string;

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayPoll = (lang: "en" | "ar"): SayPoll => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);
