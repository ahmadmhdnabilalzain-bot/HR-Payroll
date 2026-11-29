// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { personFor } from "../../demo/time-off";
import { toReview } from "../../docread/count";
import type { Area } from "../types";

const ALL = ["hr", "gm", "manager", "employee", "it"] as const;
const at = (...rest: string[]) => ({ section: "docread" as const, rest });

/**
 * Documents read (People, Documents and visas). Drafts prepared from an
 * attached document wait here for a named person. Its count is its own
 * number (my readings to check, drafts for me to sign off): it never
 * joins "Waiting for a decision".
 */
export const AREAS: readonly Area[] = [
  { id: "people.docread", section: "people", group: "papers",
    label: { en: "Documents read", ar: "المستندات المقروءة" },
    status: "live", archetype: "custom", roles: ALL, route: at(),
    count: (c) => toReview(c.state, personFor(c.data, c.state.role)),
    keywords: "document intelligence attach read invoice receipt scan " +
      "drop upload prefill draft supplier fine visa quotation zip" },
];
