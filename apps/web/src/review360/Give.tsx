import { useState } from "react";
import { formatDate } from "../i18n/format";
import { Card } from "../ui/kit";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { competencyWord } from "./explain";
import { COMPETENCIES, SCALE, type Comments, type Competency, type Scores }
  from "./model";
import { reviewHref, use360, useDo360 } from "./store";
import { requestsFor, subjectOf } from "./view";
import { useW } from "./words";
import type { Words } from "./words";
import s from "./review360.module.css";

const ASK: Record<Competency, keyof Words> = {
  communication: "askCommunication", teamwork: "askTeamwork",
  ownership: "askOwnership", quality: "askQuality", support: "askSupport" };

/**
 * `#/review360/give/<cycle>/<person>`: the short questionnaire a
 * rater answers: five competencies, each rated 1 to 5 with an optional
 * line. A rater sees only their own answer, and may change it until
 * the cycle closes.
 */
export function Give(p: { cycleId: string; subjectId: string }) {
  const { w, f, lang } = useW();
  const { cycles, viewer, name, d } = use360();
  const run = useDo360();
  const mine = requestsFor(cycles, viewer.me).find((r) =>
    r.cycleId === p.cycleId && r.subjectId === p.subjectId);
  const c = cycles.find((x) => x.id === p.cycleId);
  const v = subjectOf(cycles, p.cycleId, p.subjectId);
  const was = v?.answers.find((a) => a.raterId === viewer.me);
  const [scores, setScores] = useState<Scores>(was?.scores ?? {});
  const [lines, setLines] = useState<Comments>(was?.comments ?? {});
  const [editing, setEditing] = useState(was === undefined);
  if (mine === undefined || c === undefined || viewer.readOnly) {
    return <Outside />;
  }
  const who = name(p.subjectId);
  const complete = COMPETENCIES.every((k) => scores[k] !== undefined);
  const closed = c.state === "closed";
  const send = (): void => {
    if (!complete) return;
    run({ kind: "answer", cycleId: c.id, subjectId: p.subjectId,
      raterId: viewer.me, scores, comments: Object.fromEntries(
        Object.entries(lines).filter(([, t]) => t.trim() !== "")) },
    w.sent);
    setEditing(false);
  };
  return (
    <section className={s.page} aria-labelledby="r3g-h">
      <PageHead id="r3g-h" title={f("giveHead", { name: who })}
        back={{ label: w.navRequests, href: reviewHref("requests") }}
        lede={w.giveLede} />
      <p className={s.muted}>{mine.group === "manager" ? w.named : w.anon}
      </p>
      {closed && <p className={s.flag}>{w.closedAlready}</p>}
      {!editing || closed ? (
        <Card pad="md">
          <p>{w.sent}</p>
          <p className={s.muted}>{f("sentOn", { date: formatDate(
            was?.on ?? d.people.asOf, lang) })}</p>
          {!closed && (
            <div>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setEditing(true)}>{w.change}</button>
            </div>)}
        </Card>) : (
        <Card pad="md">
        <form className={s.block} onSubmit={(e) => {
          e.preventDefault();
          send();
        }}>
          {COMPETENCIES.map((k) => (
            <div key={k} className={s.ask}>
              <fieldset className={s.scale}>
                <legend className="label">{competencyWord(w, k)}.
                  {" "}{w[ASK[k]]}</legend>
                {SCALE.map((n) => (
                  <label key={n}>
                    <input type="radio" name={`r3-${k}`} value={n}
                      aria-label={`${f("rate", { competency:
                        competencyWord(w, k) })} ${String(n)}`}
                      checked={scores[k] === n}
                      onChange={() => setScores({ ...scores, [k]: n })} />
                    {n}
                  </label>))}
              </fieldset>
              <div className={s.field}>
                <label htmlFor={`r3-t-${k}`}>{f("line",
                  { competency: competencyWord(w, k) })}</label>
                <textarea id={`r3-t-${k}`} value={lines[k] ?? ""}
                  onChange={(e) => setLines({ ...lines,
                    [k]: e.target.value })} />
              </div>
            </div>))}
          {!complete && <p className={s.muted}>{w.needAll}</p>}
          <div>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!complete}>{w.send}</button>
          </div>
        </form>
        </Card>)}
    </section>
  );
}
