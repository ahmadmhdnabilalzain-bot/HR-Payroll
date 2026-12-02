import { Card } from "../ui/kit";
import { LEVELS, type GridView, type Level } from "./model";
import { boxKey, inBox, type BoxKey } from "./ninebox";
import type { Words } from "./words";
import s from "./review360.module.css";

const LEVEL_WORD = (w: Words, n: Level): string =>
  ({ 1: w.level1, 2: w.level2, 3: w.level3 })[n];

const NAME: Record<BoxKey, [keyof Words, keyof Words]> = {
  futureLeader: ["boxFutureLeader", "meanFutureLeader"],
  growthTalent: ["boxGrowthTalent", "meanGrowthTalent"],
  roughDiamond: ["boxRoughDiamond", "meanRoughDiamond"],
  highPerformer: ["boxHighPerformer", "meanHighPerformer"],
  core: ["boxCore", "meanCore"], inconsistent: ["boxInconsistent",
    "meanInconsistent"], trustedExpert: ["boxTrustedExpert",
    "meanTrustedExpert"], effective: ["boxEffective", "meanEffective"],
  watch: ["boxWatch", "meanWatch"] };

/** The name of a box, in words. */
export const boxWord = (w: Words, pot: Level, perf: Level): string =>
  w[NAME[boxKey(pot, perf)][0]];

export const levelWord = LEVEL_WORD;

/**
 * The grid: potential up, performance across. Each box says what it
 * means, how many people are in it and who. It is a read-only picture:
 * people are placed with the labelled selects below it, so nothing
 * here needs a pointer drag.
 */
export function NineGrid(p: { g: GridView; w: Words;
  nameOf(id: string): string; visible(id: string): boolean }) {
  const { g, w } = p;
  return (
    <div className={s.gridWrap}>
      <div className={s.axisY} aria-hidden="true">
        {[...LEVELS].reverse().map((n) => (
          <span key={n}>{w.axisPot}: {LEVEL_WORD(w, n)}</span>))}
      </div>
      <ul className={s.grid} aria-label={w.gridLabel}>
        {[...LEVELS].reverse().flatMap((pot) => LEVELS.map((perf) => {
          const ids = inBox(g, pot, perf).filter(p.visible);
          const [name, mean] = NAME[boxKey(pot, perf)];
          return (
            <li key={`${pot}${perf}`} className={s.cell}
              data-n={ids.length} data-box={boxKey(pot, perf)}>
              <Card variant="flat" pad="md" informational
                className={s.cellBox}>
                <h3>{w[name]}, {ids.length}</h3>
                <p className={s.cellMean}>{w[mean]}</p>
                <p className={s.cellMean}>{w.axisPerf}: {LEVEL_WORD(w, perf)}.
                  {" "}{w.axisPot}: {LEVEL_WORD(w, pot)}.</p>
                <ul className={s.names}>
                  {ids.map((id) => <li key={id}>{p.nameOf(id)}</li>)}
                </ul>
              </Card>
            </li>);
        }))}
      </ul>
      <div className={s.axisX} aria-hidden="true">
        {LEVELS.map((n) => <span key={n}>{LEVEL_WORD(w, n)}</span>)}
      </div>
      <div className={s.axisTitle} aria-hidden="true">
        {w.axisPerf}</div>
    </div>
  );
}
