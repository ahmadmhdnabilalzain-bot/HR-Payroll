// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { mayView, seatOfState } from "./access";
import { lowList, type LowRow } from "./reorder";
import { SEED_ITEMS } from "./seed";
import { world, type ValueRow } from "./world";

/**
 * What is low, and the bell and To-do rows that follow. One selector
 * read by the navigation count, the To-do and the bell, so the three
 * agree. It is this module's own number: a low item is something to
 * reorder, never a decision in the approvals inbox, so "Waiting for a
 * decision" does not move. Three seeded items are low from the start:
 * they show on the Low page and in the navigation count, but they raise
 * no To-do or bell row until someone moves the item, so Home's counts
 * are as they were. Titles and links hold the item's name and counts,
 * never a cost or a value.
 */
export function lowItems(s: DemoState, asOf: string): ValueRow[] {
  return lowOf(s, asOf).map((r) => r.row);
}

/** The same rows with free, incoming and the suggestion (the port's
 * incoming lines count, so this agrees with the Low page). */
function lowOf(s: DemoState, asOf: string): LowRow[] {
  if (!mayView(seatOfState(s))) return [];
  return lowList(s, world(s.stock), asOf);
}

/** A low item the story has not touched yet (seeded, no movement made)
 * stays off Home's To-do and bell. */
const quiet = (s: DemoState, itemId: string): boolean =>
  SEED_ITEMS.some((i) => i.id === itemId) &&
  !s.stock.moves.some((m) => m.itemId === itemId);

const LOW = (): string => hrefOf("stock", "low");
const IN = (id: string): string => hrefOf("stock", "movements", "new", id);

export function stockTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  return lowOf(s, today).filter((x) => !quiet(s, x.row.item.id))
    .map(({ row: r, suggest }) => sessionTask(me,
    `stk-low-task:${r.item.id}:${me}`, `Reorder: ${r.item.name}`,
    `${r.qty} on hand, reorder level ${r.item.reorder}. Suggested order: ` +
    `${suggest}.`, today, IN(r.item.id), {
      title: `أعد الطلب: ${r.item.nameAr === "" ? r.item.name
        : r.item.nameAr}`,
      text: `المتوفر ${r.qty}، حد إعادة الطلب ${r.item.reorder}. ` +
        `الكمية المقترحة: ${suggest}.` }));
}

export function stockNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  return lowItems(s, today).filter((r) => !quiet(s, r.item.id))
    .map((r) => sessionNote(me,
    `stk-low-note:${r.item.id}:${me}`, today, "Stock is low",
    `${r.item.name}: ${r.qty} on hand, reorder level ${r.item.reorder}. ` +
    "Open Low stock.", LOW(), { title: "المخزون منخفض",
      text: `${r.item.nameAr === "" ? r.item.name : r.item.nameAr}: ` +
        `المتوفر ${r.qty}، حد إعادة الطلب ${r.item.reorder}.` }));
}
