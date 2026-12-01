import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { PageHead } from "../ui/templates";
import { Avatar, Card, ProgressBar, SectionHeader, StatTile,
  StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import { CalendarCheck, ListChecks, Target, TriangleAlert }
  from "../ui/kit/icons";
import type { OkrConfidence } from "../demo/data/okr-types";
import { CycleBar } from "./bits";
import type { Kr, Obj } from "./model";
import { agoText, metricLine, pctText } from "./fmt";
import { canReview } from "./access";
import { NotAvailable } from "./NotAvailable";
import { CONF_KEY, LEVEL_KEY, objHref, okrHref, krHref, useName,
  WORD_KEY } from "./parts";
import type { KrStatus } from "./risk";
import { defaultCycle, inCycle, tally } from "./select";
import { useOkr } from "./store";
import s from "./Overview.module.css";
import kit from "./OverviewKit.module.css";

/** The tone of each key-result state: a word and a mark, not colour. */
export const KR_TONE: Record<KrStatus, KitTone> = { done: "accent",
  "on-track": "positive", "at-risk": "attention", short: "neutral" };

/** The tone of the owner's confidence in a key result. */
export const CONF_TONE: Record<OkrConfidence, KitTone> = {
  "on-track": "positive", watch: "attention", "off-track": "critical" };

/** A key result's state as a status chip (the word is the state). */
export function KrStatusChip(p: { status: KrStatus }) {
  const { t } = useLocale();
  return (
    <StatusChip tone={KR_TONE[p.status]}>{t(WORD_KEY[p.status])}
    </StatusChip>
  );
}

/** Progress, with a tick where the cycle says it should be today. */
export function KrBar(p: { progress: number; expected?: number | undefined;
  label?: string | undefined }) {
  const { t } = useLocale();
  const at = Math.round(p.progress * 100);
  const text = p.expected === undefined ? pctText(p.progress)
    : t("swOkrOps.okrBarWithExpected", { pct: pctText(p.progress),
      expected: pctText(p.expected) });
  return (
    <div className={s.barWrap}>
      <div className={s.bar} role="img"
        aria-label={`${p.label ?? t("swOkrOps.okrProgress")}: ${text}`}>
        <span className={s.fill} style={{ inlineSize: `${at}%` }} />
        {p.expected !== undefined && p.expected > 0 && p.expected < 1 && (
          <span className={s.tick}
            style={{ insetInlineStart: `${Math.round(p.expected * 100)}%` }}
          />)}
      </div>
      <div className={s.barText}><span>{pctText(p.progress)}</span>
        {p.expected !== undefined && (
          <span>{t("swOkrOps.okrBarExpected",
            { pct: pctText(p.expected) })}</span>)}</div>
    </div>
  );
}

/** Progress as the kit bar: the same words, the same tick. */
export function KrBarKit(p: { progress: number; expected?: number | undefined;
  label?: string | undefined }) {
  const { t } = useLocale();
  const text = p.expected === undefined ? pctText(p.progress)
    : t("swOkrOps.okrBarWithExpected", { pct: pctText(p.progress),
      expected: pctText(p.expected) });
  return (
    <div className={s.barWrap}>
      <div className={kit.track}>
        <ProgressBar max={1} value={p.progress}
          label={`${p.label ?? t("swOkrOps.okrProgress")}: ${text}`} />
        {p.expected !== undefined && p.expected > 0 && p.expected < 1 && (
          <span className={kit.tick} aria-hidden="true"
            style={{ insetInlineStart: `${Math.round(p.expected * 100)}%` }}
          />)}
      </div>
      <div className={s.barText}><span>{pctText(p.progress)}</span>
        {p.expected !== undefined && (
          <span>{t("swOkrOps.okrBarExpected",
            { pct: pctText(p.expected) })}</span>)}</div>
    </div>
  );
}

/** A key result as a row: its words, its state, its numbers, its bar. */
export function KrItem(p: { k: Kr; showObjective?: Obj | undefined }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const name = useName();
  const k = p.k;
  return (
    <li className={s.krRow}>
      <div className={s.rowBody}>
        <span className={s.rowTitle}>
          <a href={krHref(k.id)}>{mask(k.title)}</a></span>
        <span className={s.meta}>
          {p.showObjective !== undefined && `${p.showObjective.title}. `}
          {k.live ? t("swOkrOps.okrRowUpdated", { owner: name(k.ownerId) })
            : t("swOkrOps.okrRowChecked", { owner: name(k.ownerId),
              ago: agoText(k.daysSince) })}
        </span>
      </div>
      <div className={s.krSide}>
        <KrStatusChip status={k.status} />
        <span className={s.meta}>{mask(metricLine(k))}</span>
        {k.confidence !== null && (
          <StatusChip tone={CONF_TONE[k.confidence]}>
            {t(CONF_KEY[k.confidence])}</StatusChip>)}
      </div>
      <KrBar progress={k.progress} label={k.title}
        expected={k.status === "short" ? undefined : k.expected} />
    </li>
  );
}

/** A key result as a 44 px kit row, on a hairline, with the kit bar. */
export function KrRowKit(p: { k: Kr; showObjective?: Obj | undefined }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const name = useName();
  const k = p.k;
  return (
    <li className={s.krRow}>
      <div className={s.rowBody}>
        <span className={s.rowTitle}>
          <a href={krHref(k.id)}>{mask(k.title)}</a></span>
        <span className={s.meta}>
          {p.showObjective !== undefined && `${p.showObjective.title}. `}
          {k.live ? t("swOkrOps.okrRowUpdated", { owner: name(k.ownerId) })
            : t("swOkrOps.okrRowChecked", { owner: name(k.ownerId),
              ago: agoText(k.daysSince) })}
        </span>
      </div>
      <div className={s.krSide}>
        <KrStatusChip status={k.status} />
        <span className={s.meta}>{mask(metricLine(k))}</span>
        {k.confidence !== null && (
          <StatusChip tone={CONF_TONE[k.confidence]}>
            {t(CONF_KEY[k.confidence])}</StatusChip>)}
      </div>
      <KrBarKit progress={k.progress} label={k.title}
        expected={k.status === "short" ? undefined : k.expected} />
    </li>
  );
}

/** An objective as a card (flat when it sits inside a section card). */
export function ObjCard(p: { o: Obj; compact?: boolean | undefined;
  flat?: boolean | undefined }) {
  const { t } = useLocale();
  const name = useName();
  const o = p.o;
  return (
    <Card as="li" pad="md" variant={p.flat === true ? "flat" : "elevated"}>
      <div className={s.objHead}>
        <Avatar id={o.ownerId} name={name(o.ownerId)} size={32} />
        <div className={s.rowBody}>
          <h3 className={s.rowTitle}>
            <a href={objHref(o.id)}>{o.title}</a></h3>
          <p className={s.meta}>{t(LEVEL_KEY[o.level])}, {name(o.ownerId)}.
            {" "}{o.why}</p>
        </div>
        <KrStatusChip status={o.status} />
      </div>
      <KrBarKit progress={o.progress} label={o.title}
        expected={o.status === "short" ? undefined : o.expected} />
      {p.compact === true ? (
        <p className={s.meta}>
          <a href={objHref(o.id)}>{t("swOkrOps.okrCardKrs",
            { n: o.krs.length })}</a>
          {o.krs.some((k) => k.status === "at-risk") && t(
            "swOkrOps.okrCardAtRisk", { n: o.krs.filter(
              (k) => k.status === "at-risk").length })}
        </p>
      ) : (
        <ul className={s.rows}>
          {o.krs.map((k) => <KrRowKit key={k.id} k={k} />)}
        </ul>)}
    </Card>
  );
}

/** `#/okr` and `#/okr/cycle/<id>`: the objectives of a cycle, company
 * first, then the departments, then the people the viewer may see. The
 * tick on each bar is where the cycle says the work should be today.
 */
export function Overview(p: { cycleId?: string | undefined }) {
  const { t: tr } = useLocale();
  const { view, viewer } = useOkr();
  const id = p.cycleId ?? defaultCycle(view).id;
  const cycle = view.cycle(id);
  if (cycle === undefined) return <NotAvailable />;
  const objs = inCycle(view, id);
  const krs = objs.flatMap((o) => o.krs);
  const t = tally(objs, krs);
  const lede = tr(cycle.state === "open" ? "swOkrOps.okrOvLedeOpen"
    : "swOkrOps.okrOvLedeClosed", { cycle: cycle.label });
  const levelHead = { company: tr("swOkrOps.okrCompanyObjectives"),
    department: tr("swOkrOps.okrDepsTitle"),
    personal: tr("swOkrOps.okrOvPersonal") };
  return (
    <section className={s.page} aria-labelledby="okr-h">
      <PageHead id="okr-h"
        state={{ word: cycle.state === "open" ? tr("swW2C.ovOpen")
          : tr("swW2C.ovClosed") }}
        title={tr("swOkrOps.okrOvTitle")} lede={lede}
        actions={(
          <>
            <a className={`${b.btn} ${b.secondary}`} href={okrHref("tree")}>
              {tr("swOkrOps.okrAlignmentTree")}</a>
            {canReview(viewer) && (
              <a className={`${b.btn} ${b.secondary}`}
                href={okrHref("review", id)}>
                {tr("swOkrOps.okrOvReview")}</a>)}
            {!viewer.readOnly && (
              <a className={`${b.btn} ${b.primary}`}
                href={okrHref("new", id)}>
                {tr("swOkrOps.okrNewObjective")}</a>)}
          </>)} />
      <div className={kit.strip}><CycleBar current={id} /></div>
      <ul className={s.grid}>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrObjectives")}
            href={okrHref("report", id)}
            value={t.objectives} icon={Target} /></li>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrKeyResults")}
            href={okrHref("report", id)}
            value={t.krs} icon={ListChecks} /></li>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrAtRisk")}
            href={okrHref("checkins")}
            value={t.atRisk} icon={TriangleAlert} tone="attention" /></li>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrCheckInsDue")}
            href={okrHref("checkins")}
            value={t.due} icon={CalendarCheck} /></li>
      </ul>
      {(["company", "department", "personal"] as const).map((level) => {
        const list = objs.filter((o) => o.level === level);
        if (list.length === 0) return null;
        return (
          <Card as="section" key={level} labelledBy={`okr-${level}`}
            pad="md">
            <SectionHeader level={2} id={`okr-${level}`}
              title={levelHead[level]} />
            <ul className={s.list}>
              {list.map((o) => <ObjCard key={o.id} o={o} flat
                compact={level !== "company"} />)}
            </ul>
          </Card>
        );
      })}
      {objs.length === 0 && (
        <Card pad="md"><p className={s.muted}>
          {tr("swOkrOps.okrOvEmpty")}</p></Card>)}
    </section>
  );
}
