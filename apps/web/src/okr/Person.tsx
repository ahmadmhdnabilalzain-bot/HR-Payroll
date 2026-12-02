import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Empty, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { Avatar, Card, StatTile } from "../ui/kit";
import { CalendarCheck, ListChecks, Target, TriangleAlert }
  from "../ui/kit/icons";
import { NotAvailable } from "./NotAvailable";
import { okrHref } from "./parts";
import { ObjCard } from "./Overview";
import { atRisk, ownedBy, tally } from "./select";
import { useOkr } from "./store";
import s from "./Overview.module.css";

/**
 * `#/okr/me` and `#/okr/person/<id>`: a person's objectives. Their own
 * page also offers to draft the next ones. What the viewer may see of
 * someone else is decided by the visibility rule, so a stranger sees
 * the department work this person owns and nothing personal.
 */
export function Person(p: { id: string | "me" }) {
  const { t: tr } = useLocale();
  const { view, viewer, d } = useOkr();
  const id = p.id === "me" ? viewer.me : p.id;
  const who = d.people.person(id);
  if (who === null) return <NotAvailable />;
  const mine = id === viewer.me;
  const objs = ownedBy(view, id).sort((a, b2) =>
    (view.cycle(a.cycleId)?.state === "open" ? 0 : 1) -
    (view.cycle(b2.cycleId)?.state === "open" ? 0 : 1));
  const krs = objs.flatMap((o) => o.krs);
  const t = tally(objs, krs);
  return (
    <section className={tpl.page} aria-labelledby="per-h">
      <PageHead id="per-h"
        state={{ word: mine ? tr("swOkrOps.okrCisMine")
          : tr("swW2C.perReadOnly") }}
        title={mine ? tr("swOkrOps.okrPerMine") : who.name.en}
        face={mine ? undefined
          : <Avatar id={id} name={who.name.en} size={40} />}
        lede={mine ? tr("swOkrOps.okrPerLede") : `${who.role.en}, ${
          who.department.en}.`}
        back={{ label: tr("swOkrOps.okrObjectives"), href: okrHref() }}
        actions={mine && !viewer.readOnly ? (
          <a className={`${b.btn} ${b.primary}`} href={okrHref("new")}>
            {tr("swOkrOps.okrPerDraft")}</a>) : undefined} />
      <ul className={s.grid}>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrObjectives")}
            href={okrHref("report")}
            value={t.objectives} icon={Target} /></li>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrKeyResults")}
            href={okrHref("report")}
            value={t.krs} icon={ListChecks} /></li>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrAtRisk")}
            href={okrHref("checkins")}
            value={atRisk(krs).length} icon={TriangleAlert}
            tone="attention" /></li>
        <li className={s.tile}>
          <StatTile label={tr("swOkrOps.okrCheckInsDue")}
            href={okrHref("checkins")}
            value={t.due} icon={CalendarCheck} /></li>
      </ul>
      {objs.length === 0 ? (
        mine ? <Empty compact title={tr("swOkrOps.okrPerNone")} />
          : <Card pad="md" informational><p className={s.muted}>
            {tr("swOkrOps.okrPerHidden")}</p></Card>
      ) : (
        <ul className={s.list}>
          {objs.map((o) => <ObjCard key={o.id} o={o} />)}
        </ul>)}
    </section>
  );
}
