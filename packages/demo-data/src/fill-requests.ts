import { addDays } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { dateOf } from "./display";
import { seatPeople } from "./fill-seats";
import type { DemoCompany } from "./types";
import {
  CHANGE_FIELDS,
  REQUESTS_OWNER,
  ticketEntitlements,
  type AccessRequest,
  type HelpTicket,
  type ProfileChange,
  type TravelRequest,
} from "./wpe-requests";
import { ACCESS_ROLES } from "./wp9";

/**
 * Closed requests for the seats' own pages (LEDGER 24v): a profile
 * change HR has made, a help desk question that is solved, an air
 * ticket that was flown and, for the people who hold more than the
 * Employee role, the access request that gave it. All are finished, so
 * no queue count and no "Waiting on HR" figure moves. Fictional people
 * from the roster; numbers are the 555 sample range; no pay input.
 */

const name = (c: DemoCompany, id: string): string =>
  c.employees.find((e) => e.id === id)?.fullName ?? id;

/** [employee, field, current, proposed, raised]. */
const CHANGES: readonly [string, string, string, string, string][] = [
  ["emp-028", "mobile", "+971 50 555 0141", "+971 50 555 0146",
    "2026-09-14"],
  ["emp-001", "emergency", "Brother, +971 50 555 0102",
    "Wife, +971 50 555 0103", "2026-08-30"],
  ["emp-016", "mobile", "+971 55 555 0116", "+971 55 555 0161",
    "2026-09-21"],
  ["emp-017", "emergency", "Friend, +971 52 555 0117",
    "Sister, +971 52 555 0171", "2026-10-02"],
  ["emp-030", "address", "Flat 12, Palm Court",
    "Villa 8, Cedar Gardens", "2026-09-08"],
  ["emp-026", "mobile", "+971 56 555 0126", "+971 56 555 0162",
    "2026-10-05"],
  ["emp-027", "emergency", "Father, +971 50 555 0127",
    "Mother, +971 50 555 0172", "2026-09-17"],
  ["emp-020", "mobile", "+971 58 555 0120", "+971 58 555 0201",
    "2026-10-01"],
  ["emp-002", "address", "Flat 7, Tower B",
    "Flat 21, Tower D", "2026-09-25"],
  ["emp-024", "mobile", "+971 50 555 0124", "+971 50 555 0214",
    "2026-09-11"],
  ["emp-029", "emergency", "Husband, +971 54 555 0129",
    "Sister, +971 54 555 0192", "2026-10-07"],
  ["emp-003", "mobile", "+971 52 555 0103", "+971 52 555 0301",
    "2026-09-29"],
  ["emp-004", "address", "Villa 3, Oak Lane", "Villa 9, Pine Lane",
    "2026-10-09"],
  ["emp-025", "mobile", "+971 55 555 0125", "+971 55 555 0252",
    "2026-10-12"],
];

export function fillChanges(c: DemoCompany): ProfileChange[] {
  const seats = new Set(seatPeople(c));
  return CHANGES.filter(([id]) => seats.has(id)).map(([id, fieldId,
    current, proposed, on], i) => {
    const f = CHANGE_FIELDS.find((x) => x.id === fieldId)!;
    return { id: `pc-${String(101 + i)}`, employeeId: id, fieldId,
      field: f.label, current, proposed, proof: f.proof,
      raisedOn: dateOf(on), base: "done", assignedTo: REQUESTS_OWNER,
      display: { name: name(c, id), raised: dateOf(on).display,
        waiting: "" } };
  });
}

/** [employee, subject, category, question, answer, raised]. */
const TICKETS: readonly [string, string, string, string, string,
  string][] = [
  ["emp-028", "Where do I see the leave policy?", "Leave",
    "Where can I read the leave policy?", "It is under Policies and " +
    "guidelines in Me. Each policy shows who read it.", "2026-09-10"],
  ["emp-001", "A copy of my employment contract", "Letters",
    "Please send me a copy of my contract for my records.",
    "It is under My documents. Open the contract to download it.",
    "2026-08-26"],
  ["emp-016", "How do I sign off my team's leave?", "Leave",
    "I cannot find where my team's leave requests are.",
    "Open Time off, then Requests. Each one has Sign off and Decline.",
    "2026-09-15"],
  ["emp-017", "Overtime days for September", "Payslip",
    "Which days did my September overtime count?",
    "It lists each day. Open the line on the payslip to see them.",
    "2026-09-30"],
  ["emp-030", "Add a second device to my sign-in", "Access",
    "I would like my sign-in on a second laptop.",
    "Done. The second device is listed under My devices.", "2026-09-03"],
  ["emp-026", "Monthly cost report layout", "Other",
    "Can the cost report show cost centres first?",
    "Use Save my view on the report. It keeps the order you chose.",
    "2026-10-01"],
  ["emp-027", "Which IBAN is on my payslip?", "Payslip",
    "Please confirm the account my salary goes to.",
    "It is the account ending in the last four digits shown on your " +
    "payslip header.", "2026-09-19"],
  ["emp-020", "Overtime hours last month", "Payslip",
    "How many overtime hours did I work in September?",
    "They are on your September payslip, under Overtime.",
    "2026-10-06"],
  ["emp-002", "Update my job title on letters", "Letters",
    "My letters show an old job title.", "Fixed. New letters use " +
    "Executive assistant.", "2026-09-22"],
  ["emp-024", "Training certificate for my file", "Other",
    "Where do I upload my training certificate?",
    "Open My documents and choose Add a paper.", "2026-09-09"],
  ["emp-031", "Annual leave carried over", "Leave",
    "How many days carry over to next year?",
    "Up to the limit in the leave rules. It is on My leave.",
    "2026-10-03"],
  ["emp-029", "Offer letter template", "Letters",
    "Which offer letter template is current?",
    "The one under Setup, Letters, marked current.", "2026-09-27"],
  ["emp-003", "Branch holiday cover", "Leave",
    "Who covers my branch while I am on leave?",
    "Set it under Cover in Time off. It shows to the team.",
    "2026-10-08"],
  ["emp-004", "Staff photo for the badge", "Other",
    "Where do I send my photo for the new badge?",
    "Upload it on My profile. IT prints the badge from it.",
    "2026-10-13"],
  ["emp-025", "Compliance course booking", "Other",
    "How do I book the annual compliance course?",
    "Open Training under Talent and choose Book.", "2026-10-10"],
];

