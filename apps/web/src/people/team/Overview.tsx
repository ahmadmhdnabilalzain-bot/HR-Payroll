import { useDemo } from "../../demo/state";
import { Icon } from "../../ui/Icon";
import { RecordTabs } from "../../ui/templates";
import { growthHref, profileHref, teamHref } from "./common";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./team.module.css";

/**
 * P01, People overview: three figures, then two tabs. "This month" is
 * what changed, each line a link to where it lives; "Departments" is
 * the head count and open seats for each.
 */
export function Overview() {
  const { data } = useDemo();
  const ov = data.team.overview();
  const seats = data.team.seats();
  const probation = data.team.probation().find((x) =>
    x.status === "in-progress");
  const soon = data.team.positions().find((x) => x.pendingHire !== null);
  const open = seats.reduce((n, d) => n + d.vacant + d.onHold, 0);
  const { t } = useLocale();
  return (
    <RecordTabs title={t("team.ovTitle")}
      lede={`${t("team.ovAsOf", { date: ov.asOf.display })}. ` +
        `${ov.headcountText}.`}
      stats={[{ label: t("team.ovFigure"), value: ov.headcount },
        { label: t("team.ovOpen"), value: open },
        { label: t("team.ovProbation"), value: ov.onProbation }]}
      tabs={[
        { id: "month", label: t("team.ovMonth"), render: () => (
          <ul className={s.group}>
            {ov.joinedThisMonth.map((x) => (
              <Line key={x.employeeId} href={profileHref(x.employeeId)}
                title={t("team.ovJoined", { name: x.name })}
                sub={t("team.ovOn", { date: x.on.display })} />
            ))}
            {ov.leftThisMonth.map((x) => (
              <Line key={x.employeeId} href={profileHref(x.employeeId)}
                title={t("team.ovLeft", { name: x.name })}
                sub={t("team.ovOn", { date: x.on.display })} />
            ))}
            {soon !== undefined && (
              <Line href={teamHref("positions")}
                title={soon.pendingHire ?? ""} sub={t("team.ovSeatsLine")} />
            )}
            {probation !== undefined && (
              <Line href={growthHref("probation")}
                title={t("team.ovInProbation",
                  { name: probation.employeeName })}
                sub={t("team.ovDecideBy",
                  { date: probation.decideBy.display })} />
            )}
            <Line href={teamHref("positions")} title={t("team.ovVacancies")}
              sub={t("team.ovSeatsLine")} value={String(ov.openVacancies)} />
          </ul>) },
        { id: "depts", label: t("team.ovDept"), render: () => (
          <ul className={s.group}>
            {seats.map((d) => (
              <Line key={d.departmentId} href={teamHref("positions")}
                title={d.departmentText}
                sub={d.vacant + d.onHold === 0 ? t("team.ovNone")
                  : t("team.ovOpenOf", { n: d.vacant + d.onHold,
                    count: d.vacant + d.onHold })}
                value={String(d.filled)} />
            ))}
          </ul>) },
      ]} />
  );
}

function Line(p: { href: string; title: string; sub: string;
  value?: string }) {
  return (
    <li>
      <a className={s.line} href={p.href}>
        <span className={s.lineMain}>
          <span>{p.title}</span>
          <small>{p.sub}</small>
        </span>
        <span className={s.lineValue}>{p.value ?? ""}</span>
        <span className={s.chev} aria-hidden="true">
          <Icon name="chevronEnd" size={16} />
        </span>
      </a>
    </li>
  );
}
