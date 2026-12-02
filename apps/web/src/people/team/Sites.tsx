import { useDemo } from "../../demo/state";
import { Card, ProgressBar } from "../../ui/kit";
import { RecordTabs } from "../../ui/templates";
import { fill, W } from "./words";
import s from "./team.module.css";

/**
 * P07, Staff across the group: three figures, then one tab for each
 * site listing its departments, biggest first, with a bar.
 */
export function Sites() {
  const { data } = useDemo();
  const sites = data.team.sites();
  const ov = data.team.overview();
  const depts = new Set(sites.flatMap((x) =>
    x.byDepartment.map((d) => d.departmentId)));
  const w = W.sites;
  return (
    <RecordTabs title={w.title}
      lede={`${w.lede} ${fill(W.overview.asOf, { date: ov.asOf.display })}.`}
      stats={[{ label: W.overview.figure, value: ov.headcount },
        { label: w.siteCount, value: sites.length },
        { label: w.deptCount, value: depts.size }]}
      tabs={sites.map((x) => ({ id: x.location, label: x.locationText,
        render: () => {
          const most = Math.max(1, ...x.byDepartment.map((d) => d.count));
          return (
            <Card as="div" container pad="none">
              <p className={s.note}>{x.text}</p>
              <ul className={s.group}>
                {[...x.byDepartment].sort((a, b) => b.count - a.count)
                  .map((d) => (
                    <li key={d.departmentId} className={s.line}
                      data-plain="true">
                      <span className={s.lineMain}>
                        <span>{d.departmentText}</span>
                      </span>
                      <span className={s.barCell}>
                        <ProgressBar label={String(d.count)} max={100}
                          value={d.count * 100 / most} size="sm" />
                        <span className="tabular">{String(d.count)}</span>
                      </span>
                      <span />
                    </li>
                  ))}
              </ul>
            </Card>
          );
        } }))} />
  );
}
