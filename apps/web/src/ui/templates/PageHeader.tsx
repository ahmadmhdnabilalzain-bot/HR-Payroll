import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./PageHeader.module.css";

/**
 * The "where am I" header (LEDGER 24cq): breadcrumb (each segment a
 * link), the title, the state in a word beside it, and the page's
 * actions at the end. Minimal stand-in with the fixed API of
 * workstream 4's PageHeader; the merge takes theirs.
 */
export function PageHeader(p: {
  crumbs: { label: string; href?: string }[];
  title: string;
  state?: { word: string;
    tone?: "neutral" | "warning" | "danger" | "success" };
  actions?: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <header className={s.head}>
      <nav aria-label={t("shell.breadcrumb")}>
        <ol className={s.crumbs}>
          {p.crumbs.map((c) => (
            <li key={c.label}>
              {c.href === undefined ? c.label
                : <a href={c.href}>{c.label}</a>}
            </li>
          ))}
          <li aria-current="page" data-static="">{p.title}</li>
        </ol>
      </nav>
      <div className={s.row} data-static="">
        <div className={s.titleBox} data-static="">
          <h1 className={s.title}>{p.title}</h1>
          {p.state !== undefined && (
            <span className={s.state} data-tone={p.state.tone ?? "neutral"}>
              <span className={s.mark} aria-hidden="true" />
              {p.state.word}
            </span>
          )}
        </div>
        {p.actions !== undefined && (
          <div className={s.actions}>{p.actions}</div>
        )}
      </div>
    </header>
  );
}
