import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { BadgeCheck, ListChecks, UserRound } from "../../ui/kit/icons";
import { useDesk, type DeskCtx } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import s from "./Cover.module.css";
import { briefDoc } from "./doc";
import { absencesOf, IDEA, visibleAbsences, type Absence, type CoverTask }
  from "./model";

/**
 * `#/desk/cover`: who is away now or soon, what they leave open, and a
 * proposed colleague for each task. "Book the cover" makes one task per
 * open task for the colleague, with the brief in its note; nothing
 * changes the person's own tasks. A line manager sees their own team,
 * HR everyone; IT and employees none.
 */
export function Cover(p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDesk();
  const { state } = useDemo();
  const all = visibleAbsences(c, absencesOf(c, state));
  const [key] = p.rest;
  const shown = key === undefined ? all : all.filter((a) => a.key === key);
  const day = (iso: string): string => formatDate(iso, "en");
  return (
    <Page id="cover" title={t("swDesk.coverTitle")}
      state={{ word: all.length === 0 ? t("swW2F.coverNoOne")
        : t("swW2F.coverAwayN", { count: String(all.length) }) }}
      lede={t("swDesk.coverLede")}
      {...(key === undefined ? {} : { back: { label:
        t("swDesk.coverTitle"),
        href: hrefOf("desk", "cover") } })}>
      <div className={s.totals}>
        <StatTile flat icon={UserRound} label={t("swDesk.coverStatAway")}
          value={all.length} />
        <StatTile flat icon={ListChecks}
          label={t("swDesk.coverStatTasks")}
          value={all.reduce((n, a) => n + a.open, 0)} />
        <StatTile flat icon={BadgeCheck} label={t("swDesk.coverBooked")}
          value={all.reduce((n, a) => n + a.tasks.filter((t) =>
            t.bookedTaskId !== null).length, 0)} />
      </div>
      {shown.length === 0 ? (
        <p className={s.muted}>{t("swDesk.coverEmpty")}</p>
      ) : (
        <ul className={s.list} aria-label={t("swDesk.coverAbsences")}>
          {shown.map((a) => <AbsenceCard key={a.key} a={a} c={c}
            day={day} />)}
        </ul>)}
      <Basis>{t("swDesk.coverBasis")}</Basis>
    </Page>
  );
}

function AbsenceCard(p: { a: Absence; c: DeskCtx;
  day(iso: string): string }) {
  const { a, c } = p;
  const { t } = useLocale();
  const act = useDo();
  const can = !c.viewer.readOnly && a.state === "booked";
  const todo = a.tasks.filter((t) => t.backupId !== null &&
    t.bookedTaskId === null && !t.waived);
  const book = (): void => act.bookMany(todo.map((t) => ({
    t: { title: `Cover for ${c.name(a.employeeId)}: ${t.task.title}`,
      assigneeId: t.backupId!, dueDate: t.task.dueDate < a.from ? a.from
        : t.task.dueDate, note: `${c.name(a.employeeId)} is away ` +
        `${p.day(a.from)} to ${p.day(a.to)}. ${t.task.note}`.trim() },
    f: { idea: IDEA, kind: "cover-book", ref: a.key,
      data: { sourceId: t.task.id } } })),
  t("swDesk.coverToastBooked", { count: todo.length }));
  return (
    <Card as="li" container>
      <SectionHeader
        title={<a href={itemHref("desk", deskItemId("cover", a.key))}>
          {c.name(a.employeeId)}</a>}
        action={<StatusChip tone={a.state === "booked" ? "positive"
          : "attention"}>
          {a.state === "booked" ? t("swDesk.coverPillBooked")
            : t("swDesk.coverPillWaiting")}</StatusChip>} />
      <p className={s.meta}>{t("swDesk.coverAwayLine", { from: p.day(a.from),
        to: p.day(a.to), back: p.day(a.backOn) })}{" "}
        {a.tasks.length === 0 ? t("swDesk.coverNoTasks")
          : t("swDesk.coverOpenTasks", { count: a.tasks.length })}</p>
      {a.tasks.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t("swDesk.coverColTask")}</th>
              <th>{t("swDesk.coverColDue")}</th>
              <th>{t("swDesk.coverColProposed")}</th>
              <th>{t("swDesk.coverColStatus")}</th></tr></thead>
            <tbody>
              {a.tasks.map((t) => <TaskRow key={t.task.id} t={t} a={a}
                c={c} day={p.day} />)}
            </tbody>
          </table>
        </div>)}
      <div className={s.actions}>
        {can && todo.length > 0 && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={book}>
            {t("swDesk.coverBookBtn", { count: todo.length })}
          </button>)}
        {a.state === "waiting" && (
          <span className={s.meta}>{t("swDesk.coverWaitNote")}</span>)}
        <DownloadDoc filename={`cover-brief-${a.key}`}
          doc={() => briefDoc(c, a)} />
      </div>
    </Card>
  );
}

function TaskRow(p: { t: CoverTask; a: Absence; c: DeskCtx;
  day(iso: string): string }) {
  const act = useDo();
  const { t: row, a, c } = p;
  const { t } = useLocale();
  const status = row.bookedTaskId !== null ? t("swDesk.coverBooked")
    : row.waived ? t("swDesk.coverStatusDeclined")
      : row.backupId === null ? t("swDesk.coverStatusNone")
        : t("swDesk.coverStatusProposed");
  const can = !c.viewer.readOnly && row.bookedTaskId === null &&
    !row.waived;
  return (
    <tr>
      <td>{row.task.title}</td>
      <td>{p.day(row.task.dueDate)}
        <span className={s.meta}> {row.when === "before"
          ? t("swDesk.coverWhenBefore") : t("swDesk.coverWhenAway")}</span></td>
      <td>{row.backupId === null ? t("swDesk.coverNobody")
        : c.name(row.backupId)}
      <span className={s.meta}> {row.basis}</span></td>
      <td><StatusChip tone={row.bookedTaskId !== null ? "positive"
        : row.waived || row.backupId === null ? "neutral" : "info"}>
        {status}</StatusChip>
        {can && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act.log({ idea: IDEA, kind: "cover-waive",
              ref: a.key, data: { sourceId: row.task.id } },
            t("swDesk.coverToastDeclined"))}>
            {t("swDesk.coverDeclineBtn")}</button>)}</td>
    </tr>
  );
}
