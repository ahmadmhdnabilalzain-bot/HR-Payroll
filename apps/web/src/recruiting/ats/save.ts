import type { Fils } from "@payroll/engine";
import type { RecOp } from "../../demo/recruiting-state";
import type { EduLevel } from "../cv/types";

/**
 * Saving the CV reader's result as a candidate: the form's check and
 * the two log steps it makes. Pure, so the test runs it without a
 * screen. The candidate gets the id `rcand-<seq>` of its own entry; the
 * CV fields follow as the next entry and name that id.
 */

export interface SaveForm {
  name: string;
  email: string;
  phone: string;
  /** Typed digits. */
  years: string;
  skills: string[];
  education: EduLevel;
  /** Monthly basic they asked, AED, as typed. */
  ask: string;
  source: string;
  nationality: string;
}

/** True when the form may not be saved yet. */
export function saveProblem(f: SaveForm): boolean {
  const years = Number(f.years);
  return f.name.trim().length < 2 || f.years.trim() === "" ||
    !Number.isInteger(years) || years < 0 || years > 50 ||
    !(Number(f.ask) > 0);
}

export function saveOps(f: SaveForm, reqKey: string, seq: number,
  ask: Fils): { op: RecOp }[] {
  const name = f.name.trim();
  return [
    { op: { kind: "cand-add", reqKey, name, nationality: f.nationality,
      email: f.email.trim(), phone: f.phone.trim(), source: f.source,
      cvFile: `CV ${name.replace(/\s+/g, "_")}.txt`, expectation: ask,
      note: "Added from the CV reader; fields read by fixed rules and " +
        "checked by a person.", referrerId: null } },
    { op: { kind: "cv-fields", candId: `rcand-${seq}`,
      years: Number(f.years), skills: [...f.skills],
      education: f.education } },
  ];
}
