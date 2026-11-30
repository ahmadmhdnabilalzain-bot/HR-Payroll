// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import {
  RESUME_INITIAL,
  reduceResume,
  type ResumeAction,
  type ResumeSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ResumeSlice {}
  interface ActionMap { resume: ResumeAction }
  interface SectionMap { resume: true }
}

const TYPES: Record<ResumeAction["type"], true> = {
  "resume-confirm": true, "resume-undo": true, "resume-policy": true };

/** Time, Leave: who is back from long leave. HR records, the General
 * manager reads. No count on the nav and no To-do row, so the default
 * story's counts are unchanged. */
const AREAS: readonly Area[] = [
  { id: "time.duty-resumption", section: "time", group: "leave",
    label: { en: "Back from long leave", ar: "العودة من إجازة طويلة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "resume" },
    keywords: "duty resumption return to work back from leave long " +
      "leave expected return not resumed rejoin rejoining" },
];

/**
 * Duty resumption after long leave (competitor gap 15): the expected
 * return date of each long leave, HR's record of the return, a red flag
 * when a person is not back, and an audit line for every action. Reads
 * the leave requests and the absence records; edits neither.
 */
export default defineModule({
  id: "resume",
  sections: ["resume"],
  slices: () => [
    slice<ResumeAction>({ id: "resume", initial: RESUME_INITIAL,
      types: TYPES, reduce: reduceResume }),
  ],
  areas: () => [{ group: "resume", areas: AREAS }],
  audit: () => [audit<ResumeAction>(TYPES, (a, c) => {
    const name = (id: string): string => c.d.employee(id).name.en;
    switch (a.type) {
      case "resume-confirm":
        return c.make("time.duty-resumed", "time", { kind: "employee",
          id: a.employeeId, label: name(a.employeeId),
          personId: a.employeeId }, `${c.who} recorded that ` +
          `${name(a.employeeId)} was back at work on ${a.on} after ` +
          "long leave.");
      case "resume-undo": {
        const m = c.s.resumes[a.key];
        const who = m === undefined ? "a person" : name(m.employeeId);
        return c.make("time.duty-resumed-undone", "time", m === undefined
          ? { kind: "setting", id: "resume", label: "Back from leave" }
          : { kind: "employee", id: m.employeeId, label: who,
            personId: m.employeeId },
        `${c.who} took back the return to work recorded for ${who}.`);
      }
      case "resume-policy":
        return c.make("setup.resume-policy", "setup", { kind: "setting",
          id: "resume-policy", label: "Long leave" }, `${c.who} saved ` +
          `version ${c.s.resumePolicy.length + 1} of the long leave ` +
          `setting: ${a.minDays} calendar days or more.`);
    }
  })],
});
