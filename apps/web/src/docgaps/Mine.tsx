import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Explainable } from "../components/explain/Explain";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Guide, PageFoot, PageHead } from "../ui/templates";
import { explainCount } from "./explain";
import { readGaps } from "./gaps";
import { ownGaps } from "./model";
import { kindWord, useSay } from "./words";
import s from "./docgaps.module.css";

/** `#/docgaps/mine`: what the company asks of me and is not on file. */
export function Mine() {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const r = useMemo(() => readGaps(data, state), [data, state]);
  const me = personFor(data, state.role);
  const mine = ownGaps(data, state, r.ev.gaps);
  const waived = r.ev.waived.filter((g) => g.employeeId === me);
  const ex = explainCount(say, `mine:${me}`, say("mineTitle"),
    say("explainSubject"), mine.length, [{ text: say("eMissing"),
      n: mine.length, op: "add" }], [], say("eFromDocs"));
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="dg-h">
      <PageHead id="dg-h" title={say("mineTitle")}
        lede={say("mineLede")} />
      <p className={s.counts} data-testid="dg-mine-count">
        <Explainable explanation={ex}><strong>{mine.length}</strong>
        </Explainable></p>
      {mine.length === 0 ? (
        <div data-testid="dg-mine-none">
          <Guide title={say("gT")} why={say("gW")}
          steps={[say("g1"), say("g2"), say("g3")]} /></div>
      ) : (
        <ul className={s.list} data-testid="dg-mine">
          {mine.map((g) => (
            <li key={g.kind} className={s.line}>
              <strong>{kindWord(say, g.kind)}</strong>
              <span className={s.lineEnd}>{say("since",
                { day: formatDate(g.since, lang) })}</span>
            </li>))}
        </ul>)}
      {waived.map((g) => (
        <p key={g.kind} className={s.muted}>{say("mineWaived",
          { kind: kindWord(say, g.kind) })}</p>))}
      <PageFoot />
    </section>
  );
}
