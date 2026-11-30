import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import g from "./guide.module.css";

/**
 * The headed wall (task 34, blank walls). A page that has nothing to
 * list yet, or that this seat cannot use, never draws a bare line: it
 * draws this. A heading, one plain sentence saying why, the steps that
 * fill the page (in the client's own words, no figures), and the way
 * back or on. Use it wherever a page would otherwise show only an
 * empty-state line or a wall without a heading.
 */
export function Guide(p: { title: string; why: string;
  /** What fills the page, in order; two to four short lines. */
  steps?: readonly string[];
  /** The way back or on: one link. */
  way?: { label: string; href: string } | undefined;
  /** An optional main action beside the way. */
  action?: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className={g["guide"]} aria-label={p.title} data-guide="">
      <h2 className={g["title"]}>{p.title}</h2>
      <p className={g["why"]}>{p.why}</p>
      {p.steps !== undefined && p.steps.length > 0 && (
        <>
          <h3 className={g["how"]}>{t("tpl.guideHow")}</h3>
          <ol className={g["steps"]}>
            {p.steps.map((x) => <li key={x}>{x}</li>)}
          </ol>
        </>
      )}
      {(p.way !== undefined || p.action !== undefined) && (
        <span className={g["acts"]}>
          {p.action}
          {p.way !== undefined && (
            <a className={g["way"]} href={p.way.href}>{p.way.label}</a>
          )}
        </span>
      )}
    </section>
  );
}
