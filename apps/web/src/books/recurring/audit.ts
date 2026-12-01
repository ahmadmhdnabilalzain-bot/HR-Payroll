import type { AuditAddition } from "../../demo/audit-state";
import type { Make } from "../../kernel/define";
import type { RecurringEvent } from "./events";

/**
 * The audit line for a recurring journal step: who did what to which
 * template and period. Never an amount (the trail is read by roles that
 * may not see pay). The journal a run makes has its own ledger line.
 */
export function recurringAudit(e: RecurringEvent, make: Make,
  who: string): AuditAddition | null {
  const id = e.kind === "recurring-save" ? e.template.id : e.templateId;
  const line = (action: string, label: string, text: string)
    : AuditAddition => make(`pay.books-recurring-${action}`, "pay",
    { kind: "ledger", id, label }, `${who} ${text}`);
  switch (e.kind) {
    case "recurring-save": return line("saved", e.template.name,
      "saved a recurring journal template; each run is a manual journal " +
        "that waits for a second person to sign it off.");
    case "recurring-pause": return line("paused", "Recurring journal",
      "paused a recurring journal; it makes no journal until resumed.");
    case "recurring-resume": return line("resumed", "Recurring journal",
      "resumed a recurring journal.");
    case "recurring-end": return line("ended", "Recurring journal",
      "ended a recurring journal; it makes no more journals.");
    case "recurring-reverse": return line("reversed", "Recurring journal",
      `reversed the run for ${e.period}; a reversing manual journal was ` +
        "prepared and waits for a second person to sign it off.");
    case "recurring-run": return line("run", "Recurring journal",
      `ran the recurring journal for ${e.period}; a manual journal was ` +
        "prepared and waits for a second person to sign it off.");
  }
}
