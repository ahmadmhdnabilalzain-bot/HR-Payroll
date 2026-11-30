import type { ReactNode } from "react";
import { StateWord, type HeaderState, type HeaderTone } from "./StateWord";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./PageHeader.module.css";

export type { HeaderTone };

export interface HeaderCrumb {
  label: string;
  href?: string;
}

/**
 * The "where am I" head (24cq, from the guided concept): a breadcrumb
 * line whose every segment is a link, the title at the 28 token, one
 * state word with its mark, and the actions at the end (at most one
 * primary). Lists and records take it from their templates.
 */
export function PageHeader(p: { crumbs: HeaderCrumb[]; title: string;
  state?: HeaderState;
  actions?: ReactNode }) {
  const { t } = useLocale();
  return (
    <header className={s["head"]} data-d="head">
      {p.crumbs.length > 0 && (
        <nav className={s["crumbs"]} aria-label={t("shell.breadcrumb")}>
          <ol>
            {p.crumbs.map((c) => (
              <li key={`${c.label}${c.href ?? ""}`}>
                {c.href === undefined ? <span data-static="">{c.label}</span>
                  : <a href={c.href}>{c.label}</a>}
                <span className={s["sep"]} aria-hidden="true">/</span>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className={s["row"]} data-static="">
        <h1 className={s["title"]}>{p.title}</h1>
        {p.state !== undefined && <StateWord state={p.state} />}
        {p.actions !== undefined && p.actions !== null &&
          p.actions !== false && (
          <div className={s["actions"]}>{p.actions}</div>
        )}
      </div>
    </header>
  );
}
