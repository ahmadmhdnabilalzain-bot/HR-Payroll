// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionTask } from "../home/inbox/session-rows";
import type { TaskRow } from "../kernel/define";
import { createT } from "../i18n/t";
import { ownDoc, waitingForMe } from "./access";

/**
 * The leaver's To-do row: a settlement document waits for their
 * signature. Nothing exists until HR issues one, so the untouched demo
 * has no row here. The title and link hold no amount and no name.
 */
export function exitDocTasks(d: DemoData, s: DemoState, me: string):
  TaskRow[] {
  const doc = ownDoc(d, s);
  if (doc === null || !waitingForMe(d, s)) return [];
  const en = createT("en");
  const ar = createT("ar");
  return [sessionTask(me, `sd-task:${doc.id}`, en("exitdoc.taskTitle"),
    en("exitdoc.taskText"), doc.issuedOn.slice(0, 10), hrefOf("exitdoc"),
    { title: ar("exitdoc.taskTitle"), text: ar("exitdoc.taskText") })];
}
