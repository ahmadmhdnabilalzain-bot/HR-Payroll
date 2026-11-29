// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionTask } from "../home/inbox/session-rows";
import type { TaskRow } from "../kernel/define";
import { moduleOn } from "../intel/workforce/flags";
import { changesOf } from "./changes";
import { sayIn } from "./words";

const nameOf = (d: DemoData, id: string, ar: boolean): string => {
  const p = d.people.person(id);
  return (ar ? p?.name.ar : p?.name.en) ?? id;
};

const KIND = { revision: "ch.revision", move: "ch.move",
  end: "ch.end" } as const;

/**
 * To-do rows for HR: tell Nafis about a contract or pay change of an
 * Emirati employee (Art 5(6)), until it is marked as reported. Nothing
 * appears until such a change is made in the demo, and nothing here is
 * an approval, so "Waiting for a decision" never moves.
 */
export function emiratiTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "hr" || !moduleOn("intel.emiratisation")) return [];
  const me = personFor(d, s.role);
  const en = sayIn("en");
  const ar = sayIn("ar");
  return changesOf(d, s)
    .filter((c) => s.emirati.reported[c.key] === undefined)
    .map((c) => {
      const kind = en(KIND[c.kind]);
      const name = nameOf(d, c.employeeId, false);
      return sessionTask(me, `emirati-report:${c.key}`,
        en("td.title", { kind, name }), en("td.detail", { name }), c.on,
        hrefOf("intel", "nafis"), { title: ar("td.title", {
          kind: ar(KIND[c.kind]), name: nameOf(d, c.employeeId, true) }),
        text: ar("td.detail", { name: nameOf(d, c.employeeId, true) }) });
    });
}
