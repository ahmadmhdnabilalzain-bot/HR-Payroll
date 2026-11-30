import { ExplainLink } from "../../components/explain";
import { useDemo } from "../../demo/state";
import { itemHref } from "../../item/href";
import { PageHead } from "../../ui/templates";
import { hubHref, screenHref } from "../nav";
import { explainRank } from "../rank/explain";
import { totalText, type RankRow } from "../rank/rank";
import { rankingOf, rankReqs, type Ranking as R } from "../rank/view";
import { Scroll } from "../Scroll";
import s from "../recruiting.module.css";
import { Weights } from "./Weights";
import { useSay, type AtsKey, type Say } from "./words";

/**
 * Rank candidates (`#/people/recruiting/ranking[/<requisition>]`): the
 * candidates of one requisition ordered by its weights, each total with
 * its working in the explain drawer. HR and the General Manager set
 * the weights; a manager sees the ranking of their own requisitions.
 */
export function Ranking(p: { reqKey: string | undefined }) {
  const { data, state } = useDemo();
  const say = useSay();
  const reqs = rankReqs(data, state);
  const back = { label: say("back"), href: hubHref() };
  if (p.reqKey === undefined) {
    return (
      <section className={s.page} aria-labelledby="rk-h">
        <PageHead id="rk-h" title={say("rank.title")}
          lede={say("rank.lede")} back={back} />
        {reqs.length === 0 ? <p className={s.quiet}>{say("rank.noReq")}</p>
          : (
          <div className={s.group}>
            <h2 className={s.h3}>{say("rank.pick")}</h2>
            <ul className={s.chain}>
              {reqs.map((r) => (
                <li key={r.key}><a href={screenHref("ranking", r.key)}>
                  {r.title}</a><span className={s.quiet}>{say("rank.seats",
                  { n: r.headcount, dept: r.departmentText })}</span></li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }
  const req = reqs.find((r) => r.key === p.reqKey);
  if (req === undefined) {
    return (
      <section className={s.page} aria-labelledby="rk-h">
        <PageHead id="rk-h" title={say("rank.title")} back={back} />
        <p className={s.quiet}>{say("rank.missing")}</p>
      </section>
    );
  }
  const ranking = rankingOf(data, state, req);
  return (
    <section className={s.page} aria-labelledby="rk-h">
      <PageHead id="rk-h" title={say("rank.titleOf", { title: req.title })}
        lede={say("rank.lede")} back={{ label: say("rank.title"),
          href: screenHref("ranking") }} />
      <Table ranking={ranking} say={say} />
      <Weights reqKey={req.key} title={req.title} />
    </section>
  );
}

const FROM: Record<string, AtsKey> = { saved: "from.saved",
  seeded: "from.seeded", none: "from.none" };

function Table(p: { ranking: R; say: Say }) {
  const { ranking: k, say } = p;
  if (k.rows.length === 0) return <p className={s.quiet}>{say("rank.none")}</p>;
  const ctx = (r: RankRow) => ({ say, weights: k.weights.weights,
    set: k.weights.set !== null, skillCount: k.skills.length,
    from: k.from[r.input.id] ?? "none" });
  return (
    <div className={s.group}>
      <Scroll label={say("rank.title")}>
        <table className={s.table}>
          <thead><tr>
            <th scope="col" className={s.num}>{say("rank.colPlace")}</th>
            <th scope="col">{say("rank.colCand")}</th>
            <th scope="col" className={s.num}>{say("rank.colSkills")}</th>
            <th scope="col" className={s.num}>{say("rank.colYears")}</th>
            <th scope="col" className={s.num}>{say("rank.colEdu")}</th>
            <th scope="col" className={s.num}>{say("rank.colInt")}</th>
            <th scope="col" className={s.num}>{say("rank.colTotal")}</th>
            <th scope="col">{say("rank.colCv")}</th></tr></thead>
          <tbody>
            {k.rows.map((r) => (
              <tr key={r.input.id} data-cand={r.input.id}>
                <td className={s.num}>{r.place}{r.tied
                  ? ` (${say("rank.tied")})` : ""}</td>
                <th scope="row"><a href={itemHref("rec-candidate",
                  r.input.id)}>{r.input.name}</a></th>
                <td className={s.num}>{r.points.skills}</td>
                <td className={s.num}>{r.points.years}</td>
                <td className={s.num}>{r.points.education}</td>
                <td className={s.num}>{r.points.interview}</td>
                <td className={s.num}><ExplainLink explanation={explainRank(
                  r, ctx(r))}>{totalText(r.total)}</ExplainLink></td>
                <td>{say(FROM[k.from[r.input.id] ?? "none"]!)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <p className={s.quiet}>{say("rank.tie")}</p>
    </div>
  );
}
