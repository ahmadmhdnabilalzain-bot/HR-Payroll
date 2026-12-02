import { ExplainLink } from "../components/explain";
import { aggregate, type Means } from "./aggregate";
import { competencyWord, groupExplanation, overallExplanation }
  from "./explain";
import { COMPETENCIES, type CycleView360, type SubjectView }
  from "./model";
import { groupWord, use360 } from "./store";
import { Card, SectionHeader } from "../ui/kit";
import { useW } from "./words";
import s from "./review360.module.css";

function MeanList(p: { means: Means }) {
  const { w } = useW();
  return (
    <ul className={s.means}>
      {COMPETENCIES.map((c) => {
        const x = p.means.by[c];
        return (
          <li key={c}>
            <span>{competencyWord(w, c)}</span>
            <span className="tabular">{x === null ? "-" : x}</span>
            <span className={s.bar} aria-hidden="true">
              <i style={{ inlineSize: `${((x ?? 0) / 5) * 100}%` }} />
            </span>
          </li>);
      })}
    </ul>
  );
}

function Quotes(p: { lines: readonly string[] }) {
  const { w } = useW();
  return p.lines.length === 0 ? <p className={s.muted}>{w.noComments}</p>
    : <>{p.lines.map((t, i) => <p key={i} className={s.quote}>{t}</p>)}</>;
}

/**
 * The aggregate for one person. The manager's feedback is named; a
 * group of peers, direct reports or others is shown only when enough
 * of its raters have answered, otherwise it is not shown and its
 * comments are withheld. Every figure opens the explain drawer, which
 * shows how many raters stand behind it and never who they were.
 */
export function ResultView(p: { c: CycleView360; v: SubjectView }) {
  const { w, f } = useW();
  const { name } = use360();
  const a = aggregate(p.v, p.c.minRaters);
  const who = name(p.v.subjectId);
  const empty = a.manager === null && a.overall === null &&
    a.groups.every((g) => g.answered === 0);
  return (
    <Card as="section" labelledBy="r3x-h" pad="md" className={s.block}>
      <SectionHeader level={2} id="r3x-h" title={w.resultHead} />
      {p.c.state === "open" && <p className={s.muted}>{w.stillOpen}</p>}
      {empty && <p>{w.noAnswers}</p>}
      {a.overall !== null && (
        <Card variant="flat" pad="md">
          <span className={s.muted}>{w.overall}</span>
          <ExplainLink explanation={overallExplanation(w, p.c.id,
            p.v.subjectId, who, a)}>
            <span className={s.big}>{f("overallLine", {
              score: a.overall.all ?? 0, n: a.overallRaters })}</span>
          </ExplainLink>
          <MeanList means={a.overall} />
          <span className={s.muted}>{w.overallNote}</span>
        </Card>)}
      <div className={s.cards}>
        {(a.manager !== null || a.managerWaiting) && (
          // Information only: the manager's answers, named by design.
          <Card variant="flat" pad="md" informational>
            <SectionHeader level={3} title={w.mgrHead} />
            {a.manager === null ? <p className={s.muted}>{w.mgrWaiting}</p>
              : (
                <>
                  <strong>{name(a.manager.raterId)}</strong>
                  <MeanList means={a.manager.means} />
                  <Quotes lines={Object.values(a.manager.answer.comments)
                    .filter((x) => x.trim() !== "")} />
                </>)}
          </Card>)}
        {a.groups.filter((g) => g.chosen > 0 || g.answered > 0)
          .map((g) => (
            // A group held back (fewer than the minimum) has nothing to
            // open; a shown one holds its own explain link.
            <Card key={g.group} variant="flat" pad="md"
              informational={!(g.shown && g.means !== null)}>
              <SectionHeader level={3} title={groupWord(w, g.group)} />
              {g.shown && g.means !== null ? (
                <>
                  <ExplainLink explanation={groupExplanation(w, p.c.id,
                    p.v.subjectId, who, groupWord(w, g.group), g,
                    a.min)}>
                    {f("groupLine", { score: g.means.all ?? 0,
                      n: g.answered })}
                  </ExplainLink>
                  <MeanList means={g.means} />
                  <strong>{w.comments}</strong>
                  <Quotes lines={g.comments} />
                </>) : <p className={s.muted}>{f("hidden", { min: a.min })}
              </p>}
            </Card>))}
      </div>
    </Card>
  );
}