export function fillTickets(c: DemoCompany): HelpTicket[] {
  const seats = new Set(seatPeople(c));
  return TICKETS.filter(([id]) => seats.has(id)).map(([id, subject,
    category, ask, answer, on], i) => {
    const day = addDays(on, 1);
    return { id: `tk-${String(1101 + i)}`, subject, category,
      priority: "Normal" as const, employeeId: id, raisedOn: dateOf(on),
      base: "solved" as const, assignedTo: REQUESTS_OWNER,
      thread: [
        { from: "employee" as const, byId: id, on: dateOf(on),
          text: ask },
        { from: "hr" as const, byId: REQUESTS_OWNER, on: dateOf(day),
          text: answer },
        { from: "employee" as const, byId: id, on: dateOf(addDays(on, 2)),
          text: "Thank you, that is clear." }],
      display: { name: name(c, id), raised: dateOf(on).display,
        waiting: "" } };
  });
}

/** Seat people who hold more than the Employee role, with that role
 * and the day they asked for it (all before the log's window). */
const ACCESS: readonly [string, string, string, string][] = [
  ["emp-028", "hr-manager", "I prepare the pay run and keep people's " +
    "records.", "2025-06-02"],
  ["emp-001", "general-manager", "I sign off the pay run and large " +
    "expenses.", "2025-06-02"],
  ["emp-016", "line-manager", "I decide leave for the operations team.",
    "2025-06-02"],
  ["emp-030", "it-administrator", "I run access and connections.",
    "2025-06-02"],
  ["emp-026", "finance-manager", "I read pay runs and the cost reports.",
    "2025-06-02"],
  ["emp-027", "finance-read-only", "I reconcile the month-end figures.",
    "2025-06-09"],
  ["emp-029", "hr-officer", "I keep staff records for HR.",
    "2025-06-09"],
  ["emp-003", "line-manager", "I decide leave for my branch.",
    "2025-06-02"],
  ["emp-004", "line-manager", "I decide leave for my branch.",
    "2025-06-02"],
];

export function fillAccess(c: DemoCompany): AccessRequest[] {
  const seats = new Set(seatPeople(c));
  return ACCESS.filter(([id]) => seats.has(id)).map(([id, roleId, why,
    on], i) => {
    const role = ACCESS_ROLES.find((r) => r.id === roleId)!;
    return { id: `ar-${String(101 + i)}`, employeeId: id, roleId,
      roleLabel: role.label, reason: why, raisedOn: dateOf(on),
      base: "done" as const, display: { name: name(c, id),
        raised: dateOf(on).display } };
  });
}

/** [employee, days to depart (flown: before today), stay, raised]. */
const TRIPS: readonly [string, number, number, string][] = [
  ["emp-017", -95, 14, "2026-06-18"],
  ["emp-030", -120, 12, "2026-06-24"],
  ["emp-026", -70, 10, "2026-07-02"],
  ["emp-031", -150, 14, "2026-05-30"],
  ["emp-029", -60, 12, "2026-07-20"],
  ["emp-002", -85, 10, "2026-07-08"],
  ["emp-020", -110, 14, "2026-06-12"],
  ["emp-025", -55, 10, "2026-08-04"],
];

export function fillTravel(c: DemoCompany): TravelRequest[] {
  const seats = new Set(seatPeople(c));
  const pool = ticketEntitlements(c).filter((x) => x.eligible);
  return TRIPS.flatMap(([id, ahead, stay, raised], i) => {
    const t = pool.find((x) => x.employeeId === id);
    if (t === undefined || !seats.has(id)) return [];
    const depart = addDays(AS_OF, ahead);
    const back = addDays(depart, stay);
    return [{ id: `tv-${String(101 + i)}`, employeeId: id,
      title: "Annual home-leave ticket", homeCountry: t.homeCountry,
      cabin: t.cabin, departOn: dateOf(depart), returnOn: dateOf(back),
      raisedOn: dateOf(raised), base: "done" as const,
      assignedTo: REQUESTS_OWNER, display: { name: t.name,
        trip: `${dateOf(depart).display} to ${dateOf(back).display}`,
        raised: dateOf(raised).display } }];
  });
}
