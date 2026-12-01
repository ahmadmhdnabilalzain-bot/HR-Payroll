/** Continuous location punching for field staff (B6-2). */
export const locationtrail = {
  title: "Continuous location punching",
  demoLabel: "Demo location source",
  fictional: "The places are fictional and the points come from the " +
    "Demo location source. No device is read.",
  indicatorOn: "Location punching on",
  indicatorOff: "Location punching off",
  indicatorOnNote: "A point is taken at most once an hour during your " +
    "shift (08:00 to 17:00).",
  indicatorOffNote: "No point is being taken.",
  privacyTitle: "Privacy note",
  privacyWhat: "What is recorded: during your shift only, a point at " +
    "most once an hour (never closer than 10 minutes apart, at most " +
    "{cap} a shift), rounded to about 100 metres, with its time, the " +
    "nearest place name and whether it is inside a work site.",
  privacyNot: "What is not recorded: nothing outside your shift, " +
    "nothing before you agree or after you withdraw, and nothing while " +
    "the company switch is off. There is no map and no live position.",
  privacyWho: "Who sees it: you see your own trail. HR and the General " +
    "manager see the list of people and each person's trail. Your line " +
    "manager and the IT manager do not.",
  privacyKeep: "How long it is kept: {days} days, then deleted. " +
    "Withdrawing stops sampling at once and moves your points out of " +
    "every view; they are deleted when that period ends.",
  setupLede: "A company switch, off by default. Even when it is on, a " +
    "point is taken only for a person who has agreed.",
  switchTitle: "Company switch",
  switchOn: "Continuous location punching is on for the company.",
  switchOff: "Continuous location punching is off for the company.",
  turnOn: "Switch on",
  turnOff: "Switch off",
  readOnly: "You can read this page. HR changes it.",
  retentionTitle: "Retention limit",
  retentionText: "Points are deleted after {days} days.",
  retentionLabel: "Delete points after (days, 1 to 90)",
  retentionBad: "Enter whole days from 1 to 90.",
  retentionSave: "Save limit",
  purgeTitle: "Delete samples older than the limit",
  purgeText: "Points from before {date} would be deleted: {count}.",
  purgeNone: "No point is older than {days} days.",
  purgeAction: "Delete samples older than {days} days",
  storedLabel: "Points stored",
  why: "Why this figure",
  consentTitle: "Your agreement",
  consentLede: "Your choice is recorded with its time. You can withdraw " +
    "at any time.",
  consentText: "If you agree, while the company switch is on and you " +
    "are on shift, your position is sampled as the privacy note says. " +
    "Withdrawing stops sampling at once.",
  consentNone: "You have not agreed. No point is taken.",
  consentAgreed: "You agreed at {time} on {date}.",
  consentWithdrawn: "You withdrew at {time} on {date}. No point is taken.",
  agree: "Agree",
  withdraw: "Withdraw",
  companyOffNote: "The company switch is off, so no point is taken even " +
    "if you agree.",
  historyTitle: "Your record of decisions",
  historyLine: "{decision} at {time} on {date}",
  decAgree: "Agreed",
  decWithdraw: "Withdrew",
  toTrail: "My day trail",
  toConsent: "My agreement",
  meTitle: "My location trail",
  meLede: "Your points for {date}, as a list. No map is drawn.",
  run: "Run the Demo location source",
  runNote: "Adds the next {n} points of the demo day, 08:00 to 17:00.",
  runDone: "The demo day is complete: {cap} points.",
  runBlocked: "The Demo location source needs the company switch on and " +
    "your agreement.",
  trailTitle: "Day trail",
  colPlace: "Place",
  colTime: "Time",
  colWhere: "Work site",
  inside: "Inside {site}",
  outside: "Outside the work sites",
  siteHq: "the head office site",
  siteAd: "the Abu Dhabi branch site",
  siteOther: "a work site",
  trailEmpty: "No point for this day.",
  pointsLabel: "Points today",
  insideLabel: "Inside a work site",
  outsideLabel: "Outside",
  peopleTitle: "Location trails",
  peopleLede: "HR and the General manager only. Everyone on file, with " +
    "their agreement and today's points.",
  colPerson: "Person",
  colConsent: "Agreement",
  colPoints: "Points today",
  cNone: "Not agreed",
  cAgreed: "Agreed",
  cWithdrawn: "Withdrawn",
  segAll: "All",
  segAgreed: "Agreed",
  peopleEmpty: "Nobody is on file.",
  agreedLabel: "People agreed",
  toSetup: "Company switch and retention",
  personTitle: "Location trail: {name}",
  personLede: "{name}'s points for {date}, as a list.",
  back: "Location trails",
  exPointsTitle: "Points today",
  exPointsSummary: "Each point is checked against the work-site " +
    "geofences: inside or outside.",
  exInside: "Inside a work site",
  exOutside: "Outside the work sites",
  exTotal: "Points today",
  exFrom: "Demo location source",
  exRule: "A point is inside when it is within a work site's radius " +
    "(250 metres in the demo), the edge included.",
  exCitation: "Our own rule for this demo, not an outside source.",
  exScope: "Demo day only.",
  exNot: "No pay, lateness or attendance is worked out from location " +
    "points.",
  exStoredTitle: "Points stored",
  exStoredSummary: "Every point sampled, less those deleted by the " +
    "retention limit.",
  exSampled: "Points sampled",
  exDeleted: "Deleted by the retention limit",
  exStoredFrom: "This company's location record",
  exStoredRule: "Points older than the limit are deleted when HR " +
    "deletes samples older than the limit.",
  exAgreedTitle: "People agreed",
  exAgreedSummary: "Everyone who has decided, less those whose latest " +
    "decision is a withdrawal.",
  exDecided: "People who decided",
  exWithdrawn: "Withdrawn",
  exAgreedRule: "Only the latest decision counts; each decision is kept " +
    "with its time.",
  exPurgeTitle: "Points to delete",
  exPurgeSummary: "Points stored, less those on or after the first day " +
    "kept.",
  exKept: "Kept (on or after {date})",
  exRemove: "To delete",
};

declare module "../types" {
  interface EnCatalogParts { locationtrail: typeof locationtrail }
}
