/**
 * Applicant tracking depth: the skill list each role is read against,
 * the CV text of the seeded candidates still in a pipeline, and sample
 * CVs for the CV reader. Every person, address and number is invented.
 * Plain data, no package import: the rule-based reader in
 * `recruiting/cv/` reads it like any pasted text. Nothing here changes
 * a seeded figure; it is read only by the new ranking and CV screens.
 */

/** The skills a role is read against, by the role's job key. */
export const REQ_SKILLS: Readonly<Record<string, readonly string[]>> = {
  "relationship-manager": ["corporate banking", "credit", "client book",
    "cash management", "trade finance", "negotiation", "Arabic",
    "CRM"],
  "credit-analyst": ["credit", "financial statements", "ratio analysis",
    "Excel", "risk", "IFRS 9", "cash flow", "Arabic"],
  "systems-engineer": ["Linux", "networking", "Windows Server",
    "scripting", "backup", "security", "cloud", "ITIL"],
  teller: ["cash handling", "customer service", "Arabic", "KYC",
    "counting", "teamwork"],
};

/** For a role with no list of its own. */
export const DEFAULT_SKILLS: readonly string[] = ["Excel", "Arabic",
  "customer service", "reporting", "teamwork"];

export const skillsFor = (jobKey: string): readonly string[] =>
  REQ_SKILLS[jobKey] ?? DEFAULT_SKILLS;

/**
 * The CV text of the seeded candidates who are still in a pipeline.
 * A candidate with no text here ranks with "No CV read".
 */
export const SEEDED_CVS: Readonly<Record<string, string>> = {
  "cand-004": [
    "Daniel Okafor",
    "daniel.okafor@mail.example | +971 50 555 1424",
    "Relationship manager with 9 years in corporate banking.",
    "Built a client book of 40 companies; cash management and trade",
    "finance for mid-size traders. Strong negotiation.",
    "Education: MBA, Lagos Business School (fictional record).",
  ].join("\n"),
  "cand-005": [
    "Layla Barakat",
    "layla.barakat@mail.example | +971 50 555 1525",
    "7 years in corporate banking, 3 yrs as team lead.",
    "Credit proposals, client book growth, CRM reporting. Arabic and",
    "English. Bachelor of Commerce.",
  ].join("\n"),
  "cand-006": [
    "Peter Lindqvist",
    "peter.lindqvist@mail.example",
    "Relationship banker, 6 years. Trade finance and cash management.",
    "Master of Finance.",
  ].join("\n"),
  "cand-007": [
    "Reem Al Blooshi",
    "reem.alblooshi@mail.example | +971 50 555 1727",
    "Corporate banking officer, 5 years. Credit, client book, CRM,",
    "negotiation. Native Arabic. BSc Accounting.",
  ].join("\n"),
  "cand-008": [
    "Faisal Chaudhry",
    "faisal.chaudhry@mail.example",
    "Credit analyst, 8 years. Financial statements, ratio analysis,",
    "cash flow models in Excel, risk grading, IFRS 9 staging.",
    "Bachelor of Business Administration.",
  ].join("\n"),
  "cand-010": [
    "Anika Rao",
    "anika.rao@mail.example | +971 50 555 2030",
    "4 years in credit and risk. Ratio analysis, Excel, cash flow.",
    "Master of Science in Finance.",
  ].join("\n"),
  "cand-012": [
    "Ibrahim Yusuf",
    "ibrahim.yusuf@mail.example",
    "Systems engineer, 6 years. Linux, Windows Server, networking,",
    "backup and scripting. ITIL Foundation. Diploma in IT.",
  ].join("\n"),
  "cand-013": [
    "Tess Alvarez",
    "tess.alvarez@mail.example",
    "IT support and systems, 3 yrs. Windows Server, backup, security.",
    "Bachelor of Science in Computer Science.",
  ].join("\n"),
  "cand-016": [
    "Omar Haddad",
    "omar.haddad@mail.example | +971 50 555 5676",
    "Corporate banking, 9 years. Client book, trade finance, credit,",
    "Arabic. Bachelor of Economics.",
  ].join("\n"),
  "cand-017": [
    "Priya Nair",
    "priya.nair@mail.example",
    "Credit analyst, 5 years. Financial statements, Excel, risk.",
    "MBA in Finance.",
  ].join("\n"),
};

export interface SampleCv { id: string; label: string; text: string }

/** Sample CVs for the CV reader screen: pick one or paste your own. */
export const SAMPLE_CVS: readonly SampleCv[] = [
  { id: "sample-rm", label: "Sample: relationship manager", text: [
    "Name: Karim Nassar",
    "Email: karim.nassar@mail.example",
    "Phone: +971 50 555 0101",
    "Corporate banking relationship manager, 11 years.",
    "Earlier: 2 years in retail. Trade finance, cash management,",
    "negotiation, CRM. Master of Business Administration.",
  ].join("\n") },
  { id: "sample-arabic", label: "Sample: Arabic name", text: [
    "خالد المنصوري",
    "khaled.almansouri@mail.example",
    "هاتف: +971 55 555 0202",
    "محلل ائتمان، خبرة ٧ سنوات في البنوك",
    "Credit, ratio analysis, Excel, IFRS 9, Arabic.",
    "بكالوريوس محاسبة",
  ].join("\n") },
  { id: "sample-it", label: "Sample: systems engineer", text: [
    "Grace Mbeki",
    "grace.mbeki@mail.example, 050-555-0303",
    "Systems engineer (4 yrs): Linux, networking, cloud, security.",
    "Diploma in Network Engineering.",
  ].join("\n") },
];
