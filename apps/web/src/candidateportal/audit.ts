import { audit, type AuditDef } from "../kernel/define";
import type { CandLinkAction } from "./state";

/**
 * One audit line per candidate-portal action. Lines name the candidate
 * only: never a paper's name, a message, an offer answer's text or a
 * token.
 */
const TYPES: Record<CandLinkAction["type"], true> = { "cand-link": true,
  "cand-sync": true, "cand-stop": true, "cand-ask": true,
  "cand-upload": true, "cand-offer": true, "cand-withdraw": true };

export const candLinkAudit = (): AuditDef => audit<CandLinkAction>(TYPES,
  (a, c) => {
    const link = (id: string) => c.s.candLinks.find((x) => x.id === id);
    const nm = (id: string): string => link(id)?.name ?? id;
    const subject = (id: string) => ({ kind: "candidate", id,
      label: nm(id) });
    switch (a.type) {
      case "cand-link": return c.make("candidate.link", "people",
        { kind: "candidate", id: a.candId, label: a.name },
        `${c.who} created a candidate portal link for ${a.name}.`);
      case "cand-sync": return c.make("candidate.synced", "people",
        subject(a.id), `${c.who} updated the candidate portal for ` +
        `${nm(a.id)}.`);
      case "cand-stop": return c.make("candidate.stopped", "people",
        subject(a.id), `${c.who} stopped the candidate portal link for ` +
        `${nm(a.id)}.`);
      case "cand-ask": return c.make("candidate.asked", "people",
        subject(a.id), `${c.who} asked ${nm(a.id)} for a paper.`);
      case "cand-upload": return c.make("candidate.uploaded", "people",
        subject(a.id), `${nm(a.id)} uploaded a requested paper.`);
      case "cand-offer": return c.make("candidate.offer", "people",
        subject(a.id), `${nm(a.id)} ${a.decision === "accept"
          ? "accepted" : "declined"} the offer.`);
      case "cand-withdraw": return c.make("candidate.withdrawn", "people",
        subject(a.id), `${nm(a.id)} withdrew the application.`);
    }
  });
