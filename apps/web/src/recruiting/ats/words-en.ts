/**
 * Every word of the applicant tracking screens (CV reader, ranking,
 * interview slots), in English. The Arabic is in words-ar.ts with the
 * same keys and placeholders. Nothing here claims that the reader or
 * the ranking understands anything: both are fixed rules, written out.
 */
export const EN = {
  "hub.cv": "Read a CV",
  "hub.ranking": "Rank candidates",
  "hub.slots": "Interview slots and links",
  "back": "Recruiting",
  "cv.title": "Read a CV",
  "cv.lede": "Paste a CV or pick a sample. Fixed rules read the name, " +
    "the contact, the years of experience and the skills; each rule is " +
    "written beside its result. Check every field before you save.",
  "cv.position": "Position (its skill list is used)",
  "cv.samples": "Sample CVs",
  "cv.use": "Use the sample: {label}",
  "cv.text": "CV text",
  "cv.empty": "Paste a CV above, or pick a sample, to see what the " +
    "rules read.",
  "cv.result": "What the rules read",
  "cv.colField": "Field", "cv.colValue": "Result",
  "cv.colRule": "Rule", "cv.colSeen": "Text it matched",
  "cv.notFound": "Not found",
  "cv.honest": "Read by the fixed rules written here. Nothing is " +
    "learnt or guessed. The rules can miss things, so a person checks " +
    "every field.",
  "field.name": "Name", "field.email": "Email", "field.phone": "Phone",
  "field.years": "Years of experience", "field.skills": "Skills",
  "field.education": "Education",
  "rule.name": "A line that starts with \"Name:\", else the first line " +
    "of two to five words of letters only, with no digit and no @.",
  "rule.email": "The first text shaped like name@domain.tld.",
  "rule.phone": "The first run of 9 to 15 digits, allowing a leading +, " +
    "spaces and dashes.",
  "rule.years": "The largest number, up to 50, followed by years or yrs " +
    "(or the Arabic word for years). Arabic digits count.",
  "rule.skills": "Words matched against the requisition skill list " +
    "({skills}), as whole words, ignoring case.",
  "rule.education": "The highest level named: doctorate (PhD), master " +
    "(MBA, MSc), bachelor (BSc, BA), diploma.",
  "edu.doctorate": "Doctorate", "edu.master": "Master",
  "edu.bachelor": "Bachelor", "edu.diploma": "Diploma",
  "edu.none": "None named",
  "years.n": "{n} years",
  "skills.n": "{n} of {m}: {list}",
  "skills.none": "None of the {m} on the list",
  "save.title": "Save as a candidate",
  "save.lede": "The fields below start from what the rules read. " +
    "Correct them, then save. Age, sex, religion, marital status and " +
    "photo are never asked for.",
  "save.name": "Full name", "save.email": "Email",
  "save.phone": "Phone", "save.years": "Years of experience",
  "save.skills": "Skills on the list",
  "save.education": "Highest education",
  "save.ask": "Monthly basic they asked, AED",
  "save.source": "Source",
  "save.nat": "Nationality (for the Emiratisation count only)",
  "save.go": "Save as a candidate",
  "save.done": "{name} saved as a candidate for {title}.",
  "save.open": "Open the candidate",
  "save.bad": "Enter a name, years from 0 to 50 and the monthly basic " +
    "they asked, more than zero.",
  "save.office": "Only HR and the General Manager save a candidate.",
  "src.portal": "Job portal", "src.agency": "Agency",
  "src.walkin": "Walk-in", "src.internal": "Internal",
  "src.former": "Former staff",
  "sample.sample-rm": "relationship manager",
  "sample.sample-arabic": "Arabic name",
  "sample.sample-it": "systems engineer",
  "rank.title": "Rank candidates",
  "rank.titleOf": "Ranking: {title}",
  "rank.lede": "Each candidate's points on skills, years, education and " +
    "interview, weighted by this requisition's weights. The ranking " +
    "orders the list; it decides nothing. A person decides who moves on.",
  "rank.pick": "Pick a requisition",
  "rank.noReq": "No requisition of yours is open, so there is nothing " +
    "to rank.",
  "rank.missing": "There is no requisition with that reference you may " +
    "open.",
  "rank.seats": "{n} seats, {dept}",
  "rank.none": "Nobody is in this pipeline yet.",
  "rank.colPlace": "Place", "rank.colCand": "Candidate",
  "rank.colSkills": "Skills", "rank.colYears": "Years",
  "rank.colEdu": "Education", "rank.colInt": "Interview",
  "rank.colTotal": "Total", "rank.colCv": "CV",
  "rank.tie": "Equal totals are ordered by skills points, then years " +
    "points, then who applied first, then the candidate reference.",
  "rank.tied": "tie",
  "from.saved": "Saved from the CV reader",
  "from.seeded": "Read from the CV on file",
  "from.none": "No CV read",
  "w.title": "Weights on this requisition",
  "w.defaults": "The defaults apply.",
  "w.setBy": "Set by {name} on {date}.",
  "w.skills": "Skills", "w.years": "Years of experience",
  "w.education": "Education", "w.interview": "Interview scorecards",
  "w.target": "Years that earn full marks",
  "w.sum": "Weights add up to {n} of 100.",
  "w.save": "Save the weights",
  "w.reset": "Back to the defaults",
  "w.saved": "Weights saved for {title}.",
  "w.whole": "Each weight is a whole number from 0 to 100.",
  "w.badSum": "The weights must add up to 100.",
  "w.badTarget": "Full marks need between 1 and 30 years.",
  "w.read": "Only HR and the General Manager change the weights.",
  "crit.skills": "Skills: the share of the requisition skill list the " +
    "CV names, 0 to 100.",
  "crit.years": "Years: years of experience against the years that earn " +
    "full marks ({target}), at most 100.",
  "crit.education": "Education: doctorate 100, master 85, bachelor 70, " +
    "diploma 50, none named 0.",
  "crit.interview": "Interview: the scorecard average (1 to 5) times " +
    "20; 0 while no scorecard is in.",
  "x.title": "Ranking total",
  "x.summary": "{total} of 100: each criterion's points times its " +
    "weight, added up, then divided by 100.",
  "x.result": "Total",
  "x.of100": "{total} of 100",
  "x.step": "{label}: {points} points × {weight} = {product}",
  "x.stepTotal": "Sum, then divided by 100: {total}",
  "x.inSkills": "Skills matched", "x.inYears": "Years of experience",
  "x.inEdu": "Education", "x.inInt": "Scorecard average",
  "x.intNone": "No scorecard yet", "x.intOf": "{n} of 5",
  "x.fromCards": "Interview scorecards",
  "x.weights": "This requisition's weights",
  "x.weightsDefault": "The default weights",
  "x.not": "Nothing about age, sex, religion, nationality or photo is " +
    "read or scored.",
  "x.scope": "Ranking rules of this requisition",
  "x.open": "Why {total}?",
  "slot.title": "Interview slots and links",
  "slot.lede": "Pick a candidate, a round and the panel. The slots come " +
    "from the panel's own schedules, from the demo's today, {date}. A " +
    "video-meeting link is a plain https address you type; the app " +
    "makes no meeting.",
  "slot.book": "Book an interview",
  "slot.cand": "Candidate", "slot.round": "Round",
  "slot.panel": "Panel (from the requisition)",
  "slot.link": "Video-meeting link (https, optional)",
  "slot.go": "Book the interview",
  "slot.done": "Interview booked. The panel is told in the app.",
  "slot.noCand": "No candidate is waiting for an interview.",
  "slot.office": "Only HR and the General Manager book interviews here.",
  "slot.list": "Booked interviews",
  "slot.noneBooked": "No interview is booked that you may open.",
  "slot.when": "{date}, {time}",
  "slot.noLink": "No link",
  "slot.openLink": "Open the meeting link",
  "slot.change": "Change the link",
  "slot.saveLink": "Save the link",
  "slot.removeLink": "Remove the link",
  "slot.linkSaved": "Meeting link saved.",
  "slot.linkRemoved": "Meeting link removed.",
  "link.not-https": "The link must start with https://.",
  "link.bad-address": "That is not a web address. Check it and try again.",
  "link.too-long": "Keep the link under 500 characters.",
};
