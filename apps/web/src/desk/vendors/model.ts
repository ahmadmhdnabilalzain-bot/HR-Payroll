import { fils, type Fils } from "@payroll/engine";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { VENDOR_SHORT_DAYS, VENDORS, type Vendor } from "../data";
import { entriesOf, lastEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";

export { IDEA };

/** Money is involved, so HR and the General manager only. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export interface ShortDay {
  date: string;
  people: number;
  hours: number;
  /** Hours short of what the agreement says for the day. */
  short: number;
  /** True when a person recorded it on this page. */
  recorded: boolean;
}

export type Answer = "signed-off" | "declined";

export interface Standing {
  vendor: Vendor;
  /** The first day counted and the last (the demo's today). */
  from: string;
  to: string;
  days: number;
  contracted: number;
  checked: number;
  missed: number;
  /** In tenths of one in 100, rounded: 96.1 is 961. */
  coverageTenths: number;
  met: boolean;
  shortDays: ShortDay[];
  /** What the missed hours come to at the agreed rate. */
  proposal: Fils;
  /** The task booked for finance, or null: nothing proposed yet. */
  proposedTaskId: string | null;
  answer: Answer | null;
}

/** Working days from a first day to a last: not a weekend, not a
 * public holiday of the company's calendar. */
export function workingDays(c: DeskCtx, from: string, to: string)
  : string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDaysIso(d, 1)) {
    const dow = new Date(`${d}T00:00:00Z`).getUTCDay();
    if (dow !== 0 && dow !== 6 && c.d.people.holidayOn(d) === null) {
      out.push(d);
    }
  }
  return out;
}

export const percentWords = (tenths: number): string =>
  `${String(Math.floor(tenths / 10))}.${String(tenths % 10)}`;

/** The month so far, vendor by vendor: hours agreed, hours counted at
 * the door, and the gap. A day not listed as short counts as full. */
export function standings(c: DeskCtx, s: DeskSlice): Standing[] {
  const from = `${c.asOf.slice(0, 7)}-01`;
  const days = workingDays(c, from, c.asOf);
  const recorded = entriesOf(s, IDEA, "vendor-checkin");
  return VENDORS.map((vendor): Standing => {
    const per = vendor.people * vendor.hoursEach;
    const contracted = days.length * per;
    const shortDays: ShortDay[] = [];
    for (const date of days) {
      const mine = recorded.filter((e) => e.ref === vendor.id &&
        e.data["date"] === date).at(-1);
      const seed = VENDOR_SHORT_DAYS.find((x) => x.vendorId === vendor.id &&
        x.date === date);
      const people = mine !== undefined ? Number(mine.data["people"])
        : seed?.people ?? vendor.people;
      const hours = mine !== undefined ? Number(mine.data["hours"])
        : seed?.hours ?? per;
      if (hours < per) shortDays.push({ date, people, hours,
        short: per - hours, recorded: mine !== undefined });
    }
    const missed = shortDays.reduce((n, x) => n + x.short, 0);
    const checked = contracted - missed;
    const tenths = contracted === 0 ? 1000
      : Math.round(checked * 1000 / contracted);
    const asked = lastEntry(s, IDEA, "vendor-propose", vendor.id);
    const ans = lastEntry(s, IDEA, "vendor-answer", vendor.id);
    return { vendor, from, to: c.asOf, days: days.length, contracted,
      checked, missed, coverageTenths: tenths,
      met: tenths >= vendor.slaPercent * 10, shortDays,
      proposal: fils(BigInt(missed) * BigInt(vendor.rate)),
      proposedTaskId: asked === null ? null : String(asked.data["taskId"]),
      answer: ans === null || asked === null || ans.seq < asked.seq
        ? null : (ans.data["answer"] === "declined" ? "declined"
          : "signed-off") };
  });
}

/** What is proposed: below the agreed line, missed hours at the rate. */
export const owing = (x: Standing): boolean => !x.met && x.missed > 0;

export const totalProposed = (list: readonly Standing[]): Fils =>
  fils(list.filter(owing).reduce((n, x) => n + BigInt(x.proposal), 0n));

/** The person who gets the finance task: the finance department's
 * manager when the staff list has one, else the General manager. */
export function financeOf(c: DeskCtx, fallback: string): string {
  const own = c.staff.find((p) => /finance/i.test(p.department.en) &&
    /manager|head|director/i.test(p.role.en));
  return own?.id ?? fallback;
}

export const standingOf = (list: readonly Standing[], id: string)
  : Standing | undefined => list.find((x) => x.vendor.id === id);
