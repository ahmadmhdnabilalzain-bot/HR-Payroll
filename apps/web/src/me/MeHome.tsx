import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { countOf, routeOf } from "../nav/registry";
import { personalFor } from "../nav/personal";
import { seatOf } from "../nav/seats";
import { shortOf } from "../nav/short";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import s from "./MeHome.module.css";

/**
 * `#/me`: the person's own pages in plain groups (WALK FIX 15): My pay,
 * My time, My requests, My record and My team. Each link is an existing
 * page this seat can open; the full list stays under "All pages".
 */
export function MeHome() {
  const { t, lang } = useLocale();
  const { data, state } = useDemo();
  const c = { data, state };
  const panels = personalFor(seatOf(state));
  return (
    <div className={s.page}>
      <PageHead title={t("shell.navMe")} />
      <div className={s.grid}>
        {panels.map((g) => (
          <Card key={g.id} as="section" labelledBy={`me-${g.id}`} pad="md">
            <SectionHeader level={2} id={`me-${g.id}`} title={t(g.label)} />
            <ul className={s.links}>
              {g.areas.map((a) => {
                const r = routeOf(a, c);
                const n = countOf(a, c);
                return (
                  <li key={a.id}>
                    <a className={s.link}
                      href={hrefOf(r.section, ...(r.rest ?? []))}>
                      <span className={s.name}>{shortOf(a, lang)}</span>
                      {n !== null && (
                        <span className={s.count}
                          aria-label={t("shell.countWaiting",
                            { count: n })}>
                          <span aria-hidden="true">{n}</span>
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
