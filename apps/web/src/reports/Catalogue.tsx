import { useRef } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { panelOf, routeOf } from "../nav/registry";
import { Card, KitIcon, SectionHeader } from "../ui/kit";
import { ChevronRight } from "../ui/kit/icons";
import { BLURB } from "./catalogue";
import { PageHead } from "../ui/templates";
import { useEntrance } from "../ui/templates/listEnter";
import tp from "../ui/templates/templates.module.css";
import s from "./Reports.module.css";
import { Footnote } from "../components/explain";
import { AskBox } from "./ask/AskBox";
import { canAsk } from "./ask/useAsk";
import { seatOf } from "../nav/seats";

/**
 * Reports home (Visual v2): the box to ask for a report, then one card
 * per group of reports on a 12-column grid (two cards across on a
 * desktop, one on a phone). Each card lists its reports as rows, each
 * with the one-line question it answers.
 */
export function Catalogue(p: { autoFocusAsk?: boolean }) {
  const { lang, t } = useLocale();
  const ctx = useDemo();
  const groups = panelOf(seatOf(ctx.state), "reports");
  // The rows rise in once per route; a row's title travels into the
  // report it opens (listMotion.ts).
  const page = useRef<HTMLDivElement>(null);
  useEntrance(page, "ul > li", { scope: "rows" });
  return (
    <div className={tp.page} ref={page}>
      {p.autoFocusAsk === true ? (
        <PageHead title={t("reports.askTitle")} lede={t("reports.askSub")}
          crumbs={[{ label: t("shell.navReports"),
            href: hrefOf("reports") }]} />
      ) : <PageHead title={t("reports.title")} lede={t("reports.sub")} />}
      {groups.length === 0 && (
        <p className={s.sub}>{t("swReports.catNoGroups")}</p>
      )}
      <div className={s.grid}>
        {canAsk(ctx.state.role) && (
          <AskBox autoFocus={p.autoFocusAsk === true}
            titled={p.autoFocusAsk === true} />
        )}
        {groups.map(({ group, areas }) => (
          <Card key={group.id} as="section" pad="none"
            labelledBy={`rg-${group.id}`} className={s.groupCard}>
            <SectionHeader level={2} id={`rg-${group.id}`}
              title={group.label[lang]} className={s.head} />
            <ul className={s.list}>
              {areas.filter((a) => a.id !== "reports.all" &&
                a.id !== "reports.ask").map((a) => {
                const r = routeOf(a, { data: ctx.data, state: ctx.state });
                return (
                  <li key={a.id}>
                    <a href={hrefOf(r.section, ...(r.rest ?? []))}
                      className={s.item} data-row=""
                      data-row-name={a.label[lang]}>
                      <span className={s.itemText} data-row-main="">
                        <span className={s.itemTitle}>{a.label[lang]}</span>
                        <span className={s.itemBlurb}
                          title={BLURB[a.id] ?? a.blurb}>
                          {BLURB[a.id] ?? a.blurb}</span>
                      </span>
                      <KitIcon icon={ChevronRight} size={20} flip />
                    </a>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
      <Footnote />
    </div>
  );
}
