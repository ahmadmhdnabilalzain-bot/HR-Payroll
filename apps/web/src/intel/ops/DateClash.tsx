import { checkClash, type ClashKind } from "./clash";
import { enabled } from "./ops-modules";
import { clashRulesOf } from "./source";
import { ClashNotes, useLiteOps } from "./ui";

/**
 * The calendar check as a small block under any date a person picks (a
 * task deadline, a shift, a drill). It shows nothing when the module is
 * off, when no date is picked, or when nothing in the company's own
 * calendar clashes. Other modules put it beside their date field.
 */
export function DateClash(p: { date: string; kind: ClashKind;
  start?: string; end?: string; who?: readonly string[] }) {
  const c = useLiteOps();
  if (!enabled(c.set, "clash") || p.date === "") return null;
  const warnings = checkClash({ date: p.date, kind: p.kind,
    start: p.start, end: p.end, who: p.who }, clashRulesOf(c));
  return <ClashNotes warnings={warnings} name={c.name} />;
}
