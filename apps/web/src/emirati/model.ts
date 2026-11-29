import type { EmiratiGroup, PersonFacts, Tri } from "@payroll/engine";
import type { WfPerson } from "../demo/data/intel-workforce-types";
import { GCC_CODES } from "./data";
import {
  EMPTY_NAFIS,
  type EmiratiState,
  type NafisRecord,
} from "./state";

/**
 * A person's Emirati record as the screens read it: the values worked
 * out from the workforce seed (read only), then the signed-off changes
 * on top. Pure: no React, no clock.
 */

export interface PersonRec {
  id: string;
  name: string;
  number: string;
  nationality: string;
  group: EmiratiGroup;
  /** Country code for a GCC national, else null. */
  gccCountry: string | null;
  skilled: boolean | null;
  skilledReason: string;
  /** True when the reason is the demo rule, not HR's words. */
  skilledSeeded: boolean;
  permit: Tri;
  wps: Tri;
  pension: Tri;
  joinedOn: string;
  basicFils: bigint;
  totalFils: bigint;
  site: string;
  note: string;
  nafis: NafisRecord;
  /** The record has a signed-off change on top of the seed. */
  edited: boolean;
}

export function groupOf(nationality: string): EmiratiGroup {
  if (nationality === "AE") return "emirati";
  return GCC_CODES.includes(nationality) ? "gcc" : "other";
}

/** The emirate a site is in, when its own key says so. */
export function seedEmirate(site: string): string | null {
  if (site.includes("abu-dhabi") || site.includes("al-ain")) return "AD";
  if (site.includes("dubai")) return "DU";
  if (site.includes("sharjah")) return "SH";
  return null;
}

/** The emirate for a site: HR's entry, else the site key's own word. */
export function emirateOf(e: EmiratiState, site: string): string | null {
  return e.company.emirates[site] ?? seedEmirate(site);
}

export function recordsOf(people: readonly WfPerson[], e: EmiratiState):
  PersonRec[] {
  return people.map((p) => {
    const over = e.applied[p.id] ?? {};
    const group = over.group ?? groupOf(p.nationality);
    return { id: p.id, name: p.name, number: p.number,
      nationality: p.nationality, group,
      gccCountry: group === "gcc" ? p.nationality : null,
      skilled: over.skilled === undefined ? p.skilled : over.skilled,
      skilledReason: over.skilledReason ?? "",
      skilledSeeded: over.skilledReason === undefined,
      permit: over.permit ?? "unknown", wps: over.wps ?? "unknown",
      pension: over.pension ?? "unknown", joinedOn: p.joiningDate,
      basicFils: p.basicMonthly, totalFils: p.monthlyWage,
      site: p.location, note: e.notes[p.id] ?? "",
      nafis: e.nafis[p.id] ?? EMPTY_NAFIS,
      edited: e.applied[p.id] !== undefined };
  });
}

/** The engine's view of a person: only what the rules read. */
export function factsOf(recs: readonly PersonRec[], day: string):
  PersonFacts[] {
  return recs.filter((r) => r.joinedOn <= day).map((r) => ({ id: r.id,
    group: r.group, skilled: r.skilled, basicFils: r.basicFils,
    totalFils: r.totalFils, permit: r.permit, wps: r.wps,
    pension: r.pension, joinedOn: r.joinedOn }));
}

/** Sites of the company, in the order the people list them. */
export function sitesOf(people: readonly WfPerson[]):
  { key: string; text: string; count: number }[] {
  const out = new Map<string, { key: string; text: string;
    count: number }>();
  for (const p of people) {
    const cur = out.get(p.location);
    out.set(p.location, { key: p.location, text: p.locationText,
      count: (cur?.count ?? 0) + 1 });
  }
  return [...out.values()];
}
