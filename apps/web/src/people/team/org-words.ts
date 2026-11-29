/**
 * The words of the grades, reporting lines, role profiles and the org
 * chart's additions. English only, like the rest of Team (words.ts).
 */
export const G = {
  role: { purpose: "Purpose", does: "What the role does",
    kpis: "KPIs the role is measured on", grade: "Grade range",
    starts: "Starting grade", reportsTo: "Reports to",
    dept: "Department", heldBy: "Held by", open: "Role description",
    openFor: "Role description: {name}",
    guidelines: "Company guidelines", grades: "Company grades",
    profile: "Open {name}'s profile" },
  reporting: { title: "Reporting line", reportsTo: "Reports to",
    dotted: "Dotted line", dottedFor: "for {for}",
    board: "Reports to the board", direct: "Direct reports",
    noDirect: "Nobody reports to {name}.", inChart: "See in the org chart",
    path: "Line up to the General manager" },
  kpi: { title: "KPIs this year", none: "No KPIs set yet for this year.",
    all: "See all KPIs", position: "Measured on" },
  org: { findMe: "Find me", you: "You are here",
    youShort: "You", dept: "Department", place: "Place", grade: "Grade",
    anyDept: "All departments", anyPlace: "All places",
    anyGrade: "All grades", reports: "{n} reporting",
    filters: "Filter the chart",
    path: "Your line: {path}" },
  grades: { title: "Company grades",
    lede: "Every role has a grade. A grade is a number for the level " +
      "and a letter, A, B or C, for the step inside it: a manager at " +
      "7C is at the top of grade 7. The starting grade depends on the " +
      "position.",
    setupTitle: "Grades and levels",
    setupLede: "The grade ladder, the pay band of each grade and " +
      "sub-grade, and where each position starts.",
    ladder: "Ladder", starting: "Starting grades", yours: "Your grade",
    level: "Level", people: "People", jobs: "Roles at this grade",
    startsHere: "New joiners start here as", band: "Basic pay band",
    subBands: "Sub-grades", noPay: "Pay bands are shown to HR and the " +
      "General manager only.", roles: "Roles", position: "Position",
    startsAt: "Starts at", none: "No roles start at this grade." },
};
