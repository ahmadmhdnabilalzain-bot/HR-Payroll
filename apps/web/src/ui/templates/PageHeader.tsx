import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./PageHeader.module.css";

export type HeaderTone = "neutral" | "warning" | "danger" | "success";

export interface HeaderCrumb {
  label: string;
  href?: string;
}

/** The mark's shape carries the tone as well as its ink: a hollow
 * circle, a triangle, a square, a tick. Never colour alone. */
function Mark(p: { tone: HeaderTone }) {
  const d: Record<HeaderTone, ReactNode> = {
    neutral: <circle cx="5" cy="5" r="3.5" fill="none" />,
    warning: <path d="M5 1.2 9 8.6H1z" fill="currentColor" />,
    danger: <rect x="1.5" y="1.5" width="7" height="7" fill="currentColor" />,
    success: <path d="m1.5 5.2 2.4 2.4L8.5 2.6" fill="none" />,
  };
  return (
    <svg className={s["mark"]} viewBox="0 0 10 10" aria-hidden="true"
      stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"
      strokeLinecap="round">{d[p.tone]}</svg>
  );
}

/**
 * The "where am I" head (24cq, from the guided concept): a breadcrumb
 * line whose every segment is a link, the title at the 28 token, one
 * state word with its mark, and the actions at the end (at most one
 * primary). Lists and records take it from their templates.
 */
export function PageHeader(p: { crumbs: HeaderCrumb[]; title: string;
  state?: { word: string; tone?: HeaderTone };
  actions?: ReactNode }) {
  const { t } = useLocale();
  const tone = p.state?.tone ?? "neutral";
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
        {p.state !== undefined && (
          <span className={s["state"]} data-tone={tone} data-d="state">
            <Mark tone={tone} />
            {p.state.word}
          </span>
        )}
        {p.actions !== undefined && p.actions !== null &&
          p.actions !== false && (
          <div className={s["actions"]}>{p.actions}</div>
        )}
      </div>
    </header>
  );
}
