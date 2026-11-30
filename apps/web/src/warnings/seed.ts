// NEEDS NATIVE REVIEW: the Arabic letter text is the catalogue's own.
import type { CaseStatus, Template, WarnCase } from "./state";

/**
 * The warnings on file before anyone acts in the demo, so the Warnings
 * screens are not empty. All of it is fictional: two demo people who
 * hold no HR or General manager seat (a case about HR would be the
 * General manager's to decide), the demo's own HR manager deciding,
 * dates before the demo clock (27 Oct 2026). Every rule stays off.
 *
 * What it shows:
 * - WRN-2026-0001, Priya Nair (emp-023), absence on 16 Sep 2026: a
 *   written caution booked, heard and signed off; her grievance brought
 *   the hospital's appointment letter, HR answered that the day is
 *   justified and took the caution back. The justification is the
 *   grievance's outcome and the take-back reason on the case.
 * - WRN-2026-0002, Jose Reyes (emp-017, the employee seat), three late
 *   arrivals in September: a written caution (the first sanction of
 *   DL 33/2021 Art 39(1)) booked, heard and held in his file.
 *
 * Neither case waits for anyone: no To do, no bell row, no decision in
 * Waiting for a decision. Neither is a sick-leave case, so nothing
 * reaches pay (only a signed-off sick case found unpaid does). The
 * letters are the catalogue's wording as composed on the booking day
 * (frozen, like every booked letter), with the person's and company's
 * words left as tokens the tenant's data fills. The evidence dates are in
 * September, before the Time data, so no suggestion changes.
 */
const HR = "emp-028";

/** The catalogue's written caution, filled as on the booking day. */
function caution(p: { date: [string, string]; ref: string;
  facts: [string, string] }): Template {
  // The person's and the company's words stay tokens: the case page
  // and the PDF fill them from the tenant's data (heldLetter).
  const [co, coAr] = ["{company}", "{company}"];
  const name = "{name}";
  const en = [p.date[0], "", "Disciplinary notice: written caution",
    `Reference ${p.ref}`, "", `To: ${name}, {role}`,
    "Staff number {number}", "", `Dear ${name},`, "",
    `${co} gives you this written caution.`, "",
    `What is attributed to you: ${p.facts[0]}`, "",
    "You were told of this in writing and your statement was heard. " +
    "Your statement and this letter are kept in your personal file. " +
    `You may raise a grievance with the management of ${co} against ` +
    "this letter, and you will be told the outcome.", "",
    "If this happens again, the next step is a written warning.", "",
    "Yours sincerely,", "", "Human Resources", co];
  const ar = [p.date[1], "", "إشعار تأديبي: لفت نظر كتابي",
    `المرجع ${p.ref}`, "", `إلى: ${name}، {role}`,
    "الرقم الوظيفي {number}", "", `السيد/ة ${name}،`, "",
    `تُصدر ${coAr} بحقك: لفت نظر كتابي.`, "",
    `ما يُنسب إليك: ${p.facts[1]}`, "",
    "أُبلغت بذلك كتابةً وسُمعت أقوالك. تُحفظ أقوالك وهذا الخطاب في " +
    `ملفك الشخصي. يحق لك تقديم تظلّم إلى إدارة ${coAr} ضد هذا ` +
    "الخطاب، وسيُبلَّغ إليك بنتيجته.", "",
    "في حال تكرار ذلك، فإن الخطوة التالية هي إنذار كتابي.", "",
    "وتفضلوا بقبول فائق الاحترام،", "", "الموارد البشرية", coAr];
  return { en: en.join("\n"), ar: ar.join("\n") };
}

const PRIYA = "emp-023";
const JOSE = "emp-017";

export const SEED_CASES: readonly WarnCase[] = [
  { id: "warn-s2", reference: "WRN-2026-0002", employeeId: JOSE,
    ruleId: "late", rung: "caution", nextRung: "warning",
    ladderEnded: false,
    evidence: ["2026-09-07", "2026-09-15", "2026-09-23"], threshold: 3,
    windowDays: 30, status: "issued", bookedOn: "2026-09-28",
    bookedBy: HR,
    letter: caution({ date: ["28 September 2026", "28 سبتمبر 2026"],
      ref: "WRN-2026-0002",
      facts: ["3 late arrivals in the last 30 days, on 7 September " +
        "2026, 15 September 2026, 23 September 2026.",
      "3 حالات تأخر خلال آخر 30 يومًا، في 7 سبتمبر 2026, 15 سبتمبر " +
        "2026, 23 سبتمبر 2026."] }),
    edited: false, reason: "",
    statement: { text: "Road works on my route made me late on these " +
      "three days. I now leave home earlier.", on: "2026-09-30",
    by: JOSE, forPerson: false },
    issuedOn: "2026-10-05", grievance: null, outcome: null,
    events: [{ kind: "booked", on: "2026-09-28", by: HR },
      { kind: "statement", on: "2026-09-30", by: JOSE },
      { kind: "issued", on: "2026-10-05", by: HR }] },
  { id: "warn-s1", reference: "WRN-2026-0001", employeeId: PRIYA,
    ruleId: "absence", rung: "caution", nextRung: "warning",
    ladderEnded: false, evidence: ["2026-09-16"], threshold: 1,
    windowDays: 30, status: "revoked", bookedOn: "2026-09-21",
    bookedBy: HR,
    letter: caution({ date: ["21 September 2026", "21 سبتمبر 2026"],
      ref: "WRN-2026-0001",
      facts: ["1 day of absence without a justification in the last " +
        "30 days, on 16 September 2026.",
      "يوم غياب واحد دون مبرر خلال آخر 30 يومًا، في 16 سبتمبر 2026."] }),
    edited: false,
    reason: "Day justified: the hospital's appointment letter covers " +
      "the absence on 16 Sep 2026, so the caution is taken back.",
    statement: { text: "I was at the hospital with my son that " +
      "morning and rang my manager before nine.", on: "2026-09-22",
    by: PRIYA, forPerson: false },
    issuedOn: "2026-09-24",
    grievance: { text: "I now have the hospital's appointment letter " +
      "for 16 Sep. Please look at the day again.", on: "2026-09-28",
    by: PRIYA },
    outcome: { text: "The appointment letter covers 16 Sep 2026, so " +
      "the day is justified. The caution is taken back.",
    on: "2026-10-01", by: HR },
    events: [{ kind: "booked", on: "2026-09-21", by: HR },
      { kind: "statement", on: "2026-09-22", by: PRIYA },
      { kind: "issued", on: "2026-09-24", by: HR },
      { kind: "grievance", on: "2026-09-28", by: PRIYA },
      { kind: "answered", on: "2026-10-01", by: HR },
      { kind: "revoked", on: "2026-10-01", by: HR }] },
];

/** Each seeded case's status as seeded: the person was told of it
 * before the demo began, so it rings no bell until it changes. */
export const SEEDED_STATUS: Readonly<Record<string, CaseStatus>> =
  Object.fromEntries(SEED_CASES.map((c) => [c.id, c.status]));

/** The counter after the seed: the next case is WRN-2026-0003. */
export const SEED_NEXT = 3;
