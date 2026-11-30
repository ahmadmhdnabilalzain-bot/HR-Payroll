/**
 * Routes that are clear on purpose (LEDGER 24v): "all clear" pages the
 * demo keeps so a client sees what nothing-to-do looks like, and pages
 * that are empty for a reason of their own. Each entry names the seats
 * it holds for and gives a reason; the ratchet (blank-pages.spec.ts)
 * fails for any other blank route, and for an entry that is no longer
 * blank (so the list only ever shrinks by being right).
 *
 * A key is a route, or `route [chip]` for a filter chip on it.
 */
export interface Allow {
  key: string;
  seats: readonly string[];
  why: string;
}

/** Every seat the owner's walk covers. */
export const EVERY_SEAT = ["hr", "gm", "manager", "employee", "it",
  "finance_officer", "accountant", "pro_coordinator", "office_admin",
  "compliance_officer", "fleet_manager", "recruiter", "branch_manager",
  "auditor_readonly"] as const;

const NO_CAR = ["accountant", "auditor_readonly", "branch_manager",
  "compliance_officer", "finance_officer", "fleet_manager", "office_admin",
  "recruiter"];
const OWN_PAGE = ["accountant", "auditor_readonly", "branch_manager",
  "compliance_officer", "finance_officer", "fleet_manager", "manager",
  "office_admin", "pro_coordinator", "recruiter"];

