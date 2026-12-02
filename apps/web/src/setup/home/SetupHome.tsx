import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { panelOf, routeOf } from "../../nav/registry";
import { seatOf } from "../../nav/seats";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import { LinkItem } from "../../ui/RowLink";
import { Icon } from "../../ui/Icon";
import { maskNode, useMaskText } from "../../ui/mask";
import { PageHead } from "../../ui/templates/PageHead";
import { PageFoot } from "../../ui/templates/PageFoot";
import type { StatusTone } from "../../ui/templates/StatusPill";
import { setupSummary } from "./summary";
import s from "./SetupHome.module.css";

/** The status word's tone, mapped onto the kit's status tones. */
const KIT_TONE: Record<StatusTone, KitTone> = {
  ok: "positive", warn: "attention", stop: "critical",
  done: "positive", neutral: "neutral",
};

/**
 * Setup's first page (`#/setup`): every Setup area the role may open,
 * in its group, as one card per group on the 12-column grid (Visual
 * v2). Each row says what the area holds; a state to act on (requests
 * waiting, a connection failing, a fund to confirm) sits at the row
 * end as a status chip. Open goes to the area.
 */
export function SetupHome() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const mask = useMaskText();
  const c = { data, state };
  const groups = panelOf(seatOf(state), "setup");
  return (
    <div className={s.page}>
      <PageHead title={t("swSetup.homeTitle")}
        lede={t("swSetup.homeLede")}
        state={{ word: t("tpl.stateSaved") }} />
      <div className={s.grid}>
        {groups.map(({ group, areas }, gi) => {
          const titleId = `setup-group-${gi}`;
          return (
            <Card key={group.label[lang]} as="section"
              labelledBy={titleId} pad="none" className={s.card}
              rise={gi}>
              <div className={s.head}>
                <SectionHeader level={2} id={titleId}
                  title={group.label[lang]} />
              </div>
              <ul className={s.list}>
                {areas.map((a) => {
                  const r = routeOf(a, c);
                  const sum = setupSummary(a, c, lang);
                  const href = hrefOf(r.section, ...(r.rest ?? []));
                  return (
                    <LinkItem key={a.id} className={s.row} href={href}>
                      <span className={s.text}>
                        <span>{a.label[lang]}</span>
                        {sum.text !== "" && sum.tone === undefined && (
                          <small>{maskNode(mask, sum.text)}</small>)}
                      </span>
                      <span className={s.value}>
                        {sum.tone !== undefined && (
                          <StatusChip tone={KIT_TONE[sum.tone]} quiet>
                            {maskNode(mask, sum.text)}
                          </StatusChip>)}
                        <span className={s.open}>{t("tpl.open")}
                          <Icon name="chevronEnd" size={16} /></span>
                      </span>
                    </LinkItem>
                  );
                })}
              </ul>
            </Card>
          );
        })}
      </div>
      <PageFoot />
    </div>
  );
}
