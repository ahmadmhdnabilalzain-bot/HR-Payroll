import type { ReactNode } from "react";
import b from "../ui/button.module.css";
import { docHref } from "./href";
import { KINDS } from "./kinds";
import type { DocKind } from "./types";
import s from "./docs.module.css";

/**
 * The one way to open a document, used wherever a document is named
 * (a row, a chip, an item page, a notice, a table cell). It is a real
 * link to the viewer (`#/doc/<kind>/<subject>`), so it works with the
 * keyboard, opens in a new tab with Ctrl or Cmd, and is never a dead
 * end: someone who may not see the document gets the minimal card.
 *
 * - `variant="link"` (default): the name itself opens it.
 * - `variant="button"`: the explicit "Open" action, 44 px high.
 * - `field`: arrive at the page and field that matter (`expiry`,
 *   `number`, `salary`), marked on the page.
 * - ad-hoc documents (a receipt, a quotation) pass `adHocSubject()`.
 */
export function OpenDocument(p: { kind: DocKind; subject: string;
  field?: string | undefined; children?: ReactNode;
  variant?: "link" | "button"; label?: string | undefined;
  className?: string | undefined }) {
  const href = docHref(p.kind, p.subject, p.field);
  const name = p.label ?? KINDS[p.kind].title;
  if (p.variant === "button") {
    return (
      <a className={`${b.btn} ${b.secondary} ${p.className ?? ""}`}
        href={href} data-open-document=""
        aria-label={`Open ${name}`}>{p.children ?? "Open"}</a>
    );
  }
  return (
    <a className={`${s.open} ${p.className ?? ""}`} href={href}
      data-open-document="" aria-label={p.children === undefined
        ? `Open ${name}` : undefined}>{p.children ?? name}</a>
  );
}
