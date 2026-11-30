/** Job postings, the career page and the pool match. */
export const postings = {
  // Staff: postings
  title: "Job postings",
  lede: "Post an open requisition to a job board, close it and post it " +
    "again. Boards here are simulated: nothing is sent outside the demo.",
  back: "Recruiting",
  boardsHead: "Boards",
  kindDemo: "Demonstration board. Simulated: nothing leaves the demo.",
  buildRule: "How a posting is built: the board takes the requisition's " +
    "job post (title, summary, duties, what you need, closing date). The " +
    "Demo board refuses a post with no title, a summary under 20 " +
    "characters, no duties, no closing date or a closing date that has " +
    "passed.",
  careerNote: "Positions HR marked as published also show on the career " +
    "page, which anyone can open without signing in.",
  careerLink: "Open the career page",
  tableCaption: "Postings by requisition and board",
  colReq: "Requisition",
  colBoard: "Board",
  colStatus: "Status",
  colDetail: "Detail",
  colAction: "Action",
  empty: "No requisition is open, so there is nothing to post.",
  readOnly: "You can read this page. HR posts and closes.",
  draft: "Draft",
  posted: "Posted",
  closed: "Closed",
  failed: "Failed",
  detailDraft: "Not posted yet.",
  detailPosted: "Posted on {date}, reference {ref}.",
  detailClosed: "Closed on {date}.",
  detailFailed: "Not posted on {date}: {reason}",
  post: "Post",
  close: "Close",
  repost: "Repost",
  postLabel: "Post {role} to the {board}",
  closeLabel: "Close {role} on the {board}",
  repostLabel: "Repost {role} to the {board}",
  didPost: "{role} posted to the {board}.",
  didRepost: "{role} reposted to the {board}.",
  didClose: "{role} closed on the {board}.",
  didFail: "{role} was not posted: {reason}",
  "fail.no-title": "the job post has no title.",
  "fail.no-summary": "the summary is under 20 characters.",
  "fail.no-duties": "the job post lists no duties.",
  "fail.no-closing": "there is no closing date.",
  "fail.past-closing": "the closing date has passed.",
  // Staff: pool and alumni match
  matchTitle: "Pool and alumni match",
  matchLede: "For an open requisition, people from the talent pool and " +
    "alumni who share its skills or department. It is a suggestion for " +
    "HR to act on, not a ranking of people.",
  ruleHead: "The match rule",
  rule: "A person scores up to 100 against the requisition: 40 for the " +
    "same job, 15 for each skill the two jobs share (at most 3), 15 for " +
    "the same department. Skills come from a fixed table by job, shown " +
    "in the explanation. Only the last role is read: no pay, age or " +
    "nationality.",
  reqLabel: "Open requisition",
  poolHead: "Talent pool",
  alumniHead: "Alumni",
  noMatch: "Nobody matches this requisition.",
  noReq: "No requisition is open.",
  alumniOff: "The alumni list is switched off in Setup, so no alumnus " +
    "is looked at.",
  colPerson: "Person",
  colLast: "Last role",
  colScore: "Score",
  colWhy: "Why",
  poolCaption: "Talent pool matches",
  alumniCaption: "Alumni matches",
  scoreOf: "{score} of 100",
  whySame: "Same job",
  whySkills: "Skills: {list}",
  whyDept: "Same department",
  explain: "Explain",
  explainLabel: "Explain the score for {person}",
  invite: "Invite to apply",
  inviteLabel: "Invite {person} to apply for {role}",
  invited: "Invited on {date}",
  didInvite: "Invitation to apply for {role} recorded. Nothing was sent: " +
    "HR makes the call or writes the message.",
  explainTitle: "How {person} scored",
  explainLede: "For {role}.",
  exSameJob: "Same job as the requisition: {pts} points",
  exNotSameJob: "Not the same job: 0 points",
  exSkills: "Shared skills ({list}): {pts} points",
  exNoSkills: "No shared skills: 0 points",
  exDept: "Same department: {pts} points",
  exNotDept: "Not the same department: 0 points",
  exTotal: "Total: {score} of 100",
  exBasisPool: "In the talent pool with consent, kept until {date}.",
  exBasisAlumni: "Agreed at exit to hear about openings, and has not " +
    "withdrawn.",
  exLast: "Last role: {role}.",
  // Career page (public)
  careersTitle: "Careers at {company}",
  careersLede: "Open positions. Choose one to read it and apply.",
  careersEmpty: "There are no open positions at the moment.",
  careersList: "Open positions",
  closes: "Closes {date}",
  view: "View position",
  viewLabel: "View {role}",
  allPositions: "All positions",
  notOpen: "This position is not open.",
  summary: "About the position",
  duties: "What you will do",
  mustHave: "What you need",
  niceToHave: "Nice to have",
  applyHead: "Apply for this position",
  fName: "Full name",
  fEmail: "Email",
  fPhone: "Phone (optional)",
  fNote: "A short note (optional)",
  fCv: "Paste your CV as text (optional)",
  fConsent: "I agree that {company} keeps what I enter here to consider " +
    "me for this position only.",
  send: "Send application",
  "err.name": "Enter your full name.",
  "err.email": "Enter a valid email address.",
  "err.phone": "Enter a valid phone number, or leave it empty.",
  "err.consent": "Tick the box to agree before you send.",
  "err.long": "A field is too long: the note is at most 300 characters " +
    "and the CV at most 3000.",
  "err.duplicate": "An application from this email is already with HR " +
    "for this position.",
  thanksTitle: "Thank you. Your application is received.",
  thanksBody: "Your application for {role} is with HR, who will read " +
    "it. No decision has been made.",
  demoNote: "This is a demonstration page. Nothing is sent outside it, " +
    "and it shows no pay.",
  langLabel: "Language",
  // Skills
  "skill.clients": "client relationships",
  "skill.sales": "sales",
  "skill.credit": "credit",
  "skill.modelling": "financial modelling",
  "skill.risk": "risk",
  "skill.payments": "payments",
  "skill.reconciliation": "reconciliation",
  "skill.service": "customer service",
  "skill.cash": "cash handling",
  "skill.aml": "anti-money-laundering",
  "skill.reporting": "reporting",
  "skill.controls": "controls",
  "skill.people": "people operations",
  "skill.systems": "systems",
  "skill.security": "security",
  "skill.leadership": "leadership",
};

declare module "../types" {
  interface EnCatalogParts { postings: typeof postings }
}
