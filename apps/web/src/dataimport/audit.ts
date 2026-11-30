import { audit, type AuditDef } from "../kernel/define";
import type { DataImportAction } from "./state";

/**
 * One audit line per data import action. A line holds the batch number,
 * the kind of file and row counts: never an amount, a name, a reason
 * the person wrote, a file name, a hash or an account detail.
 */
const TYPES: Record<DataImportAction["type"], true> = { "di-dryrun": true,
  "di-commit": true, "di-rollback": true, "di-rollback-sign": true,
  "di-rollback-cancel": true, "di-settings": true };

const kindWord = (k: string): string => k === "people" ? "people file"
  : "opening balances file";

export const importAudit = (): AuditDef => audit<DataImportAction>(TYPES,
  (a, c) => {
    const sub = (no: number) => ({ kind: "import-batch",
      id: `batch-${no}`, label: `Import batch ${no}` });
    switch (a.type) {
      case "di-dryrun": return c.make("people.import-dry-run", "people",
        { kind: "import-run", id: `run-${c.s.diRunSeq + 1}`,
          label: "Import dry run" },
        `${c.who} ran a dry run of a ${kindWord(a.kind)}: ` +
        `${a.counts.new} new, ${a.counts.changed} changed, ` +
        `${a.counts.unchanged} unchanged, ${a.counts.rejected} rejected. ` +
        "Nothing was written.");
      case "di-commit": return c.make("people.import-committed",
        a.kind === "balances" ? "pay" : "people", sub(c.s.diSeq + 1),
        `${c.who} committed import batch ${c.s.diSeq + 1} ` +
        `(${kindWord(a.kind)}): ${a.counts.new} new, ` +
        `${a.counts.changed} changed.`);
      case "di-rollback": {
        const b = c.s.diBatches.find((x) => x.no === a.no);
        if (b === undefined) return null;
        return c.make("people.import-rollback-asked", "people", sub(a.no),
          c.s.diSettings.rollbackNeedsGm
            ? `${c.who} asked to roll back import batch ${a.no}; it waits ` +
              "for the General manager."
            : `${c.who} rolled back import batch ${a.no}. The batch and ` +
              "its history stay.");
      }
      case "di-rollback-sign": return c.make("people.import-rollback-signed",
        "people", sub(a.no), `${c.who} signed off the roll back of ` +
        `import batch ${a.no}.`);
      case "di-rollback-cancel": return c.make(
        "people.import-rollback-withdrawn", "people", sub(a.no),
        `${c.who} withdrew the roll back request on import batch ${a.no}.`);
      case "di-settings": return c.make("people.import-settings", "setup",
        { kind: "setting", id: "dataimport", label: "Import settings" },
        `${c.who} saved version ${c.s.diSettings.version + 1} of the data ` +
        "import settings.");
    }
  });
