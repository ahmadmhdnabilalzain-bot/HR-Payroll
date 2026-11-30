import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { DownloadPdf, type PdfDoc } from "../../pdf";
import { LETTERHEAD } from "../../pdf/letterhead";
import d from "./PaperDesk.module.css";
import s from "./templates.module.css";

/**
 * A letter drawn as a page: a paper card at a readable measure, a
 * letterhead (the company, the tenant's tagline, a rule, the reference
 * and date), the title, the body and the signature block. What a third
 * party receives: no provenance in here (that is the page's sources
 * line). `stamp` is the sign-off stamp (a word in a ruled box) once
 * the letter is signed off. Printing shows the paper alone.
 */
export function Paper(p: { company: string; title: string;
  label: string; reference?: string | undefined;
  date?: string | undefined; sign?: ReactNode;
  stamp?: string | undefined;
  /** A document with a table: the body takes the paper's width. */
  wide?: boolean | undefined;
  /** A working document: full width, tables fit, no letter height. */
  doc?: boolean | undefined; children: ReactNode }) {
  const tagline = LETTERHEAD.tagline;
  return (
    <article className={s["paper"]} aria-label={p.label}
      data-doc={p.doc === true || undefined}>
      <header className={s["letterhead"]}>
        <span className={s["lhName"]}>
          {p.company}
          {tagline !== "" && <small className={d["tagline"]}>{tagline}</small>}
        </span>
        <span className={s["lhMeta"]}>
          {p.reference !== undefined && <span>{p.reference}</span>}
          {p.date !== undefined && <span>{p.date}</span>}
        </span>
      </header>
      <h2 className={s["paperTitle"]}>{p.title}</h2>
      <div className={s["paperBody"]} data-wide={p.wide === true || undefined}>
        {p.children}</div>
      {(p.sign !== undefined || p.stamp !== undefined) && (
        <footer className={s["paperSign"]}>
          {p.sign}
          {p.stamp !== undefined && (
            <span className={d["stamp"]} data-stamp="">{p.stamp}</span>
          )}
        </footer>
      )}
    </article>
  );
}

/**
 * Letters, payslips and reports as a sheet on a grey desk, with
 * Download PDF beside it (above it on a phone). The sheet is the
 * <Paper> in `children`; the file comes from the page's own PDF
 * builder (`pdf`), so what is shown and what is saved are one thing.
 * Amounts follow Hide amounts inside the sheet; the PDF itself is made
 * from the shown state (see the viewer rules in pdf/).
 */
export function PaperDesk(p: { pdf: PdfDoc | (() => PdfDoc);
  filename?: string; label?: string; note?: ReactNode; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className={d["desk"]} aria-label={t("tpl.paperDesk")}>
      <div className={d["grid"]}>
      <div className={d["sheet"]}>{p.children}</div>
      <aside className={d["side"]}>
        <DownloadPdf doc={p.pdf} {...(p.filename === undefined ? {}
          : { filename: p.filename })} {...(p.label === undefined ? {}
          : { label: p.label })} />
        {p.note !== undefined && <p className={d["note"]}>{p.note}</p>}
      </aside>
      </div>
    </section>
  );
}

/** A pay line in a letter: the label, dotted leaders, the amount. */
export function PaperLine(p: { label: string; value: ReactNode;
  total?: boolean }) {
  return (
    <div className={s["paperLine"]} data-total={p.total === true}>
      <span>{p.label}</span>
      <span className={s["leader"]} aria-hidden="true" />
      <span>{p.value}</span>
    </div>
  );
}
