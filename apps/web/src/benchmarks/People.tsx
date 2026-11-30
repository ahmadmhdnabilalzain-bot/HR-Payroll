import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import { pctText, placeOf, ratioText, type Place } from "./compa";
import { explainPlace } from "./explain";
import { NoSurvey, SampleNote, Tabs, Fig } from "./parts";
import { useBenchmarks, type BmApi } from "./useBenchmarks";
import type { WfPerson } from "../demo/data/intel-workforce-types";
import s from "./benchmarks.module.css";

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
    <section className={s.page} aria-labelledby="bm-h">
      <PageHead id="bm-h" title={say("people.title")}
        lede={say("people.lede")} />
      <Tabs current="people" />
      {o.bands.length === 0 ? <NoSurvey o={o} /> : (<>
        <SampleNote o={o} />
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
                  <th scope="row"><a className={s.person}
                    href={hrefOf("people", p.id)}>{p.name}</a>
                    <span className={s.muted}>{p.departmentText}</span></th>
                  <td>{p.gradeCode}</td>
                  {pl === null ? (
                    <td colSpan={4}>{say("people.noBand")}</td>) : (<>
                    <td className={s.num}><Money value={pl.band.min}
                      size="sm" />{" – "}<Money value={pl.band.max}
                      size="sm" /></td>
                    <td className={s.num}><Working o={o} person={p}
                      place={pl} kind="compa" /></td>
                    <td className={s.num}><Working o={o} person={p}
                      place={pl} kind="position" /></td>
                    <td>{amountsHidden(o.state) ? null : (
                      <span className={`${s.mark} ${pl.where === "within"
                        ? "" : s.markStrong}`}>{say(`where.${pl.where}`)}
                      </span>)}</td></>)}
                </tr>))}
            </tbody>
          </table>
        </div>
        <p className={s.muted}>{say("people.basis")}</p>
      </>)}
    </section>
  );
}
