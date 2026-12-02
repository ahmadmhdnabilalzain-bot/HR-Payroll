import type { ReactNode } from "react";
import type { OkrConfidence, OkrLevel } from "../demo/data/okr-types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { useMaskText } from "../ui/mask";
import { Avatar } from "../ui/kit";
import { agoText, metricLine, pctText } from "./fmt";
import type { Kr, Obj } from "./model";
import type { KrStatus } from "./risk";
import s from "./okr.module.css";
import { Card } from "../ui/kit";

export const WORD: Record<KrStatus, string> = { done: "Done",
  "on-track": "On track", "at-risk": "At risk", short: "Finished short" };

export const WORD_KEY: Record<KrStatus, MessageKey> = {
  done: "swOkrOps.okrStDone", "on-track": "swOkrOps.okrStOnTrack",
  "at-risk": "swOkrOps.okrAtRisk", short: "swOkrOps.okrStShort" };

export const CONF_KEY: Record<OkrConfidence, MessageKey> = {
  "on-track": "swOkrOps.okrStOnTrack", watch: "swOkrOps.okrConfWatch",
  "off-track": "swOkrOps.okrConfOffTrack" };

export const LEVEL_KEY: Record<OkrLevel, MessageKey> = {
  company: "swOkrOps.okrLevelCompany",
  department: "swOkrOps.okrLevelDepartment",
  personal: "swOkrOps.okrLevelPersonal" };

export const LEVEL_WORD: Record<OkrLevel, string> = { company: "Company",
  department: "Department", personal: "Personal" };

export const okrHref = (...rest: string[]): string => hrefOf("okr", ...rest);
export const objHref = (id: string): string => okrHref("objective", id);
export const krHref = (id: string): string => okrHref("kr", id);

const NS = "http://www.w3.org/2000/svg";

/** A shape for each state, so colour is never the only signal. */
function Shape(p: { kind: KrStatus | OkrConfidence }) {
  const common = { xmlns: NS, viewBox: "0 0 16 16", "aria-hidden": true,
    focusable: false } as const;
  const ink = { stroke: "currentColor", strokeWidth: 1.6, fill: "none" };
  switch (p.kind) {
    case "on-track":
      return <svg {...common}><circle cx="8" cy="8" r="6"
        fill="currentColor" /></svg>;
    case "done":
      return <svg {...common}><circle cx="8" cy="8" r="6.2" {...ink} />
        <path d="M5 8.2l2 2 4-4.4" {...ink} /></svg>;
    case "at-risk":
      return <svg {...common}><path d="M8 2l6.4 11H1.6z" {...ink} />
        <path d="M8 6.4v3.2M8 11.4v.2" {...ink} /></svg>;
    case "watch":
      return <svg {...common}><circle cx="8" cy="8" r="6.2" {...ink} />
        <path d="M8 1.8a6.2 6.2 0 0 0 0 12.4z" fill="currentColor" /></svg>;
    case "off-track":
    case "short":
      return <svg {...common}><circle cx="8" cy="8" r="6.2" {...ink} />
      </svg>;
  }
}

/** The computed state: a shape and a word. */
export function StatusMark(p: { status: KrStatus }) {
  const { t } = useLocale();
  return (
    <span className={s.mark} data-status={p.status}>
      <Shape kind={p.status} />{t(WORD_KEY[p.status])}
    </span>
  );
}

/** What the owner reported: a shape and a word. */
export function ConfMark(p: { c: OkrConfidence }) {
  const { t } = useLocale();
  return (
    <span className={s.mark} data-confidence={p.c}>
      <Shape kind={p.c} />{t(CONF_KEY[p.c])}
    </span>
  );
}

/** Progress, with a tick where the cycle says it should be. */
export function Bar(p: { progress: number; expected?: number | undefined;
  label?: string | undefined }) {
  const { t } = useLocale();
  const at = Math.round(p.progress * 100);
  const text = p.expected === undefined ? pctText(p.progress)
    : t("swOkrOps.okrBarWithExpected", { pct: pctText(p.progress),
      expected: pctText(p.expected) });
  return (
    <div className={s.barRow}>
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

/** A person's name, from the staff list. */
export function useName(): (id: string) => string {
  const { data } = useDemo();
  return (id) => data.people.person(id)?.name.en ?? id;
}

/** A person as a face and a name (Avatar 24), for a table cell. */
export function PersonName(p: { id: string }) {
  const name = useName();
  if (p.id === "") return null;
  return (
    <span className={s.person}>
      <Avatar id={p.id} name={name(p.id)} size={24} />
      {name(p.id)}
    </span>
  );
}

/** A key result as one row: state, words, numbers, bar. */
export function KrRow(p: { k: Kr; showObjective?: Obj | undefined }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const name = useName();
  const k = p.k;
  return (
    <li className={s.kr}>
      <span className={s.krTitle}>
        <a href={krHref(k.id)}>{mask(k.title)}</a>
        <span className={s.meta}>
          {p.showObjective !== undefined && `${p.showObjective.title}. `}
          {k.live ? t("swOkrOps.okrRowUpdated", { owner: name(k.ownerId) })
            : t("swOkrOps.okrRowChecked", { owner: name(k.ownerId),
              ago: agoText(k.daysSince) })}
        </span>
      </span>
      <span className={s.krTitle}>
        <StatusMark status={k.status} />
        <span className={s.meta}>{mask(metricLine(k))}</span>
        {k.confidence !== null && <ConfMark c={k.confidence} />}
      </span>
      <Bar progress={k.progress} expected={k.status === "short" ? undefined
        : k.expected} label={k.title} />
    </li>
  );
}

/** An objective as a card with its key results. */
export function ObjectiveCard(p: { o: Obj; kids?: ReactNode;
  compact?: boolean }) {
  const { t } = useLocale();
  const name = useName();
  const o = p.o;
  return (
    <Card as="li" variant="flat" pad="none" container className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>
          <a href={objHref(o.id)}>{o.title}</a></h3>
        <StatusMark status={o.status} />
      </div>
      <p className={s.meta}>{t(LEVEL_KEY[o.level])}, {name(o.ownerId)}. {o.why}
      </p>
      <Bar progress={o.progress} expected={o.status === "short"
        ? undefined : o.expected} label={o.title} />
      {p.compact === true ? (
        <p className={s.meta}>
          <a href={objHref(o.id)}>{t("swOkrOps.okrCardKrs",
            { n: o.krs.length })}</a>
          {o.krs.some((k) => k.status === "at-risk") && t(
            "swOkrOps.okrCardAtRisk", { n: o.krs.filter(
              (k) => k.status === "at-risk").length })}
        </p>
      ) : (
        <ul className={s.krs}>
          {o.krs.map((k) => <KrRow key={k.id} k={k} />)}
        </ul>)}
      {p.kids}
    </Card>
  );
}
