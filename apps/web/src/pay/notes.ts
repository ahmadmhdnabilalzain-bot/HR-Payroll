// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote } from "../home/inbox/session-rows";
import type { NoteRow } from "../kernel/define";
import type { PayRequestKind } from "./pay-state";

/**
 * Bell rows for pay requests sent in the demo (a correction, a loan or
 * advance, a pay change, a settlement): the person who decides hears of
 * it, the person who sent it hears the answer. Titles name the kind and
 * the person, never an amount (Hide amounts masks the body only, and
 * the amount stays on the request page). Only the maker and the
 * checker get a row, so IT never sees pay through the bell.
 */
const KIND: Record<PayRequestKind, [string, string, string]> = {
  correction: ["pay correction", "تصحيح راتب", "corrections"],
  loan: ["loan", "سلفة", "loans"],
  advance: ["salary advance", "سلفة راتب", "loans"],
  revision: ["pay change", "تغيير راتب", "revisions"],
  settlement: ["final settlement", "تسوية نهائية", "settlements"],
};

export function payNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  const nameOf = (id: string): string => d.people.person(id)?.name.en ?? id;
  for (const r of s.payRequests) {
    if (r.withdrawn) continue;
    const [en, ar, page] = KIND[r.kind];
    const href = hrefOf("pay-run", page);
    const v = s.decided[r.approvalId];
    if (r.checkerId === me && r.makerId !== me && v === undefined) {
      out.push(sessionNote(me, `pay-ask:${r.id}:${me}`, r.requestedOn,
        `${nameOf(r.makerId)} sent a ${en} for ${nameOf(r.employeeId)}`,
        "Open it to sign off or decline.", href,
        { title: `${nameOf(r.makerId)} أرسل ${ar} لـ ${
          nameOf(r.employeeId)}`, text: "افتحه للتوقيع أو الرفض." }));
    }
    if (r.makerId === me && v !== undefined) {
      const yes = v === "approve";
      out.push(sessionNote(me, `pay-done:${r.id}:${me}:${v}`,
        d.people.asOf, yes ? `Your ${en} was signed off`
          : `Your ${en} was declined`,
        `${nameOf(r.employeeId)}, by ${nameOf(r.checkerId)}.`, href,
        { title: yes ? `تم التوقيع على ${ar}` : `تم رفض ${ar}`,
          text: `${nameOf(r.employeeId)}، من ${nameOf(r.checkerId)}.` },
        "info"));
    }
  }
  return out;
}
