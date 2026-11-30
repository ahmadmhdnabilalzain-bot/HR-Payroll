import type { ReactNode } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { feedOf, rowIdFor } from "./catalogue";
import { docHref } from "./href";
import { isDocKind, KINDS } from "./kinds";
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
  const { t } = useLocale();
  const href = docHref(p.kind, p.subject, p.field);
  const name = p.label ?? KINDS[p.kind].title;
  const open = t("swProMeDocs.docOpen");
  if (p.variant === "button") {
    return (
      <a className={`${b.btn} ${b.secondary} ${p.className ?? ""}`}
        href={href} data-open-document=""
        aria-label={typeof (p.children ?? open) === "string"
          ? `${p.children ?? open} (${name})` : undefined}>
        {p.children ?? open}</a>
    );
  }
  return (
    <a className={`${s.open} ${p.className ?? ""}`} href={href}
      data-open-document="" aria-label={p.children === undefined
        ? t("swProMeDocs.docOpenNamed", { name })
          : undefined}>{p.children ?? name}</a>
  );
}

/** On an item page: the document the item is about, when it is one
 * (an expiring paper, a government letter, a letter). */
export function OpenItemDocument(p: { type: string; id: string }) {
  const { data } = useDemo();
  const { t } = useLocale();
  const row = p.type === "expiry" || p.type === "document"
    ? feedOf(data).find((r) => r.id === p.id) : undefined;
  const kind: string | undefined = row?.kind ?? (p.type === "gov-letter"
    ? "gov-letter" : p.type === "letter" ? "letter" : undefined);
  if (kind === undefined || !isDocKind(kind)) return null;
  return <p><OpenDocument kind={kind} subject={p.id} field="expiry"
    variant="button">{t("swProMeDocs.docOpenDocument")}</OpenDocument></p>;
}

/** Open a person's paper by who holds it and what it is (screens that
 * know the person and the kind but not the feed row). Nothing is shown
 * when the person holds no such paper. */
export function OpenHeld(p: { employeeId: string; kind: DocKind;
  field?: string | undefined; children?: ReactNode;
  variant?: "link" | "button" }) {
  const { data } = useDemo();
  const id = rowIdFor(data, p.employeeId, p.kind);
  if (id === null) return null;
  return <OpenDocument kind={p.kind} subject={id} field={p.field}
    variant={p.variant ?? "button"}>{p.children}</OpenDocument>;
}
