import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { viewsOf, type ViewsAction } from "./views";

/**
 * The audit line for a saved-view step: who saved, renamed, shared or
 * deleted which view. Names and pages only, never a figure. Called with
 * the state from before the action.
 */
export function viewsAudit(a: ViewsAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  const e = a.event;
  const views = viewsOf(c.s.insViews);
  const old = e.kind === "save" ? undefined
    : views.find((v) => v.seq === e.ref);
  const label = e.kind === "save" ? e.name.trim() : old?.name ?? "";
  const subject = (id: string): AuditAddition["subject"] =>
    ({ kind: "insights", id, label: "Saved view" });
  switch (e.kind) {
    case "save": return make("setup.insights-view-saved", "setup",
      subject(e.page),
      `${who} saved the view "${label}" of ${e.page}.`);
    case "rename": return make("setup.insights-view-renamed", "setup",
      subject(old?.page ?? "view"),
      `${who} renamed the saved view "${label}" to "${e.name.trim()}".`);
    case "share": return make("setup.insights-view-shared", "setup",
      subject(old?.page ?? "view"),
      `${who} ${old?.shared === true ? "stopped sharing"
        : "shared"} the saved view "${label}".`);
    case "delete": return make("setup.insights-view-deleted", "setup",
      subject(old?.page ?? "view"),
      `${who} deleted the saved view "${label}".`);
  }
}
