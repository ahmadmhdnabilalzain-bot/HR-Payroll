import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import {
  Avatar, Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { Clock, ListChecks, LogOut } from "../../ui/kit/icons";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import s from "./Access.module.css";
import { accessDoc } from "./doc";
import { IDEA, leaversOf, reviewTask, type Leaver } from "./model";

/**
 * `#/desk/access`: for each person who is leaving or has just left,
 * the company's own systems they must lose, and the equipment IT still
 * shows as held. A person marks a system closed once it is; one tap
 * books the access review for IT. It covers company systems only:
 * nothing here reads a personal account or a private message. No pay is
 * read.
 */
export function Access(p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const { state } = useDemo();
  const all = leaversOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all
    : all.filter((x) => x.employeeId === id);
  return (
    <Page id="access" title={t("swDesk.accessTitle")}
      lede={t("swDesk.accessLede")}
      {...(id === undefined ? {} : { back: { label: t("swDesk.accessBack"),
        href: hrefOf("desk", "access") } })}
      actions={<DownloadDoc filename="access-review"
        doc={() => accessDoc(all, c.asOf)} />}>
      <div className={s.totals}>
        <StatTile flat icon={LogOut}
          label={t("swDesk.accessStatLeaving")} value={all.length} />
        <StatTile flat icon={ListChecks}
          label={t("swDesk.accessStatOpen")}
          value={all.reduce((n, x) => n + x.open, 0)} />
        <StatTile flat icon={Clock} tone="attention"
          label={t("swDesk.accessStatLate")}
          value={all.filter((x) => x.late).length} />
      </div>
      {shown.length === 0 ? (
        <p className={s.muted}>{t("swDesk.accessEmpty")}</p>
      ) : (
        <ul className={s.list} aria-label={t("swDesk.accessListLabel")}>
          {shown.map((x) => <LeaverCard key={x.employeeId} x={x} />)}
        </ul>)}
      <Basis>{t("swDesk.accessBasis")}</Basis>
    </Page>
  );
}

function LeaverCard(p: { x: Leaver }) {
  const { x } = p;
  const { t } = useLocale();
  const c = useDeskLite();
  const act = useDo();
  const it = c.viewer.role === "it";
  const day = (iso: string): string => formatDate(iso, "en");
  const open = x.systems.filter((y) => y.state === "open");
  const task = reviewTask(x, c.asOf);
  const tone = x.open === 0 ? "positive"
    : x.late ? "attention" : "neutral";
  const word = x.open === 0 ? t("swDesk.accessPillClosed")
    : x.late ? t("swDesk.accessPillLate")
      : t("swDesk.accessPillOpen");
  return (
    <Card as="li" container>
      <SectionHeader
        title={(
          <span className={s.who}>
            <Avatar id={x.employeeId} name={x.name} size={32} />
            {it ? x.name : (
              <a href={itemHref("desk", deskItemId("access",
                x.employeeId))}>{x.name}</a>)}
          </span>)}
        action={<StatusChip tone={tone}>{word}</StatusChip>} />
      <p className={s.meta}>{t(x.stage === "leaving"
        ? "swDesk.accessMetaLeaving" : "swDesk.accessMetaLeft",
      { role: x.role, day: day(x.lastDay) })}</p>
      <ul className={s.systems} aria-label={t("swDesk.accessSystemsFor",
        { name: x.name })}>
        {x.systems.map((y) => (
          <li key={y.system.id} className={s.row}>
            <span className={s.name}>{y.system.name}
              <span className={s.owner}> {y.system.owner}</span></span>
            {y.state === "closed" ? (
              <StatusChip tone="positive">{t("swDesk.accessClosedOn",
                { day: day(y.closedOn!) })}</StatusChip>
            ) : (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act.log({ idea: IDEA, kind: "access-close",
                  ref: x.employeeId, data: { system: y.system.id } },
                t("swDesk.accessToastClosed"))}>
                {t("swDesk.accessMarkOne", { system: y.system.name })}
              </button>)}
          </li>))}
      </ul>
      {x.equipment.length > 0 && (
        <p className={s.meta}>{t("swDesk.accessEquipment", { list:
          x.equipment.map((a) => `${a.tag} ${a.model.name}`)
            .join("; ") })}</p>)}
      {open.length > 0 && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.logMany(open.map((y) => ({ idea: IDEA,
              kind: "access-close", ref: x.employeeId,
              data: { system: y.system.id } })),
            t("swDesk.accessToastMany", { n: open.length }))}>
            {t("swDesk.accessMarkAll", { n: open.length })}</button>
          {x.reviewTaskId === null && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.book({ title: task.title,
                assigneeId: personFor(c.d, "it"), dueDate: task.dueDate,
                note: task.note }, { idea: IDEA, kind: "access-review",
                ref: x.employeeId }, t("swDesk.accessToastBooked"))}>
              {t("swDesk.accessBookBtn")}</button>)}
          {x.reviewTaskId !== null && (
            <StatusChip tone="info">
              {t("swDesk.accessBookedPill")}</StatusChip>)}
        </div>)}
    </Card>
  );
}
