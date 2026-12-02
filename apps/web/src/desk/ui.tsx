import { useLocale } from "../i18n/LocaleProvider";
import { Fragment, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import type { MessageKey, Vars } from "../i18n/t";
import { useDemo } from "../demo/state";
import { nextTaskId } from "../demo/tasks-state";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import type { HeaderState } from "../ui/templates/StateWord";
import { useToast } from "../ui/Toast";
import { useDeskLite, type DeskCtx } from "./ctx";
import type { DeskDraft, DeskScalar } from "./log";
import s from "./desk.module.css";

/** The signed-in person's own steps, the way every desk page writes. */
export interface TaskDraftIn {
  title: string;
  assigneeId: string;
  dueDate: string;
  note: string;
}

export interface Fields {
  idea: string;
  kind: string;
  ref: string;
  note?: string;
  data?: Readonly<Record<string, DeskScalar>>;
}

export interface Do {
  /** Log a step and say so, with an undo on the toast. */
  log(f: Fields, said: string): void;
  /** Make a task (a person's "Book") and log the step that links it. */
  book(t: TaskDraftIn, f: Fields, said: string): string;
  /** Several steps at once, one toast, one undo for all of them. */
  logMany(list: readonly Fields[], said: string): void;
  /** Several tasks at once, one toast, one undo for all of them. */
  bookMany(list: readonly { t: TaskDraftIn; f: Fields }[], said: string)
    : void;
}

/**
 * One way to change anything on the desk: a step goes into the log as
 * the signed-in person on the demo's today, and the toast says so,
 * with an undo that takes the very same entry (and any task it made)
 * off. A booked task goes through the shared `task-assign`, so Home's
 * "To do" and "My tasks" show it: the desk keeps no list of its own.
 */
export function useDo(): Do {
  const { state, dispatch } = useDemo();
  const c = useDeskLite();
  const toast = useToast();
  const draft = (f: Fields, extra?: Record<string, DeskScalar>)
    : DeskDraft => ({ idea: f.idea, kind: f.kind, ref: f.ref,
    by: c.viewer.me, on: c.asOf, note: f.note ?? "",
    data: { ...(f.data ?? {}), ...(extra ?? {}) } });
  return {
    log: (f, said) => {
      const seq = state.desk.next;
      dispatch({ type: "desk-log", entry: draft(f),
        role: c.viewer.role });
      toast.show(said, () => dispatch({ type: "desk-unlog", seq }));
    },
    book: (t, f, said) => {
      const taskId = nextTaskId(state);
      const seq = state.desk.next;
      dispatch({ type: "task-assign", draft: { title: t.title,
        assigneeId: t.assigneeId, assignerId: c.viewer.me,
        dueDate: t.dueDate, linkedTo: null, createdBy: c.viewer.me,
        createdOn: c.asOf, note: t.note } });
      dispatch({ type: "desk-log", entry: draft(f, { taskId }),
        role: c.viewer.role });
      toast.show(said, () => {
        dispatch({ type: "desk-unlog", seq });
        dispatch({ type: "task-unassign", id: taskId });
      });
      return taskId;
    },
    logMany: (list, said) => {
      const from = state.desk.next;
      list.forEach((f) => dispatch({ type: "desk-log",
        entry: draft(f), role: c.viewer.role }));
      toast.show(said, () => list.forEach((_f, i) => dispatch({
        type: "desk-unlog", seq: from + i })));
    },
    bookMany: (list, said) => {
      const from = state.desk.next;
      const ids = list.map((_x, i) =>
        `task-new-${String(state.nextTask + i)}`);
      list.forEach((x, i) => {
        dispatch({ type: "task-assign", draft: { title: x.t.title,
          assigneeId: x.t.assigneeId, assignerId: c.viewer.me,
          dueDate: x.t.dueDate, linkedTo: null, createdBy: c.viewer.me,
          createdOn: c.asOf, note: x.t.note } });
        dispatch({ type: "desk-log", entry: draft(x.f,
          { taskId: ids[i]! }), role: c.viewer.role });
      });
      toast.show(said, () => list.forEach((_x, i) => {
        dispatch({ type: "desk-unlog", seq: from + i });
        dispatch({ type: "task-unassign", id: ids[i]! });
      }));
    },
  };
}

export function Page(p: { id: string; title: string; lede: string;
  back?: { label: string; href: string };
  state?: HeaderState;
  actions?: ReactNode; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className={s.page} aria-labelledby={p.id}>
      <PageHead id={p.id} title={p.title} lede={p.lede}
        back={p.back ?? { label: t("swDesk.uiHome"),
          href: hrefOf("home") }}
        state={p.state} actions={p.actions} />
      {p.children}
    </section>
  );
}

/** A page that does not exist or that this person may not open. */
export function NotAvailable() {
  const { t } = useLocale();
  return (
    <Page id="desk-na" title={t("swDesk.uiNaTitle")}
      lede={t("swDesk.uiNaLede")}>
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swDesk.uiGoHome")}</a></p>
    </Page>
  );
}

/** The route of a module this company has not switched on. */
export function NotOn(p: { title: string; why: string }) {
  const { t } = useLocale();
  return (
    <Page id="desk-off" title={t("swDesk.uiNotOn", { title: p.title })}
      lede={p.why}>
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swDesk.uiGoHome")}</a></p>
    </Page>
  );
}

/** A message whose placeholders hold elements (an amount, a link). */
export function Msg(p: { k: MessageKey; vars?: Vars;
  nodes: Record<string, ReactNode> }) {
  const { t } = useLocale();
  const marks = Object.fromEntries(Object.keys(p.nodes).map((n) =>
    [n, `\u0001${n}\u0001`]));
  const parts = t(p.k, { ...(p.vars ?? {}), ...marks })
    .split(/\u0001(\w+)\u0001/);
  return <>{parts.map((x, i) => i % 2 === 0 ? x
    : <Fragment key={x}>{p.nodes[x]}</Fragment>)}</>;
}

export function Strip(p: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <Card as="li" key={label} variant="flat" pad="sm" informational
          className={s.stat}>
          <span className={s.statValue}>{value}</span>
          <span className={s.statLabel}>{label}</span>
        </Card>))}
    </ul>
  );
}

/** What was read and what was inferred, shown beside every output. */
export function Basis(p: { children: ReactNode }) {
  return <p className={s.basis}>{p.children}</p>;
}

export function Pill(p: { children: ReactNode; strong?: boolean }) {
  return (
    <span className={`${s.pill} ${p.strong === true ? s.pillStrong : ""}`}>
      {p.children}
    </span>
  );
}

export type { DeskCtx };
