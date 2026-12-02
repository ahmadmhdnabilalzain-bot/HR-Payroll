import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { rowClick } from "../../ui/rowClick";
import { Card, SectionHeader } from "../../ui/kit";
import type { IssueWords } from "./model";
import s from "./dash.module.css";

/**
 * A panel (Visual v2): a kit Card whose title row is a SectionHeader,
 * with the quiet note as its context line. With an `href` the title is
 * the link (the keyboard path) and a press anywhere else on the panel
 * (the note, a chart, the space between its rows) opens the same page;
 * rows and bars inside keep their own. Without an `href` the panel
 * holds its own links (rows, bars), so it is a container, not a
 * control.
 */
export function Panel(p: { id: string; title: string; note?: string;
  children: ReactNode; wide?: boolean;
  /** The page behind the panel: the title opens it. */
  href?: string }) {
  // The section is the press target (data-href, the whole-panel click);
  // the kit Card is its surface. Both keep the pressable hooks the
  // dead-click check reads: section[data-href] and its title and note.
  return (
    <section className={p.wide === true ? `${s.panel} ${s.wide}` : s.panel}
      aria-labelledby={p.id} onClick={rowClick(p.href)} data-href={p.href}>
      <Card pad="md" className={s.panelCard}
        {...(p.href === undefined ? { container: true } : {})}>
        <div className={s.panelBody} data-reveal-part="">
          <SectionHeader id={p.id} className={s.panelHead}
            title={p.href === undefined ? p.title
              : <a className={s.panelLink} href={p.href}>{p.title}</a>}
            sub={p.note === undefined ? undefined
              : <span className={s.panelNote}>{p.note}</span>} />
          {p.children}
        </div>
      </Card>
    </section>
  );
}

/**
 * Fix's own words for its counts, so every page says "2 stop pay, 6 to
 * check" exactly as Fix and Home do: the unit after the figure, and
 * the checks line under it.
 */
export function useIssueWords(): IssueWords {
  const { t } = useLocale();
  const checks = (n: number): string => n === 0
    ? t("payrun.fixNoChecks") : t("payrun.fixChecks", { count: n });
  // Nothing stops pay: no unit after the 0, and Fix's whole phrase
  // under it ("nothing stops pay, 6 to check").
  const to = (b: { checks: number }): { unit: string; sub: string } =>
    ({ unit: checks(b.checks).replace(/^\S+\s/, ""),
      sub: t("payrun.fixNoStops") });
  return (b) => ({ ...(b.stops === 0
    ? { unit: "", sub: `${t("payrun.fixNoStops")}, ${checks(b.checks)}` }
    : { unit: t("payrun.fixStops", { count: b.stops })
      .replace(/^\S+\s/, ""), sub: checks(b.checks) }), calm: to(b) });
}

/** The whole phrase: "2 stop pay, 6 to check". */
export function useIssuePhrase(): (b: { stops: number; checks: number })
  => string {
  const { t } = useLocale();
  return (b) => `${b.stops === 0 ? t("payrun.fixNoStops")
    : t("payrun.fixStops", { count: b.stops })}, ${b.checks === 0
    ? t("payrun.fixNoChecks") : t("payrun.fixChecks", { count: b.checks })}`;
}
