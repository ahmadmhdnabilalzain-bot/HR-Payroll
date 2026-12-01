import type { DirDraft } from "@payroll/engine";
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { runRef } from "./model";
import type { DirAction } from "./state";

/**
 * The audit line for a step of directory sync: who did what, which run
 * and what the preview counted. Never a salary, an amount or a
 * payslip: the trail is read by roles that may not see pay. Called with
 * the state from before, so the next run number is the one it takes.
 */
export function dirAudit(a: DirAction, c: AuditCtx): AuditAddition | null {
  const { make, who, s } = c;
  const e: DirDraft = a.event;
  const subject: AuditAddition["subject"] = { kind: "setting",
    id: "directory-sync", label: "Directory sync" };
  const ref = runRef(s.nextDir);
  const counts = (p: { create: number; update: number; disable: number;
    conflicts: number; flags: number }): string =>
    `${p.create} to create, ${p.update} to update, ${p.disable} to ` +
    `disable, ${p.conflicts} conflicts, ${p.flags} flags`;
  switch (e.kind) {
    case "setting": return make("setup.directory-sync-setting", "setup",
      subject, `${who} turned directory sync ${e.on ? "on" : "off"} ` +
        `(${e.connector}). The switch alone changes no record.`);
    case "mapping": return make("setup.directory-sync-mapping", "setup",
      subject, `${who} saved the attribute mapping, the group to seat ` +
        "map and the conflict rules.");
    case "prepare": return make("setup.directory-sync-prepare", "setup",
      subject, `${who} prepared run ${ref}` +
        `${e.dryRun ? " as a dry run (nothing will apply)" :
          " for IT sign-off"}: ${counts(e.plan.counts)}.`);
    case "signoff": return make("setup.directory-sync-signoff", "setup",
      subject, `${who} signed off run ${runRef(e.run)}.`);
    case "decline": return make("setup.directory-sync-decline", "setup",
      subject, `${who} declined run ${runRef(e.run)}. Nothing applied.`);
    case "apply": return make("setup.directory-sync-apply", "setup",
      subject, `${who} applied run ${runRef(e.run)}: ` +
        `${e.result.hr} HR fields, ${e.result.directory} directory ` +
        `fields, ${e.result.created} accounts created, ` +
        `${e.result.disabled} accounts disabled.`);
  }
}
