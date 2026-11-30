import type { AuditDef } from "../kernel/define";
import { audit } from "../kernel/define";
import { KIND_WORD } from "./rules";
import type { AbsenceAction } from "./state";

/**
 * One audit line per absence action (24bb). Lines name the person, the
 * type and the day count; never the HR reason text, an amount or the
 * name of a medical file: the trail is read by roles that may not read
 * the document (the IT manager). The file itself is on the leave record
 * and the person's papers.
 */
type Handled = AbsenceAction["type"];
const TYPES: Record<Handled, true> = { "absence-record": true,
  "absence-void": true,
  "absence-justify": true, "absence-proof": true, "absence-keep-open": true,
  "absence-policy": true, "absence-settings": true, "absence-call": true };

export const absenceAudit = (): AuditDef => audit<AbsenceAction>(TYPES,
  (a, c) => {
    const name = (id: string): string => c.d.employee(id).name.en;
    const emp = (id: string) => ({ kind: "employee", id,
      label: name(id), personId: id });
    switch (a.type) {
      case "absence-record": {
        const x = a.draft;
        const what = KIND_WORD[x.kind].toLowerCase();
        const proof = x.proofNeeded ? "; proof awaited" : "";
        return c.make("time.absence-recorded", "time", emp(x.employeeId),
          `${c.who} recorded ${x.days} ${x.days === 1 ? "day" : "days"} ` +
          `of ${what} for ${name(x.employeeId)}${proof}.`);
      }
      case "absence-void": {
        const r = c.s.absences.find((x) => x.id === a.id);
        return r === undefined ? null : c.make("time.absence-voided",
          "time", emp(r.employeeId), `${c.who} took back the absence ` +
          `record of ${name(r.employeeId)}. It stays in the history.`);
      }
      case "absence-justify": {
        const r = c.s.absences.find((x) => x.id === a.id);
        return r === undefined ? null : c.make("time.absence-justified",
          "time", emp(r.employeeId), `${c.who} recorded a justification ` +
          `for the absence of ${name(r.employeeId)}; it is now ` +
          `${KIND_WORD[a.kind].toLowerCase()}.`);
      }
      case "absence-proof": {
        const r = c.s.absences.find((x) => x.id === a.id);
        if (r === undefined) return null;
        const by = a.proof.onBehalfOf === null ? "received"
          : `added on behalf of ${name(r.employeeId)}`;
        return c.make("time.absence-proof", "time", emp(r.employeeId),
          `Proof ${by} for the absence record of ${name(r.employeeId)} ` +
          `on ${a.proof.receivedOn} (one file, ` +
          `${Math.max(1, Math.round(a.proof.bytes / 1024))} KB).`);
      }
      case "absence-keep-open": return c.make("time.absence-kept-open",
        "time", emp(a.employeeId), `${c.who} kept the unexplained ` +
        `absence of ${name(a.employeeId)} open.`);
      case "absence-policy": return c.make("time.leave-policy",
        "setup", { kind: "setting", id: "leave-policy",
          label: "Leave policy" }, `${c.who} saved version ` +
        `${c.s.absencePolicy.length + 1} of the company's leave policy.`);
      case "absence-settings":
        if ("bradfordOn" in a.settings || "bradfordBands" in a.settings) {
          return c.make("time.bradford-settings", "setup", { kind:
            "setting", id: "bradford", label: "Bradford score" },
          `${c.who} changed the Bradford score setting or its trigger ` +
          "bands. It is a flag only and changes no pay.");
        }
        return c.make("time.absence-settings",
          "setup", { kind: "setting", id: "absence", label: "Absence " +
            "and calls" }, `${c.who} changed the absence cut-off or the ` +
          "calls setting.");
      case "absence-call": return c.make("time.call-started", "people",
        emp(a.call.withId), `${c.who} started a call with ` +
        `${name(a.call.withId)}.`);
    }
  });
