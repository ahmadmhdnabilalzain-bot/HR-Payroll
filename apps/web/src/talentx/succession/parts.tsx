import type { ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { Button } from "../../ui/Button";
import { Drawer } from "../../ui/Drawer";
import { Card, SectionHeader, StatusChip, type KitTone } from "../../ui/kit";
import { Empty } from "../../ui/templates";
import { useLocale } from "../../i18n/LocaleProvider";
import { POINTS, READINESS, strengthOf, type Bench, type Counts,
  type DeptBench, type Payload, type Readiness, type Risk } from "./model";
import type { SuccApi } from "./use";
import { useSay, type Say, type WKey } from "./words";
import s from "./succession.module.css";

export const href = (...rest: string[]): string =>
  `#/talent-succession/${rest.join("/")}`;

/** The readiness band's name; the emergency band reads new with extras. */
export const readWord = (say: Say, r: Readiness, ext: boolean): string =>
  say(r === "emergency" && ext ? "r_emergency_ext" : `r_${r}` as WKey);
export const riskWord = (say: Say, r: Risk): string =>
  say(`k_${r}` as WKey);
export const benchWord = (say: Say, b: Bench): string =>
  say(`b_${b}` as WKey);

const BENCH_TONE: Record<Bench, KitTone> = { gap: "critical",
  thin: "attention", covered: "info", strong: "positive" };
const READY_TONE: Record<Readiness, KitTone> = { now: "positive",
  soon: "info", later: "neutral", emergency: "critical" };

export function BenchPill(p: { level: Bench }) {
  const say = useSay();
  return <StatusChip tone={BENCH_TONE[p.level]}>
    {benchWord(say, p.level)}</StatusChip>;
}

/** A readiness band as a status chip; its word is the band's name. */
export function ReadyChip(p: { say: Say; r: Readiness; ext: boolean }) {
  return <StatusChip tone={READY_TONE[p.r]}>
    {readWord(p.say, p.r, p.ext)}</StatusChip>;
}

export function Field(p: { label: string; value: string;
  onChange(v: string): void; options?: readonly [string, string][];
  placeholder?: string; type?: "date" | undefined }) {
  return (
    <label className={s.field}>
      <span>{p.label}</span>
      {p.options === undefined
        ? <input type={p.type} value={p.value} placeholder={p.placeholder}
          onChange={(e) => p.onChange(e.target.value)} />
        : (
          <select value={p.value}
            onChange={(e) => p.onChange(e.target.value)}>
            {p.options.map(([v, l]) => <option key={v} value={v}>{l}
            </option>)}
          </select>)}
    </label>
  );
}

export const readOptions = (say: Say, ext: boolean): [string, string][] =>
  READINESS.map((r) => [r, readWord(say, r, ext)]);
export const riskOptions = (say: Say): [string, string][] =>
  (["high", "medium", "low"] as const).map((r) => [r, riskWord(say, r)]);

/** The working behind bench strength, for one role or the rule alone. */
export function BenchDrawer(p: { open: boolean; onClose(): void;
  counts?: Counts | undefined; roleTitle?: string | undefined }) {
  const say = useSay();
  const { state } = useDemo();
  const ext = state.talentOn.succext === true;
  const { lang } = useLocale();
  const st = p.counts === undefined ? null : strengthOf(p.counts);
  return (
    <Drawer open={p.open} onClose={p.onClose} title={say("dTitle")}
      lede={say("dLede")}>
      {st !== null && p.counts !== undefined && (
        <section className={s.section} lang={lang}>
          <SectionHeader level={3} title={p.roleTitle ?? say("dCounts")} />
          <ul className={s.drawerList}>
            {READINESS.map((r) => (
              <li key={r}>{readWord(say, r, ext)}: {say("dPoints", {
                n: p.counts![r], p: POINTS[r],
                t: p.counts![r] * POINTS[r] })}</li>))}
          </ul>
          <p>{say("dScore", { n: st.score })}</p>
          <p className={s.hit}>{say("dHit", {
            level: benchWord(say, st.level) })}</p>
        </section>)}
      <section className={s.section}>
        <SectionHeader level={3} title={say("dRules")} />
        <ul className={s.drawerList}>
          <li>{say("dGap")}</li><li>{say("dThin")}</li>
          <li>{say("dCovered")}</li><li>{say("dStrong")}</li>
        </ul>
      </section>
    </Drawer>
  );
}

const STEP: Record<Payload["kind"], WKey> = { mark: "s_mark",
  edit: "s_edit", unmark: "s_unmark", nominate: "s_nominate",
  ready: "s_ready", withdraw: "s_withdraw", pool: "s_pool",
  "pool-close": "s_pool_close", review: "s_review", add: "s_add",
  drop: "s_drop" };

/** Bench strength by department: one line per department. */
export function DeptBenchList(p: { rows: readonly DeptBench[] }) {
  const say = useSay();
  return (
    <ul className={s.list} aria-label={say("deptBench")}>
      {p.rows.map((d) => (
        <li key={d.key} className={s.row}>
          <span className={s.text}>
            <span className={s.head}>{d.label}</span>
            <span className={s.muted}>{say("deptRow", { n: d.roles,
              gap: d.gap, thin: d.thin, covered: d.covered,
              strong: d.strong })}</span>
          </span>
        </li>))}
    </ul>
  );
}

/** The latest steps with an undo; the people are not named here. */
export function Steps(p: { o: SuccApi; limit?: number }): ReactNode {
  const { say, state, name, day, undo, edit } = p.o;
  const rows = state.succEvents.slice(0, p.limit ?? 6);
  return (
    <Card as="section" labelledBy="sx-steps" container pad="md"
      className={s.section}>
      <SectionHeader id="sx-steps" title={say("steps")} />
      {rows.length === 0 ? <Empty compact title={say("noSteps")} /> : (
        <ul className={s.list}>
          {rows.map((e) => (
            <li key={e.id} className={s.row}>
              <span>{say("stepBy", { what: say(STEP[e.p.kind]),
                name: name(e.stamp.by), date: day(e.stamp.on) })}
              {e.undone ? ` (${say("undone")})` : ""}</span>
              {edit && !e.undone && (
                <Button variant="quiet" onClick={() => undo(e.id)}>
                  {say("undo")}</Button>)}
            </li>))}
        </ul>)}
    </Card>
  );
}
