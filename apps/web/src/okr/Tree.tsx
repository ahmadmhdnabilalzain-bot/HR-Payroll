import { useLocale } from "../i18n/LocaleProvider";
import { PageHead } from "../ui/templates";
import { Avatar, Card, StatusChip } from "../ui/kit";
import { CycleBar } from "./bits";
import type { Obj } from "./model";
import { LEVEL_KEY, objHref, okrHref, useName, WORD_KEY }
  from "./parts";
import { KR_TONE } from "./Overview";
import { pctText, shortDay } from "./fmt";
import { useOkr } from "./store";
import s from "./Tree.module.css";

/**
 * `#/okr/tree`: the alignment tree. Company objectives at the top, the
 * department and personal objectives lined up under them, each with
 * what it measures itself and what the work under it adds up to (by
 * weight). Only what the viewer may open is listed.
 */
export function Tree(p: { cycleId?: string | undefined }) {
  const { t } = useLocale();
  const { view } = useOkr();
  const roots = view.objs.filter((o) => o.level === "company" &&
    (p.cycleId === undefined || o.cycleId === p.cycleId ||
      view.kids(o.id).length > 0));
  return (
    <section className={s.page} aria-labelledby="tree-h">
      <PageHead id="tree-h"
        state={{ word: t("swW2C.dashAsAt", { day: shortDay(view.asOf) }) }}
        title={t("swOkrOps.okrAlignmentTree")}
        lede={t("swOkrOps.okrTreeLede")}
        back={{ label: t("swOkrOps.okrObjectives"), href: okrHref() }} />
      {p.cycleId !== undefined && (
        <Card pad="sm">
          <CycleBar current={p.cycleId}
            to={(id) => okrHref("tree", id)} />
        </Card>)}
      <ul className={`${s.tree} ${s.rootList}`}>
        {roots.map((o) => (
          <Card as="li" key={o.id} pad="md" className={s.rootCard}>
            <Node o={o} depth={0} />
          </Card>))}
      </ul>
      {roots.length === 0 && <Card pad="md"><p className={s.muted}>
        {t("swOkrOps.okrTreeNone")}</p></Card>}
    </section>
  );
}

function Node(p: { o: Obj; depth: number }) {
  const { t } = useLocale();
  const { view } = useOkr();
  const name = useName();
  const kids = p.depth > 6 ? [] : view.kids(p.o.id);
  const o = p.o;
  return (
    <div className={s.node}>
      <Card as="div" variant={p.depth === 0 ? "flat" : "tinted"}
        tone="neutral" pad="sm" className={s.nodeCard}>
        <div className={s.nodeRow}>
          <Avatar id={o.ownerId} name={name(o.ownerId)}
            size={p.depth === 0 ? 32 : 24} />
          <span className={s.title}><a href={objHref(o.id)}>{o.title}</a>
          </span>
          <StatusChip tone={KR_TONE[o.status]}>{t(WORD_KEY[o.status])}
          </StatusChip>
          <span className={s.meta}>{t(LEVEL_KEY[o.level])}, {name(o.ownerId)}
            , {view.cycle(o.cycleId)?.label}</span>
          <span className={`${s.meta} tabular`}>{kids.length > 0
            ? t("swOkrOps.okrTreeOwnAligned", { pct: pctText(o.progress),
              rolled: pctText(o.rolled) })
            : t("swOkrOps.okrTreeOwn", { pct: pctText(o.progress) })}</span>
        </div>
      </Card>
      {kids.length > 0 && (
        <ul>
          {kids.map((k) => <li key={k.id}>
            <Node o={k} depth={p.depth + 1} /></li>)}
        </ul>)}
    </div>
  );
}
