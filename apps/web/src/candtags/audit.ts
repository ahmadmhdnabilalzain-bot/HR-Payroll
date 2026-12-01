import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { CandTagAction } from "./state";

/**
 * One audit line per step. It names the candidate only by id and never
 * the tag's text or the search's words: those are the company's own
 * notes and may hold a person's details.
 */
const CAND = (id: string) => ({ kind: "candidate-tag", id,
  label: "Candidate tag" });
const SEARCH = { kind: "candidate-search", id: "saved-search",
  label: "Saved search" };

export function candTagAudit(a: CandTagAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  switch (a.type) {
    case "candtag-add":
      return make("people.candtag-added", "people", CAND(a.candId),
        `${who} added a tag to a candidate.`);
    case "candtag-remove":
      return make("people.candtag-removed", "people", CAND(a.candId),
        `${who} removed a tag from a candidate.`);
    case "candtag-search-save":
      return make("people.candtag-search-saved", "people", SEARCH,
        `${who} saved a candidate search.`);
    case "candtag-search-delete":
      return make("people.candtag-search-deleted", "people", SEARCH,
        `${who} deleted a saved search.`);
    case "candtag-undo": {
      const e = c.s.candTagLog.find((x) => x.id === a.id);
      if (e === undefined) return null;
      if (e.kind === "search-save" || e.kind === "search-delete") {
        return make("people.candtag-undone", "people", SEARCH,
          `${who} took back a change to a saved search.`);
      }
      return make("people.candtag-undone", "people", CAND(e.candId),
        `${who} took back a change to a candidate's tags.`);
    }
  }
}
