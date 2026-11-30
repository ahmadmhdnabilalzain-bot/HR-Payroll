import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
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
      <Strip items={[[t("swDesk.accessStatLeaving"), all.length],
        [t("swDesk.accessStatOpen"), all.reduce((n, x) => n + x.open, 0)],
        [t("swDesk.accessStatLate"), all.filter((x) =>
          x.late).length]]} />
      {shown.length === 0 ? (
        <p className={s.muted}>{t("swDesk.accessEmpty")}</p>
      ) : (
        <ul className={s.list} aria-label={t("swDesk.accessListLabel")}>
          {shown.map((x) => <Card key={x.employeeId} x={x} />)}
        </ul>)}
      <Basis>{t("swDesk.accessBasis")}</Basis>
    </Page>
  );
}

function Card(p: { x: Leaver }) {
  const { x } = p;
  const { t } = useLocale();
  const c = useDeskLite();
  const act = useDo();
  const it = c.viewer.role === "it";
  const day = (iso: string): string => formatDate(iso, "en");
  const open = x.systems.filter((y) => y.state === "open");
  const task = reviewTask(x, c.asOf);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{it ? x.name : (
          <a href={itemHref("desk", deskItemId("access", x.employeeId))}>
            {x.name}</a>)}</h2>
        <Pill strong={x.late}>{x.open === 0 ? t("swDesk.accessPillClosed")
          : x.late ? t("swDesk.accessPillLate")
            : t("swDesk.accessPillOpen")}</Pill>
      </div>
      <p className={s.meta}>{t(x.stage === "leaving"
        ? "swDesk.accessMetaLeaving" : "swDesk.accessMetaLeft",
      { role: x.role, day: day(x.lastDay) })}</p>
      <ul className={s.choices} aria-label={t("swDesk.accessSystemsFor",
        { name: x.name })}>
        {x.systems.map((y) => (
          <li key={y.system.id} className={s.check}>
            <span>{y.system.name}
              <span className={s.meta}> {y.system.owner}</span></span>
            {y.state === "closed" ? (
              <Pill strong>{t("swDesk.accessClosedOn",
                { day: day(y.closedOn!) })}</Pill>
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
            <Pill>{t("swDesk.accessBookedPill")}</Pill>)}
        </div>)}
    </li>
  );
}
