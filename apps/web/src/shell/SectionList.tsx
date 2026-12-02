import type { KeyboardEvent } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { countOf, panelOf, routeOf } from "../nav/registry";
import type { Area, SectionId } from "../nav/types";
import { Card, SectionHeader } from "../ui/kit";
import { Icon } from "../ui/Icon";
import { pickGroup } from "./groupTabs";
import s from "./SectionList.module.css";
import { seatOf } from "../nav/seats";

/** Arrow keys move between the areas of a panel or section page. */
function onArrows(e: KeyboardEvent<HTMLElement>): void {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const links = [...e.currentTarget.querySelectorAll<HTMLAnchorElement>(
    "a[data-area]")];
  const at = links.findIndex((a) => a === document.activeElement);
  const next = links[(at + (e.key === "ArrowDown" ? 1 : links.length - 1)) %
    links.length];
  if (next === undefined) return;
  e.preventDefault();
  next.focus();
}

/**
 * The live count of an area: a quiet pill, or the stop-pay tint when
 * the count stops pay. The word for screen readers is added here.
 */
function Count(p: { n: number; stopsPay: boolean; t: (n: number) => string }) {
  return (
    <span className={`${s.count} tabular`} data-stop={p.stopsPay}>
      <span aria-hidden="true">{p.n}</span>
      <span className="visually-hidden">{p.t(p.n)}</span>
    </span>
  );
}

/**
 * A section's groups and areas with live counts, from the registry.
 * The page variant (the "All pages" index and a phone section page)
 * draws each group as a kit card with its title in a SectionHeader;
 * the panel variant keeps the plain group list. Counts are grey; red
 * only when a count stops pay.
 */
export function SectionList(p: { section: SectionId; variant: "panel" |
  "page"; onPick?(): void; level?: 2 | 3 }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const groups = panelOf(seatOf(state), p.section);
  const c = { data, state };
  if (groups.length === 0) {
    return <p className={s.empty}>{t("shell.sectionEmpty")}</p>;
  }
  return (
    <div className={s.groups} data-variant={p.variant} onKeyDown={onArrows}>
      {groups.map(({ group, areas }) => {
        const id = `grp-${p.variant}-${group.section}-${group.id}`;
        const body = (
          <>
            <SectionHeader level={p.level ?? 3} id={id}
              title={group.label[lang]}
              className={groups.length === 1 ? "visually-hidden" : s.heading} />
            <ul className={s.areas}>
              {areas.map((a) => {
                const r = routeOf(a, c);
                const n = countOf(a, c);
                return (
                  <li key={a.id}>
                    <a className={s.area} data-area="" onClick={() => {
                      pickGroup(a.section, a.group);
                      p.onPick?.();
                    }}
                      href={hrefOf(r.section, ...(r.rest ?? []))}>
                      <span className={s.label}>{a.label[lang]}</span>
                      {n !== null && (
                        <Count n={n} stopsPay={a.stopsPay === true}
                          t={(k) => t("shell.countWaiting", { count: k })} />
                      )}
                      {p.variant === "page" && (
                        <Icon name="chevronEnd" size={16} />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </>
        );
        return p.variant === "page" ? (
          <Card key={group.id} as="section" pad="none" container
            labelledBy={id} className={s.card}>
            {body}
          </Card>
        ) : (
          <section key={group.id} className={s.group}
            aria-labelledby={id}>{body}</section>
        );
      })}
    </div>
  );
}

/**
 * Areas as one plain list of page rows (the phone's More), with an
 * optional last row that opens the rest. The rows sit on one kit card.
 */
export function AreaRows(p: { areas: Area[]; label: string;
  more?: { label: string; href: string } | undefined }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const c = { data, state };
  return (
    <div className={s.groups} data-variant="page" onKeyDown={onArrows}>
      <Card pad="none" container className={s.card}>
        <ul className={s.areas} aria-label={p.label}>
          {p.areas.map((a) => {
            const r = routeOf(a, c);
            const n = countOf(a, c);
            return (
              <li key={a.id}>
                <a className={s.area} data-area="" href={hrefOf(r.section,
                  ...(r.rest ?? []))} onClick={() => pickGroup(a.section,
                  a.group)}>
                  <span className={s.label}>{a.label[lang]}</span>
                  {n !== null && (
                    <Count n={n} stopsPay={a.stopsPay === true}
                      t={(k) => t("shell.countWaiting", { count: k })} />
                  )}
                  <Icon name="chevronEnd" size={16} />
                </a>
              </li>
            );
          })}
          {p.more !== undefined && (
            <li>
              <a className={s.area} data-area="" href={p.more.href}>
                <span className={s.label}>{p.more.label}</span>
                <Icon name="chevronEnd" size={16} />
              </a>
            </li>
          )}
        </ul>
      </Card>
    </div>
  );
}
