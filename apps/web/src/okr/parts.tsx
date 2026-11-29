import type { ReactNode } from "react";
import type { OkrConfidence, OkrLevel } from "../demo/data/okr-types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useMaskText } from "../ui/mask";
import { agoText, metricLine, pctText } from "./fmt";
import type { Kr, Obj } from "./model";
import type { KrStatus } from "./risk";
import s from "./okr.module.css";

export const WORD: Record<KrStatus, string> = { done: "Done",
  "on-track": "On track", "at-risk": "At risk", short: "Finished short" };

export const CONF_WORD: Record<OkrConfidence, string> = {
  "on-track": "On track", watch: "Watch", "off-track": "Off track" };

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
  return (
    <span className={s.mark} data-status={p.status}>
      <Shape kind={p.status} />{WORD[p.status]}
    </span>
  );
}

/** What the owner reported: a shape and a word. */
export function ConfMark(p: { c: OkrConfidence }) {
  return (
    <span className={s.mark} data-confidence={p.c}>
      <Shape kind={p.c} />{CONF_WORD[p.c]}
    </span>
  );
}

/** Progress, with a tick where the cycle says it should be. */
export function Bar(p: { progress: number; expected?: number | undefined;
  label?: string | undefined }) {
  const at = Math.round(p.progress * 100);
  const text = `${pctText(p.progress)}${p.expected === undefined ? ""
    : `, expected ${pctText(p.expected)}`}`;
  return (
    <div className={s.barRow}>
      <div className={s.bar} role="img"
        aria-label={`${p.label ?? "Progress"}: ${text}`}>
        <span className={s.fill} style={{ inlineSize: `${at}%` }} />
        {p.expected !== undefined && p.expected > 0 && p.expected < 1 && (
          <span className={s.tick}
            style={{ insetInlineStart: `${Math.round(p.expected * 100)}%` }}
          />)}
      </div>
      <div className={s.barText}><span>{pctText(p.progress)}</span>
        {p.expected !== undefined && (
          <span>expected {pctText(p.expected)}</span>)}</div>
    </div>
  );
}

/** A person's name, from the staff list. */
export function useName(): (id: string) => string {
  const { data } = useDemo();
  return (id) => data.people.person(id)?.name.en ?? id;
}

/** A key result as one row: state, words, numbers, bar. */
export function KrRow(p: { k: Kr; showObjective?: Obj | undefined }) {
  const mask = useMaskText();
  const name = useName();
  const k = p.k;
  return (
    <li className={s.kr}>
      <span className={s.krTitle}>
        <a href={krHref(k.id)}>{mask(k.title)}</a>
        <span className={s.meta}>
          {p.showObjective !== undefined && `${p.showObjective.title}. `}
          {name(k.ownerId)}
          {k.live ? ", updated by itself" : `, checked in ${agoText(
            k.daysSince)}`}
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
  const name = useName();
  const o = p.o;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>
          <a href={objHref(o.id)}>{o.title}</a></h3>
        <StatusMark status={o.status} />
      </div>
      <p className={s.meta}>{LEVEL_WORD[o.level]}, {name(o.ownerId)}. {o.why}
      </p>
      <Bar progress={o.progress} expected={o.status === "short"
        ? undefined : o.expected} label={o.title} />
      {p.compact === true ? (
        <p className={s.meta}>
          <a href={objHref(o.id)}>{o.krs.length} key results</a>
          {o.krs.some((k) => k.status === "at-risk") && `, ${o.krs.filter(
            (k) => k.status === "at-risk").length} at risk`}
        </p>
      ) : (
        <ul className={s.krs}>
          {o.krs.map((k) => <KrRow key={k.id} k={k} />)}
        </ul>)}
      {p.kids}
    </li>
  );
}
