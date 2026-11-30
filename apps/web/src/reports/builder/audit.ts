import type { AuditAddition } from "../../demo/audit-state";
import type { DemoState } from "../../demo/state";
import type { Make } from "../../kernel/define";
import type { BuilderAction } from "./types";

const SUBJECT = (id: string, label: string): AuditAddition["subject"] =>
  ({ kind: "report-builder", id, label });

/**
 * The audit line for every builder action: who did what, never a
 * figure and never a person's pay. The trail is append only, and so is
 * the builder's log: a removal or a revoke is its own line.
 */
export function builderAudit(a: BuilderAction, s: DemoState, make: Make,
  who: string): AuditAddition | null {
  const line = (action: string, id: string, label: string, text: string)
    : AuditAddition => make(`reports.builder-${action}`, "setup",
    SUBJECT(id, label), `${who} ${text}`);
  const r = s.rbuilder;
  switch (a.type) {
    case "rb-set": return line(a.on ? "switched-on" : "switched-off",
      "settings", "Report builder", a.on
        ? "switched the report builder on."
        : "switched the report builder off; saved views are kept.");
    case "rb-view-save": return line("view-saved", `rbv-${r.next}`,
      a.view.name, `saved the report view ${a.view.name}.`);
    case "rb-view-remove": {
      const v = r.views.find((x) => x.id === a.id);
      return line("view-removed", a.id, v?.name ?? "Report view",
        `removed the report view ${v?.name ?? a.id}.`);
    }
    case "rb-view-share": {
      const v = r.views.find((x) => x.id === a.id);
      const to = a.sharedWith.join(", ");
      return line("view-shared", a.id, v?.name ?? "Report view",
        a.sharedWith.length === 0
          ? `stopped sharing the report view ${v?.name ?? a.id}.`
          : `shared the report view ${v?.name ?? a.id} with the seats ` +
            `${to}.`);
    }
    case "rb-token-add": return line("token-added", `rbt-${r.next}`,
      a.token.client, `added a feed token for ${a.token.client}; the ` +
        "secret is shown once and never kept.");
    case "rb-token-revoke": {
      const t = r.tokens.find((x) => x.id === a.id);
      return line("token-revoked", a.id, t?.client ?? "Feed token",
        `revoked the feed token for ${t?.client ?? a.id}.`);
    }
    case "rb-export": return line("exported", "export", a.what,
      `downloaded ${a.what} as ${a.format}.`);
  }
}
