import { audit, type AuditDef } from "../kernel/define";
import type { IntranetAction } from "./state";

/**
 * One audit line per intranet action (COM-012). A line holds the id of
 * the item or page and what was done: never a title, a body, a person
 * who read, or a phone. Opening a news item writes no line: the line
 * would name the reader to everyone who reads the trail, and who read
 * is for HR alone (it is kept as the receipt on the item).
 */
type Handled = IntranetAction["type"];
const TYPES: Record<Handled, true> = { "net-news-save": true,
  "net-news-publish": true, "net-news-unpublish": true,
  "net-news-read": true, "net-page-save": true, "net-page-restore": true,
  "net-phone": true };

export const intranetAudit = (): AuditDef => audit<IntranetAction>(TYPES,
  (a, c) => {
    const news = (id: string) => ({ kind: "news", id, label: id });
    const page = (id: string) => ({ kind: "page", id, label: id });
    switch (a.type) {
      case "net-news-read": return null;
      case "net-news-save": {
        const id = a.id ?? `news-${c.s.netSeq}`;
        return c.make("people.news-saved", "people", news(id),
          `${c.who} saved news item ${id}.`);
      }
      case "net-news-publish": return c.make("people.news-published",
        "people", news(a.id), `${c.who} published news item ${a.id}.`);
      case "net-news-unpublish": return c.make("people.news-unpublished",
        "people", news(a.id), `${c.who} unpublished news item ${a.id}.`);
      case "net-page-save": {
        const id = a.id ?? `page-${c.s.netSeq}`;
        return c.make("people.page-saved", "people", page(id),
          `${c.who} saved a version of intranet page ${id}.`);
      }
      case "net-page-restore": return c.make("people.page-restored",
        "people", page(a.id), `${c.who} restored version ${a.n} of ` +
        `intranet page ${a.id} as a new version.`);
      case "net-phone": return c.make("people.directory-choice", "people",
        { kind: "directory", id: "phone", label: "Directory" },
        `${c.who} changed their directory phone choice.`);
    }
  });
