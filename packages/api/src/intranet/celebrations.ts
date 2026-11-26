import type { Celebration, IntranetSettings } from "@payroll/contract";

export interface CelebrationPerson {
  employeeId: string;
  fullName: string;
  joiningDate: string;
  birthday: { month: number; day: number } | null;
  showBirthday: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Month and day in `year`; 29 February falls on 28 February. */
function onYear(year: number, month: number, day: number): string {
  const d = month === 2 && day === 29 && !leap(year) ? 28 : day;
  return `${year}-${pad(month)}-${pad(d)}`;
}

function years(from: string, to: string): number[] {
  const out: number[] = [];
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    out.push(y);
  }
  return out;
}

function anniversaries(p: CelebrationPerson, r: { from: string;
  to: string }): Celebration[] {
  const [jy, jm, jd] = p.joiningDate.split("-").map(Number) as
    [number, number, number];
  return years(r.from, r.to).map((y) => ({ y, date: onYear(y, jm, jd) }))
    .filter(({ y, date }) => y - jy >= 1 && date >= r.from && date <= r.to)
    .map(({ y, date }) => ({ kind: "anniversary" as const,
      employeeId: p.employeeId, fullName: p.fullName, date, years: y - jy }));
}

function birthdays(p: CelebrationPerson, r: { from: string; to: string })
  : Celebration[] {
  const b = p.birthday;
  if (b === null || !p.showBirthday) return [];
  return years(r.from, r.to).map((y) => onYear(y, b.month, b.day))
    .filter((date) => date >= r.from && date <= r.to)
    .map((date) => ({ kind: "birthday" as const, employeeId: p.employeeId,
      fullName: p.fullName, date, years: null }));
}

/**
 * Pure: work anniversaries (one year or more) and opted-in birthdays
 * (day and month only, Ruling 33) in the range, by date then name.
 */
export function celebrationsBetween(people: CelebrationPerson[],
  range: { from: string; to: string },
  s: Pick<IntranetSettings, "showAnniversaries" | "showBirthdays">)
  : Celebration[] {
  const out = people.flatMap((p) => [
    ...(s.showAnniversaries ? anniversaries(p, range) : []),
    ...(s.showBirthdays ? birthdays(p, range) : [])]);
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1
    : a.fullName < b.fullName ? -1 : a.fullName > b.fullName ? 1 : 0);
}