export const ALLOW: readonly Allow[] = [
  // A person's own "ask" lists: clear until the person asks.
  { key: "#/me/clock", seats: [...OWN_PAGE, "employee"],
    why: "The clock card for a person who has not logged attendance yet " +
      "today; it fills with the first log." },
  { key: "#/me/report-incident", seats: [...OWN_PAGE, "employee"],
    why: "A person who has reported no incident: all clear is the good " +
      "state, and the button starts a report." },
  { key: "#/me/access-request",
    seats: ["auditor_readonly", "employee", "office_admin",
      "pro_coordinator"],
    why: "These four hold only the Employee role, so they never asked " +
      "for more; the others show the request that gave their role." },
  { key: "#/me/profile [E-signature]", seats: OWN_PAGE,
    why: "No paper waits for this person's signature: all clear." },
  { key: "#/warnings/person/emp-017",
    seats: [...OWN_PAGE.filter((s) => s !== "manager" &&
      s !== "branch_manager"), "employee"],
    why: "A person with no warning on file: all clear is the good state " +
      "(24ce). The seeded story has none; HR books the first." },
  { key: "#/warnings/person/emp-016",
    seats: ["manager", "branch_manager"],
    why: "A line manager's own file, with no warning on it: all clear " +
      "(24ce). A manager reads nothing about their team." },
  { key: "#/fleet/mine", seats: NO_CAR,
    why: "A person with no traffic fine: all clear." },
  { key: "#/time-off/more/encash",
    seats: [...NO_CAR.filter((s) => s !== "branch_manager"), "employee"],
    why: "Leave encashment is a money request; the demo starts none, so " +
      "a first one made on screen shows live." },
  { key: "#/intel/knowledge",
    seats: ["accountant", "auditor_readonly", "compliance_officer",
      "employee", "finance_officer", "fleet_manager", "office_admin",
      "pro_coordinator", "recruiter"],
    why: "Leaver notes are private to the leaver's chain and HR; a seat " +
      "outside them is shown none, by design." },
  // Pages that start empty and are filled by an action on screen.
  { key: "#/books/recurring",
    seats: ["hr", "gm", "finance_officer", "accountant"],
    why: "No recurring journal template is saved before the first one " +
      "is made on screen (24dm); the page says so and offers New." },
  { key: "#/books/payables", seats: ["accountant"],
    why: "No foreign-currency bill is entered before the first one is " +
      "made on screen (24dm); an accountant prepares, a second signs." },
  { key: "#/intel/merge", seats: ["hr"],
    why: "Structure sandbox drafts are made by the user; none is saved " +
      "before the first what-if." },
  { key: "#/intel/merge-shared", seats: ["gm"],
    why: "A draft HR shares with the GM; nothing is shared before HR " +
      "makes one." },
  { key: "#/pay-run/more/sandbox", seats: ["gm", "hr"],
    why: "Saved what-if plans are made by the user; none is saved " +
      "before the first one." },
  { key: "#/time-off/more/leave-for", seats: ["hr"],
    why: "Leave HR recorded on someone's behalf; none is recorded " +
      "before HR does it." },
  { key: "#/time-off/clock-log", seats: ["branch_manager", "gm", "manager"],
    why: "Today's phone attendance logs in the viewer's scope; they appear " +
      "as people log attendance during the demo." },
  { key: "#/people/papers/pro",
    seats: ["gm", "hr", "office_admin", "pro_coordinator"],
    why: "A PRO case starts when HR shares a paper; none is shared " +
      "before HR does it." },
  { key: "#/setup/auditor [View log]", seats: ["gm", "hr", "it"],
    why: "No outside auditor has been given access, so the access log " +
      "has no line." },
  { key: "#/reports/inspection/room",
    seats: ["auditor_readonly", "compliance_officer", "gm", "hr"],
    why: "The inspection room is open to an auditor HR invites; none is " +
      "invited, so the room is empty." },
  // Pages that are not a list by design, or scoped to a seat's own work.
  { key: "#/people/esign/link", seats: [...EVERY_SEAT],
    why: "The page a signing link opens; without the link it asks for " +
      "one." },
  { key: "#/people/emp-014/documents", seats: ["hr"],
    why: "A leaver holds no papers: they were closed with the leaving " +
      "record." },
  { key: "#/people/emp-014/equipment", seats: ["hr"],
    why: "A leaver's equipment was returned at leaving." },
  { key: "#/people/papers/expiring", seats: ["gm"],
    why: "The GM reads the HR queue as one line (who is handling it); " +
      "the work is HR's." },
  { key: "#/people/papers/gov-letters", seats: ["gm"],
    why: "The GM reads the HR queue as one line; the work is HR's." },
  { key: "#/people/papers/waiting", seats: ["gm"],
    why: "The GM reads the HR queue as one line; the work is HR's." },
  { key: "#/fleet/vehicles", seats: ["branch_manager"],
    why: "A branch manager sees the cars of the retail department; the " +
      "demo fleet has no retail car in service." },
  { key: "#/fleet/fines", seats: ["branch_manager"],
    why: "No retail car is in service, so no fine is theirs." },
  { key: "#/people/hiring/requests", seats: ["branch_manager"],
    why: "Hire requests this branch manager raised; none is raised." },
  { key: "#/people/recruiting/board", seats: ["branch_manager", "manager"],
    why: "Candidates for this person's own vacancies; none is open." },
  { key: "#/people/recruiting/interviews", seats: ["branch_manager"],
    why: "Interviews this branch manager sits on; none is booked." },
  { key: "#/time-off/overtime", seats: ["branch_manager"],
    why: "Overtime claims are pay inputs: the demo adds none, and this " +
      "branch has none." },
  { key: "#/time-off/overtime/crew", seats: ["branch_manager"],
    why: "Crew overtime is a pay input: the demo adds none." },
  { key: "#/payables/bills [Waiting]", seats: ["hr", "gm"],
    why: "Supplier bills waiting for sign-off: every seeded bill is " +
      "settled, so none waits until someone sends one on screen." },
  { key: "#/assets/register [Fully depreciated]", seats: ["hr", "gm",
    "finance_officer", "accountant"],
    why: "No seeded asset is fully depreciated yet, so the filter is " +
      "clear until the end of an asset's life." },
  { key: "#/assets/register [Disposed]", seats: ["hr", "gm",
    "finance_officer", "accountant"],
    why: "No asset is disposed of until someone records a disposal." },
  { key: "#/stock/low", seats: ["hr", "gm", "finance_officer",
    "accountant"],
    why: "Low stock: every seeded item is above its reorder level, so " +
      "the list is clear until a stock out takes one down." },
  { key: "#/sales/invoices [Draft]", seats: ["hr", "gm",
    "finance_officer", "accountant"],
    why: "Sales invoices in draft: every seeded invoice is issued or " +
      "voided, so none is a draft until someone writes one on screen." },
  { key: "#/sales/invoices [Waiting]", seats: ["hr", "gm",
    "finance_officer", "accountant"],
    why: "Sales invoices waiting for sign-off: none waits until someone " +
      "sends one on screen." },
];

/** BLANK_NOALLOW=1 ignores the list: the ratchet must then fail (the
 * control run that shows it can). */
export function allowed(role: string, key: string): boolean {
  if (process.env["BLANK_NOALLOW"] === "1") return false;
  return ALLOW.some((a) => a.key === key && a.seats.includes(role));
}

/** The entries that hold for one seat. */
export function allowedFor(role: string): readonly Allow[] {
  return ALLOW.filter((a) => a.seats.includes(role));
}
