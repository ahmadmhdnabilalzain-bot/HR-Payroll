import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { Explainable } from "../components/explain/Explain";
import { Card, StatTile } from "../ui/kit";
import { FileText } from "../ui/kit/icons";
import { Guide, PageFoot, PageHead } from "../ui/templates";
import { explainCount } from "./explain";
import { countByKind, readGaps } from "./gaps";
import { teamGaps } from "./model";
import { kindWord, useSay } from "./words";
import s from "./docgaps.module.css";

/** A line manager's page: counts by kind for the team, no names. */
export function Team() {
  const say = useSay();
  const { data, state } = useDemo();
  const r = useMemo(() => readGaps(data, state), [data, state]);
  const gaps = teamGaps(data, state, r.ev.gaps);
  const by = [...countByKind(gaps)];
  const total = explainCount(say, "team:all", say("teamTitle"),
    say("explainSubject"), gaps.length, by.length === 0
      ? [{ text: say("eMissing"), n: 0, op: "add" }]
      : by.map(([k, n]) => ({ text: kindWord(say, k), n, op: "add" })),
    [], say("eFromDocs"));
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="dg-h">
      <PageHead id="dg-h" title={say("teamTitle")}
        lede={say("teamLede")} />
      <StatTile icon={FileText} label={say("eMissing")}
        value={<Explainable explanation={total}>
          <strong data-testid="dg-team-total">{gaps.length}</strong>
        </Explainable>} />
      {by.length === 0 ? (
        <div data-testid="dg-team-none">
          <Guide title={say("gT")} why={say("gW")}
          steps={[say("g1"), say("g2"), say("g3")]} /></div>
      ) : (
        <Card container>
          <ul className={s.list} data-testid="dg-team">
            {by.map(([k, n]) => (
              <li key={k} className={s.line}>
                <span>{kindWord(say, k)}</span>
                <Explainable explanation={explainCount(say, `team:${k}`,
                  say("eTeam", { kind: kindWord(say, k) }),
                  say("explainSubject"), n, [{ text: say("eTeam",
                    { kind: kindWord(say, k) }), n, op: "add" }], [],
                  say("eFromDocs"))}><strong>{n}</strong></Explainable>
              </li>))}
          </ul>
        </Card>)}
      <PageFoot />
    </section>
  );
}
