import { useMemo } from "react";
import { DropBar } from "../docread/DropDocument";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { useDemo } from "../demo/state";
import { StatusPill, FilterList } from "../ui/templates";
import { mayOpen, viewerOf } from "./access";
import { allDocs } from "./catalogue";
import { longDate } from "./facts";
import { docHref } from "./href";
import { OpenDocument } from "./OpenDocument";
import type { DocRecord } from "./types";
import s from "./docs.module.css";

type Group = { id: string; label: MessageKey;
  has: (d: DocRecord) => boolean };

const GROUPS: Group[] = [
  { id: "id", label: "swProMeDocs.docFindIdentity",
    has: (d) => d.cls === "id" &&
    d.sensitive },
  { id: "pay", label: "swProMeDocs.docFindPay", has: (d) => d.cls === "pay" },
  { id: "letters", label: "swProMeDocs.docFindLetters", has: (d) =>
    d.kind === "letter" || d.kind === "esign" || d.kind ===
    "gov-letter" },
  { id: "company", label: "swProMeDocs.docFindCompany",
    has: (d) => d.cls === "company" ||
    d.cls === "policy" },
];

/**
 * `#/doc`: every document the viewer may open, each with its name as
 * the link and an Open button. Documents that exist but are not shown
 * to this person are counted, never listed.
 */
export function DocFinder() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const viewer = viewerOf(data, state);
  const all = useMemo(() => allDocs({ d: data, s: state }),
    [data, state]);
  const rows = all.filter((d) => mayOpen(viewer, d));
  const hidden = all.length - rows.length;
  return (
    <>
    <DropBar target="employee-doc" />
    <FilterList title={t("swProMeDocs.docDocuments")}
      lede={hidden === 0 ? t("swProMeDocs.docFindLede")
        : t("swProMeDocs.docFindLedeHidden", { hidden })}
      rows={rows} rowKey={(d) => d.id}
      rowHref={(d) => docHref(d.kind, d.subject)}
      searchText={(d) => `${d.title} ${d.holderName} ${d.kind}`}
      searchPlaceholder={t("swProMeDocs.docFindSearch")}
      segments={[{ id: "all", label: t("swProMeDocs.docFindAll"),
        match: () => true },
        ...GROUPS.map((g) => ({ id: g.id, label: t(g.label),
          match: g.has }))]}
      columns={[
        // The row is the link to this document (rowHref); the name is
        // plain text so no link sits inside that row link.
        { key: "d", label: t("swProMeDocs.docDocument"),
          render: (d) => d.title },
        { key: "h", label: t("swProMeDocs.docFindHolder"),
          render: (d) => d.holderName },
        { key: "n", label: t("swProMeDocs.docFindNumber"),
          render: (d) => d.numberMasked ?? "" },
        { key: "e", label: t("swProMeDocs.docFindEnds"),
          render: (d) => d.expiresOn === null
          ? "" : longDate(d.expiresOn) },
        { key: "s", label: t("swProMeDocs.docFindStatus"),
          render: (d) => d.daysLeft === null
          ? <span className={s.muted}>{t("swProMeDocs.docFindOnFile")}</span>
          : <StatusPill tone={d.daysLeft < 0 ? "stop"
            : d.daysLeft <= 30 ? "warn" : "done"}>{d.daysLeft < 0
            ? t("swProMeDocs.docExpired") : d.daysLeft <= 30
            ? t("swProMeDocs.docEndsSoon") : t("swProMeDocs.docValid")}
          </StatusPill> }]}
      rowActions={(d) => <OpenDocument kind={d.kind} subject={d.subject}
        variant="button">{t("swProMeDocs.docOpen")}</OpenDocument>}
      empty={t("swProMeDocs.docFindEmpty")} />
    </>
  );
}
