/** The record-leave words: one shape, in English and Arabic. */
export interface RecordWords {
  title: string; lede: string; button: string; submit: string;
  person: string; type: string; from: string; to: string; reason: string;
  note: string; leave: string; days: string; status: string; empty: string;
  sent: (n: string) => string; needDates: string; order: string;
  noDays: string; noDaysHoliday: (names: string) => string;
  noDaysRest: (n: number) => string; waiting: string;
  waitingFor: (n: string) => string; booked: string; declined: string;
  withdrawn: string; manager: string; left: (n: number) => string;
  tooMany: (n: number) => string;
  notFor: (type: string, name: string, who: string) => string;
}

/** The words of the Time extras (English only, like Team). */
export const M = {
  record: { title: "Record leave for someone",
    lede: "HR records leave for a person who asked in person or by " +
      "message. It is sent to their manager for a decision.",
    button: "Record leave", submit: "Send to their manager for a decision",
    person: "Person", type: "Leave type", from: "First day",
    to: "Last day", reason: "Reason", note: "Note",
    leave: "Leave", days: "Days", status: "Status", empty:
      "Nothing recorded yet. Use the button to record leave.",
    sent: (n: string): string => `Sent to ${n} for a decision`,
    needDates: "Choose the first and the last day.",
    order: "The last day cannot be before the first.",
    noDays: "That range has no working days.",
    noDaysHoliday: (names: string): string => `Public holiday: ${names}.`,
    noDaysRest: (n: number): string =>
      `Rest days (Saturday and Sunday): ${n}.`,
    waiting: "Waiting",
    waitingFor: (n: string): string => `Waiting for ${n}`,
    booked: "Booked", declined: "Declined",
    withdrawn: "Withdrawn", manager: "their manager",
    left: (n: number): string => `${n} days left this year.`,
    tooMany: (n: number): string => `Only ${n} annual days are left.`,
    notFor: (type: string, name: string, who: string): string =>
      `${type} is not available for ${name}. ${who}` } as RecordWords,
  recordAr: {
    // NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
    // native speaker.
    title: "تسجيل إجازة لشخص",
    lede: "تسجّل الموارد البشرية إجازة لشخص طلبها حضوريًا أو برسالة. " +
      "تُرسل الطلب إلى مديره للقرار.",
    button: "تسجيل إجازة",
    submit: "إرسال إلى مديره للقرار",
    person: "الشخص", type: "نوع الإجازة", from: "أول يوم",
    to: "آخر يوم", reason: "السبب", note: "ملاحظة",
    leave: "الإجازة", days: "الأيام", status: "الحالة",
    empty: "لم تُسجَّل أي إجازة بعد. استخدم الزر لتسجيل إجازة.",
    sent: (n: string): string => `أُرسلت إلى ${n} للقرار`,
    needDates: "اختر أول يوم وآخر يوم.",
    order: "لا يمكن أن يسبق آخر يوم أول يوم.",
    noDays: "لا توجد أيام عمل في هذا النطاق.",
    noDaysHoliday: (names: string): string => `عطلة رسمية: ${names}.`,
    noDaysRest: (n: number): string => `أيام راحة (السبت والأحد): ${n}.`,
    waiting: "بانتظار القرار",
    waitingFor: (n: string): string => `بانتظار ${n}`,
    booked: "مُسجّلة", declined: "مرفوضة",
    withdrawn: "مسحوبة", manager: "مديره",
    left: (n: number): string => `${n} أيام متبقية هذه السنة.`,
    tooMany: (n: number): string => `لم يبقَ إلا ${n} من أيام الإجازة السنوية.`,
    notFor: (type: string, name: string, who: string): string =>
      `${type} غير متاحة لـ${name}. ${who}` } as RecordWords,
  encash: { title: "Leave encashment",
    lede: "Unused annual leave days turned into pay. HR signs off, then " +
      "the General manager.",
    button: "Ask for encashment", submit: "Send for sign-off",
    person: "Person", days: "Days to turn into pay",
    amount: "Amount", status: "Status", asked: "Asked",
    all: "All", mine: "Mine", toDo: "Waiting for you",
    empty: "No requests yet. Use the button to ask for one.",
    daysHelp: "In whole or half days, up to the days left.",
    left: (n: number): string => `${n} unused days.`,
    already: (n: number): string => `${n} days are already asked for ` +
      "and still waiting or signed off.",
    perDay: "One day of basic salary", workings: "How it is worked out",
    steps: "Steps", back: "Leave encashment", rule: "Rule",
    waitingHr: "Waiting for HR", waitingGm: "Waiting for the General manager",
    signedOff: "Signed off", declined: "Declined",
    signHr: "Sign off and send on", signGm: "Sign off",
    decline: "Decline", undo: "Undo the last step",
    sent: "Request sent for sign-off.",
    done: "Signed off.", no: "Declined.", undone: "Step undone.",
    afterwards: "Days left after", requested: "Requested",
    hrStep: "HR", gmStep: "General manager", notYet: "Not yet",
    sumLine: (d: number, r: string, t: string): string =>
      `${d} days at ${r} = ${t}`,
    after: "Paid with the next run as a separate line; the October run " +
      "does not change." },
  liability: { title: "Leave liability and tickets",
    period: "Unused annual leave on 27 October 2026",
    person: "Person", job: "Job", days: "Unused days", rate: "One day",
    owed: "Owed", figure: "Owed in unused leave",
    csv: "leave-liability-2026-10.csv" },
  fix: { title: "Attendance corrections",
    lede: "October days that look wrong. HR proposes the correction, the " +
      "General manager signs it off.",
    all: "All", check: "To check", asked: "Corrections",
    person: "Person", day: "Day", was: "Recorded", status: "Status",
    toCheck: "To check", button: "Correct a day", submit: "Send for sign-off",
    correct: "Correct", newState: "It should read", reason: "Reason",
    clockIn: "In (hh:mm)", clockOut: "Out (hh:mm)",
    hint: "Corrections do not change the October run.",
    empty: "No days to check.", signOff: "Sign off", decline: "Decline",
    undo: "Undo", waiting: "Waiting for the General manager",
    signedOff: "Signed off", declined: "Declined",
    sent: "Correction sent for sign-off.", done: "Signed off.",
    no: "Declined.", needDay: "Choose a day in October.",
    notOct: "Choose a day in October 2026.", worth: "One day of basic" },
  phone: { title: "Phone attendance",
    lede: "Staff log attendance from their phone inside a site's area. " +
      "Outside every site, the punch waits for HR.",
    all: "All", outside: "Outside a site", person: "Person", site: "Site",
    when: "When", status: "Status", inside: "Inside the area",
    outsideWord: "Outside, to match", try: "Try logging attendance",
    submit: "Log attendance", time: "Time (hh:mm)", where: "Where are you",
    nowhere: "Outside every site", sites: "Sites and areas",
    radius: "Radius", staff: "Staff", empty: "No phone punches yet.",
    done: (n: string): string => `Attendance logged for ${n}.`,
    badTime: "Type the time as hh:mm, like 08:30." },
  wfh: { title: "Work from home",
    period: "October 2026", person: "Person", job: "Job", days: "Days",
    limit: "Allowed", status: "Status", within: "Within the limit",
    over: (n: number): string => `Over by ${n}`,
    figure: "People over their limit",
    csv: "work-from-home-2026-10.csv" },
  kiosk: { title: "Kiosk attendance",
    lede: "A code on the wall of each site. A person scans it with " +
      "their phone to log attendance.",
    site: "Site", person: "Person", when: "When", status: "Status",
    scan: "Scan the code", submit: "Log attendance", empty:
      "Nobody has logged attendance at a kiosk yet.", checked: "Logged",
    code: "Not a working QR code.",
    done: (n: string): string => `${n} logged attendance.`,
    time: "Time (hh:mm)",
    badTime: "Type the time as hh:mm, like 08:30." },
  cover: { title: "Minimum on shift", lede: "November: leave on the " +
    "calendar, and what it costs to cover a team that falls short.",
    check: "Try a leave", person: "Person", from: "First day",
    to: "Last day", go: "Check cover", result: "Result", day: "Day",
    team: "Team", onShift: "On shift", minimum: "Minimum", cost: "Cover cost",
    total: "Estimated overtime to cover", none: "No team falls short.",
    needDates: "Choose the first and the last day.",
    order: "The last day cannot be before the first.",
    month: "November 2026", trying: "Trying" },
};
