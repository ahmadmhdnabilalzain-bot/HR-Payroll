// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { docGapsWaiting } from "./feeds";

/** Missing documents: HR acts, the General manager reads, a line
 * manager reads team counts; a person reads their own list under Me.
 * The IT role has none of it (personal documents). */
export const AREAS: readonly Area[] = [
  { id: "people.docgaps", section: "people", group: "papers",
    label: { en: "Missing documents", ar: "المستندات الناقصة" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"], route: { section: "docgaps" },
    count: (c) => docGapsWaiting(c.data, c.state),
    keywords: "missing mandatory documents file complete reminder " +
      "waive passport visa contract photo checklist" },
  { id: "me.docgaps", section: "me", group: "mine",
    label: { en: "My missing documents", ar: "مستنداتي الناقصة" },
    status: "live", archetype: "custom", roles: ["employee", "manager"],
    route: { section: "docgaps", rest: ["mine"] },
    keywords: "my missing documents file send passport visa contract" },
];
