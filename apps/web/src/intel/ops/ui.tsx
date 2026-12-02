import { use, useMemo, type ReactNode } from "react";
import { loadTimeSource, peekTime } from "../../demo/data/time-load";
import type { OpsDraftEvent } from "../../demo/intel-ops-state";
import { nextOpsId } from "../../demo/intel-ops-state";
import { useDemo } from "../../demo/state";
import { nextTaskId } from "../../demo/tasks-state";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { PageHead, type HeaderState } from "../../ui/templates";
import { Card, StatTile } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import type { ClashWarning } from "./clash";
import { ctxOf, type Ctx } from "./source";
import s from "./ops.module.css";

/** The pack's picture for the signed-in person, rebuilt on change. */
export function useOps(): Ctx {
  const { data, state } = useDemo();
  const t = use(loadTimeSource()).data;
  return useMemo(() => ctxOf(data, state, t), [data, state, t]);
}

/**
 * The same picture without waiting for the Time data (tasks are left
 * out): for a small overlay on another module's page, which must never
 * suspend that page. Kit, housing and calendar rules need no tasks.
 */
export function useLiteOps(): Ctx {
  const { data, state } = useDemo();
  const t = peekTime();
  return useMemo(() => ctxOf(data, state, t), [data, state, t]);
}

/** An entry without who and when: the hook adds them. */
type Fields<E> = E extends OpsDraftEvent ? Omit<E, "by" | "on"> : never;
export type OpsFields = Fields<OpsDraftEvent>;

export interface TaskDraftIn {
  title: string;
  assigneeId: string;
  dueDate: string;
  note: string;
}

export interface Act {
  /** Log a step and say so, with an undo on the toast. */
  log(e: OpsFields, said: string): void;
  /** Several steps at once (a roll-call test), one undo; `by` is the
   * person each step is for (the demo's simulated responders). */
  logMany(list: readonly { e: OpsFields; by?: string }[], said: string)
    : void;
  /** Make a task (a person's "Book") and log the step that links it. */
  book(t: TaskDraftIn, e: (taskId: string) => OpsFields, said: string)
    : string;
  /** The id the next entry of this kind will have. */
  nextId(prefix: string): string;
}

export function useAct(): Act {
  const { state, dispatch } = useDemo();
  const c = useOps();
  const toast = useToast();
  const draft = (e: OpsFields, by?: string): OpsDraftEvent =>
    ({ ...e, by: by ?? c.viewer.me, on: c.asOf }) as OpsDraftEvent;
  return {
    nextId: (prefix) => nextOpsId(state, prefix),
    log: (e, said) => {
      const seq = state.ops.next;
      dispatch({ type: "ops-log", event: draft(e) });
      toast.show(said, () => dispatch({ type: "ops-unlog", seq }));
    },
    logMany: (list, said) => {
      const from = state.ops.next;
      list.forEach((x) => dispatch({ type: "ops-log",
        event: draft(x.e, x.by) }));
      toast.show(said, () => list.forEach((_x, i) => dispatch({
        type: "ops-unlog", seq: from + i })));
    },
    book: (t, e, said) => {
      const taskId = nextTaskId(state);
      const seq = state.ops.next;
      dispatch({ type: "task-assign", draft: { title: t.title,
        assigneeId: t.assigneeId, assignerId: c.viewer.me,
        dueDate: t.dueDate, linkedTo: null, createdBy: c.viewer.me,
        createdOn: c.asOf, note: t.note } });
      dispatch({ type: "ops-log", event: draft(e(taskId)) });
      toast.show(said, () => {
        dispatch({ type: "ops-unlog", seq });
        dispatch({ type: "task-unassign", id: taskId });
      });
      return taskId;
    },
  };
}

export function Page(p: { id: string; title: string; lede: string;
  state?: HeaderState | undefined;
  back?: { label: string; href: string };
  actions?: ReactNode; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className={s.page} aria-labelledby={p.id}>
      <PageHead id={p.id} title={p.title} lede={p.lede}
        state={p.state} back={p.back ?? { label: t("swIntelOps.insightTitle"),
          href: hrefOf("intel") }} actions={p.actions} />
      {p.children}
    </section>
  );
}

/** A page that does not exist or that this person may not open. */
export function NotAvailable() {
  const { t } = useLocale();
  return (
    <Page id="intel-na" title={t("swIntelOps.uiNotAvailable")}
      lede={t("swIntelOps.uiNaLede")}
      back={{ label: t("swIntelOps.homeLabel"), href: hrefOf("home") }}>
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swIntelOps.uiGoHome")}</a></p>
    </Page>
  );
}

/** The route of a module the company has not switched on. */
export function NotOn(p: { title: string; why: string; canSwitch: boolean }) {
  const { t } = useLocale();
  return (
    <Page id="intel-off"
      title={t("swIntelOps.uiNotOnTitle", { title: p.title })}
      lede={p.why}
      back={{ label: t("swIntelOps.homeLabel"), href: hrefOf("home") }}>
      {p.canSwitch ? (
        <p><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("intel", "ops-settings")}>
          {t("swIntelOps.uiOpenSwitches")}</a></p>
      ) : <p className={s.muted}>{t("swIntelOps.uiHrSwitches")}</p>}
    </Page>
  );
}

/** Headline figures that only inform: flat tiles, no control. */
export function Strip(p: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <li key={label}>
          <StatTile flat label={label} value={value} />
        </li>))}
    </ul>
  );
}

/**
 * What was read and what was inferred, shown beside every output. It
 * is information only, unless `linked` (it then holds a link).
 */
export function Basis(p: { children: ReactNode; linked?: boolean }) {
  return (
    <Card variant="flat" pad="sm" informational={p.linked !== true}
      container={p.linked === true}>
      <p className={s.meta}>{p.children}</p>
    </Card>
  );
}

/** The clash checker's warnings, with where each fact comes from. */
export function ClashNotes(p: { warnings: readonly ClashWarning[];
  name: (id: string) => string }) {
  const { t } = useLocale();
  if (p.warnings.length === 0) return null;
  return (
    <div role="status">
      <ul className={s.list} aria-label={t("swIntelOps.uiCalendarWarnings")}>
        {p.warnings.map((w) => (
          <Card as="li" key={w.rule} variant="tinted" tone="attention"
            pad="sm" informational>
            <p>{w.words}</p>
            {w.people !== undefined && (
              <p>{w.people.map(p.name).join(", ")}</p>)}
            <span className={s.warnSource}>{w.source}</span>
          </Card>))}
      </ul>
    </div>
  );
}

export const Pill = (p: { children: ReactNode; strong?: boolean }) => (
  <span className={`${s.pill} ${p.strong === true ? s.pillStrong : ""}`}>
    {p.children}</span>
);
