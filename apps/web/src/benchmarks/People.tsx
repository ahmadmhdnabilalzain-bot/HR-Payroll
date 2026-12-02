import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { Avatar, Card, ProgressBar, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { pctText, placeOf, ratioText, type Place } from "./compa";
import { explainPlace } from "./explain";
import { NoSurvey, SampleNote, Tabs, Fig } from "./parts";
import { useBenchmarks, type BmApi } from "./useBenchmarks";
import type { WfPerson } from "../demo/data/intel-workforce-types";
import s from "./benchmarks.module.css";

/** Position in band is in tenths of a percent: 1000 is the top. */
const FULL = 1000;

/** A figure that opens its working, unless amounts are hidden (the
 * working holds the ratio in words, so it stays shut then). */
export function Working(p: { o: BmApi; person: WfPerson; place: Place;
  kind: "compa" | "position" }) {
  const { o, place: pl } = p;
  const text = p.kind === "compa" ? ratioText(pl.compa)
    : pctText(pl.position);
  if (amountsHidden(o.state)) return <Fig text={text} />;
  return (
    <ExplainLink explanation={explainPlace(p.person, pl, p.kind, o.say,
      o.day)}><Fig text={text} /></ExplainLink>);
}

/** `#/benchmarks/people`: each person against the matching band. */
export function People() {
  const o = useBenchmarks();
  const { say } = o;
  const rows = o.seed.people.map((p) => ({ p, pl: placeOf(p, o.bands) }));
  const placed = rows.filter((r) => r.pl !== null);
  const count = (w: Place["where"]): number =>
    placed.filter((r) => r.pl?.where === w).length;
  return (
    <section className={tpl.page} aria-labelledby="bm-h">
      <PageHead id="bm-h" title={say("people.title")}
        lede={say("people.lede")} />
      <Tabs current="people" />
      {o.bands.length === 0 ? <NoSurvey o={o} /> : (<>
        <SampleNote o={o} />
        <Card container className={s.block}>
          <p className={s.muted}>{amountsHidden(o.state)
            ? say("people.count0", { n: placed.length, all: rows.length })
            : say("people.count", { n: placed.length, all: rows.length,
              below: count("below"), above: count("above") })}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">{say("people.title")}
              </caption>
              <thead><tr>
                <th scope="col">{say("col.person")}</th>
                <th scope="col">{say("col.grade")}</th>
                <th scope="col" className={s.num}>{say("col.band")}</th>
                <th scope="col" className={s.num}>{say("col.compa")}</th>
                <th scope="col" className={s.num}>{say("col.position")}</th>
                <th scope="col">{say("col.where")}</th></tr></thead>
              <tbody>
                {rows.map(({ p, pl }) => (
                  <tr key={p.id}>
                    <th scope="row"><span className={s.personRow}>
                      <Avatar id={p.id} name={p.name} size={32} />
                      <span className={s.personText}>
                        <a className={s.person}
                          href={hrefOf("people", p.id)}>{p.name}</a>
                        <span className={s.muted}>{p.departmentText}</span>
                      </span></span></th>
                    <td>{p.gradeCode}</td>
                    {pl === null ? (
                      <td colSpan={4}>{say("people.noBand")}</td>) : (<>
                      <td className={s.num}><Money value={pl.band.min}
                        size="sm" />{" – "}<Money value={pl.band.max}
                        size="sm" /></td>
                      <td className={s.num}><Working o={o} person={p}
                        place={pl} kind="compa" /></td>
                      <td className={s.num}>
                        <Working o={o} person={p} place={pl}
                          kind="position" />
                        {amountsHidden(o.state) ? null : (
                          <span className={s.bar} aria-hidden="true">
                            <ProgressBar label={pctText(pl.position)}
                              max={FULL} size="sm"
                              value={Math.min(FULL,
                                Math.max(0, pl.position))} />
                          </span>)}
                      </td>
                      <td>{amountsHidden(o.state) ? null : (
                        <StatusChip tone={pl.where === "within"
                          ? "neutral" : "attention"}>
                          {say(`where.${pl.where}`)}</StatusChip>)}</td></>)}
                  </tr>))}
              </tbody>
            </table>
          </div>
          <p className={s.muted}>{say("people.basis")}</p>
        </Card>
      </>)}
    </section>
  );
}
