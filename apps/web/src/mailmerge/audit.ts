import { audit, type AuditDef } from "../kernel/define";
import { batchId, templateId, type MailMergeAction } from "./state";

/**
 * One audit line per mail-merge action. A batch writes one line (how
 * many letters, how many could not be made); each letter also writes
 * its own "request sent" line through the request store. A line holds
 * the template name and counts, never a person's name or a pay figure.
 */
const TYPES: Record<MailMergeAction["type"], true> = {
  "mm-template-save": true, "mm-batch": true };

const VERB = { created: "created", edited: "edited",
  cloned: "cloned from the library" } as const;

export const mailMergeAudit = (): AuditDef => audit<MailMergeAction>(TYPES,
  (a, c) => {
    if (a.type === "mm-template-save") {
      const t = a.template;
      const id = t.id === "" ? templateId(c.s.mmSeq) : t.id;
      return c.make("people.merge-template-saved", "people",
        { kind: "template", id, label: t.name },
        `${c.who} ${VERB[a.what]} the letter template ${t.name}.`);
    }
    const b = a.batch;
    const made = b.rows.filter((r) => r.askId !== null).length;
    const failed = b.rows.length - made;
    return c.make("people.merge-batch", "people",
      { kind: "merge-batch", id: batchId(c.s.mmSeq),
        label: b.templateName },
      `${c.who} made ${made} letter${made === 1 ? "" : "s"} from ` +
      `${b.templateName} in one batch; ${failed} could not be made.`);
  });
