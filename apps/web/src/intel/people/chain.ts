import type { DemoData } from "../../demo/data/types";

/** The people above a person in the line, nearest first. */
export function chainOf(d: DemoData, id: string): string[] {
  const out: string[] = [];
  let at = d.people.person(id)?.approverId;
  while (at !== undefined && at !== "" && !out.includes(at) &&
    out.length < 8) {
    out.push(at);
    at = d.people.person(at)?.approverId;
  }
  return out;
}
