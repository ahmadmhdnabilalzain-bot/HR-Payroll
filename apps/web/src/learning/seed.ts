import type { Person } from "../demo/data/people-types";
import type { TrainingRecord } from "../demo/data/talent-types";
import { addDays } from "./dates";
import type { Cert, SeedEnrol } from "./types";

/**
 * The demo company's learning records, worked out the same way every
 * time from its people (no random source, no clock). The five courses
 * the Talent screens already know keep those records exactly (their
 * completions, bookings and to-dos); the other courses get a spread
 * chosen so every window of the expiring list has something in it.
 */
const TALENT_TO_COURSE: Readonly<Record<string, string>> = {
  "tr-induction": "c-induction", "tr-aml": "c-aml", "tr-data": "c-data",
  "tr-fire": "c-fire", "tr-lead": "c-lead" };

const proofOf = (courseId: string, personId: string): string =>
  `${courseId.slice(2)}-completion-${personId}.pdf`;

const done = (p: Person, courseId: string, on: string, score: number | null)
  : SeedEnrol => ({ personId: p.id, courseId, assignedOn: addDays(on, -21),
  dueOn: addDays(on, -7), state: "completed", completedOn: on, score,
  proof: proofOf(courseId, p.id), confirmedBy: p.approverId });

const open = (p: Person, courseId: string, assignedOn: string,
  dueOn: string): SeedEnrol => ({ personId: p.id, courseId, assignedOn,
  dueOn, state: "assigned", completedOn: null, score: null, proof: null,
  confirmedBy: null });

const review = (p: Person, courseId: string, on: string, score: number)
  : SeedEnrol => ({ ...open(p, courseId, addDays(on, -30), on),
  state: "review", completedOn: on, score, proof: proofOf(courseId, p.id) });

/** From the talent records: done keeps its day, the rest stay open. */
function fromTalent(records: readonly TrainingRecord[],
  byId: Map<string, Person>, asOf: string): SeedEnrol[] {
  const out: SeedEnrol[] = [];
  for (const r of records) {
    const courseId = TALENT_TO_COURSE[r.courseId];
    const p = byId.get(r.employeeId);
    if (courseId === undefined || p === undefined) continue;
    if (r.status === "done" && r.completedOn !== null) {
      out.push(done(p, courseId, r.completedOn.iso,
        courseId === "c-aml" || courseId === "c-data"
          ? 84 + (out.length * 3) % 15 : null));
    } else {
      const due = r.sessionOn?.iso ?? r.dueOn?.iso ?? addDays(asOf, 30);
      out.push(open(p, courseId, addDays(asOf, -30), due));
    }
  }
  return out;
}

/** The new mandatory courses and the optional ones, by position. */
function spread(staff: readonly Person[], asOf: string): SeedEnrol[] {
  const out: SeedEnrol[] = [];
  const regulated = new Set(["Compliance", "Credit and risk", "Operations",
    "Finance", "Corporate banking"]);
  staff.forEach((p, i) => {
    const late = i % 9 === 4;
    // Cyber awareness: a year's validity, expiry spread from -15 to +94.
    const left = (i * 7) % 110 - 15;
    out.push(late ? open(p, "c-cyber", addDays(asOf, -60),
      addDays(asOf, -9)) : done(p, "c-cyber", addDays(asOf, left - 365),
      75 + (i * 3) % 24));
    // Code of conduct: two years' validity, mostly well in date.
    out.push(i % 11 === 5 ? open(p, "c-conduct", addDays(asOf, -50),
      addDays(asOf, -12)) : i % 7 === 3 ? open(p, "c-conduct",
      addDays(asOf, -10), addDays(asOf, 14)) : done(p, "c-conduct",
      addDays(asOf, -(200 + (i * 13) % 400)), 80 + (i * 3) % 20));
    if (regulated.has(p.department.en)) {
      const gap = 10 + (i * 11) % 90;
      out.push(i % 8 === 2 ? review(p, "c-sanctions", addDays(asOf, -2),
        86 + i % 10) : done(p, "c-sanctions", addDays(asOf, gap - 365),
        82 + (i * 5) % 18));
    }
    if (p.department.en === "Retail and branches") {
      out.push(i % 3 === 0 ? done(p, "c-service", addDays(asOf, -120),
        74 + i % 20) : open(p, "c-service", addDays(asOf, -20),
        addDays(asOf, 40)));
    }
    if (p.department.en === "Credit and risk") {
      out.push(done(p, "c-credit", addDays(asOf, -300), 77 + i % 20));
    }
    if (i % 6 === 1) {
      out.push(open(p, "c-sheets", addDays(asOf, -14), addDays(asOf, 60)));
    }
  });
  return out;
}

export function seedEnrols(people: readonly Person[],
  records: readonly TrainingRecord[], asOf: string): SeedEnrol[] {
  const staff = people.filter((p) => p.status !== "left")
    .sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(staff.map((p) => [p.id, p]));
  return [...fromTalent(records, byId, asOf), ...spread(staff, asOf)]
    .filter((e, i, all) => all.findIndex((x) => x.personId === e.personId
      && x.courseId === e.courseId) === i);
}

const cert = (n: number, personId: string, courseId: string | null,
  title: string, issuedOn: string, expiresOn: string | null,
  by: string): Cert => ({ id: `cert-seed-${n}`, personId, courseId, title,
  issuedOn, expiresOn, fileName: `${title.toLowerCase().replace(/\W+/g,
    "-")}-${personId}.pdf`, uploadedBy: by, uploadedOn: issuedOn });

/** Certificates already on file (first aid, driving, a banking exam). */
export function seedCerts(people: readonly Person[], asOf: string,
  hr: string): Cert[] {
  const has = (id: string): boolean => people.some((p) => p.id === id);
  const all = [
    cert(1, "emp-004", "c-firstaid", "First aid basics",
      addDays(asOf, -700), addDays(asOf, 395), hr),
    cert(2, "emp-003", "c-firstaid", "First aid basics",
      addDays(asOf, -1000), addDays(asOf, 95), hr),
    cert(3, "emp-016", "c-firstaid", "First aid basics",
      addDays(asOf, -1060), addDays(asOf, 35), hr),
    cert(4, "emp-026", null, "Certified accountant, annual practice card",
      addDays(asOf, -300), addDays(asOf, 65), hr),
    cert(5, "emp-021", null, "Credit analysis diploma",
      addDays(asOf, -900), null, hr),
    cert(6, "emp-017", null, "Defensive driving, company vehicles",
      addDays(asOf, -340), addDays(asOf, 25), hr),
  ];
  return all.filter((c) => has(c.personId));
}
