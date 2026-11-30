// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import { peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import { itemHref } from "../item/href";
import type { NoteRow, TaskRow } from "../kernel/define";
import { createT } from "../i18n/t";
import { mayAct, waitsForHr, waitsForPerson } from "./model";
import { SEEDED_STATUS } from "./seed";
import { sickT } from "./sickWords";
import { allSuggestions } from "./suggest";
import type { WarnCase } from "./state";

/**
 * What warnings add to the To do list and the bell. Session records
 * only: a case HR booked, a statement waiting, a grievance waiting. The
 * attendance suggestions add To do rows for HR only after HR has turned
 * a rule on (they are all off in a fresh demo) and the Time data has
 * loaded, so the untouched story's Home does not change. Rows never name
 * the kind of breach, a rung or a reason: Home is read in more places
 * than the case is. HR reads the person's name; the bell for the person
 * says only that a letter needs their reply.
 */
const en = createT("en");
const ar = createT("ar");
const nameOf = (d: DemoData, id: string, lang: "en" | "ar"): string =>
  d.people.person(id)?.name[lang] ?? id;

const caseHref = (k: WarnCase): string => itemHref("warning", k.id);

export function warnTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "hr" && s.role !== "gm") return [];
  const me = personFor(d, s.role);
  const out: TaskRow[] = [];
  for (const k of s.warnCases) {
    if (!waitsForHr(k) || !mayAct(d, s, k.employeeId)) continue;
    const grief = k.status === "issued";
    const n = (l: "en" | "ar"): string => nameOf(d, k.employeeId, l);
    if (k.sick !== undefined && !grief) {
      out.push(sessionTask(me, `warn:${k.id}:b`,
        sickT("en")("taskBooked", { name: n("en"), ref: k.reference }),
        sickT("en")("taskDetail"), k.bookedOn, caseHref(k),
        { title: sickT("ar")("taskBooked", { name: n("ar"),
          ref: k.reference }), text: sickT("ar")("taskDetail") }));
      continue;
    }
    out.push(sessionTask(me, `warn:${k.id}:${grief ? "g" : "b"}`,
      en(grief ? "warnings.taskGrievance" : "warnings.taskBooked",
        { name: n("en"), ref: k.reference }),
      en("warnings.taskDetail"), k.bookedOn, caseHref(k),
      { title: ar(grief ? "warnings.taskGrievance" : "warnings.taskBooked",
        { name: n("ar"), ref: k.reference }),
      text: ar("warnings.taskDetail") }));
  }
  const set = s.warnSettings;
  if (s.role === "hr" && set.rules.some((r) => r.enabled)) {
    for (const g of allSuggestions(d, s, peekTime())) {
      if (g.employeeId === me) continue;
      out.push(sessionTask(me, `warn-suggest:${g.id}`,
        en("warnings.taskSuggest", { name: nameOf(d, g.employeeId,
          "en") }), en("warnings.taskSuggestDetail"), g.lastDate,
        itemHref("warning", g.id),
        { title: ar("warnings.taskSuggest", { name: nameOf(d,
          g.employeeId, "ar") }), text: ar("warnings.taskSuggestDetail") }));
    }
  }
  return out;
}

export function warnNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  for (const k of s.warnCases) {
    // A seeded case was told to the person before the demo began: it
    // rings only once it changes in the session.
    if (k.employeeId === me && k.status !== "declined" &&
      SEEDED_STATUS[k.id] !== k.status) {
      const href = `#/warnings/${k.id}`;
      const seen = k.status === "booked" ? "booked"
        : k.status === "issued" ? "issued" : "revoked";
      if (k.sick !== undefined) {
        const key = seen === "booked" ? "noteBooked" : seen === "issued"
          ? "noteIssued" : "noteRevoked";
        const body = seen === "booked" ? "noteBookedBody"
          : seen === "issued" ? "noteIssuedBody" : "noteRevokedBody";
        out.push(sessionNote(me, `warn-me:${k.id}:${seen}`,
          k.status === "issued" ? k.issuedOn ?? k.bookedOn : k.bookedOn,
          sickT("en")(key), sickT("en")(body), href,
          { title: sickT("ar")(key), text: sickT("ar")(body) }));
        continue;
      }
      out.push(sessionNote(me, `warn-me:${k.id}:${seen}`,
        k.status === "issued" ? k.issuedOn ?? k.bookedOn : k.bookedOn,
        en(`warnings.note_${seen}`), en(`warnings.noteBody_${seen}`),
        href, { title: ar(`warnings.note_${seen}`),
          text: ar(`warnings.noteBody_${seen}`) }));
    }
    if (k.grievance !== null && k.outcome === null &&
      mayAct(d, s, k.employeeId)) {
      out.push(sessionNote(me, `warn-grief:${k.id}`, k.grievance.on,
        en("warnings.noteGrievance", { ref: k.reference }),
        en("warnings.noteGrievanceBody"), caseHref(k),
        { title: ar("warnings.noteGrievance", { ref: k.reference }),
          text: ar("warnings.noteGrievanceBody") }));
    }
  }
  return out;
}

/** HR's count on the area: cases that wait (session-made only). */
export const warnWaiting = (d: DemoData, s: DemoState): number => {
  if (s.role !== "hr" && s.role !== "gm") {
    return s.warnCases.filter((k) => k.employeeId === personFor(d, s.role) &&
      waitsForPerson(k)).length;
  }
  return s.warnCases.filter((k) => waitsForHr(k) &&
    mayAct(d, s, k.employeeId)).length;
};
