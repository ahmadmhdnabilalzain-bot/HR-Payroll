import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Drawer } from "../../ui/Drawer";
import s from "../desk.module.css";
import { MIN_SHARED, STOP_WORDS, type Pair, type Picture } from "./model";
import { useWords } from "./words";

export type Why =
  | { kind: "pair"; pair: Pair }
  | { kind: "stat"; id: "items" | "teams" | "pairs" | "setting" };

/** "Why this figure": inputs, rule and arithmetic, line by line. */
export function Explain(p: { why: Why | null; pic: Picture;
  label: string; asOf: string; onClose(): void }) {
  const say = useWords();
  const { lang } = useLocale();
  const w = p.why;
  const pic = p.pic;
  const lines: string[] = [];
  let what = "";
  if (w?.kind === "pair") {
    const x = w.pair;
    what = say("dup.pairTitle", { a: x.a.team, b: x.b.team });
    const sc = x.score;
    lines.push(say("dup.exRule"),
      say("dup.exA", { team: x.a.team, words: sc.tokensA.join(", ") }),
      say("dup.exB", { team: x.b.team, words: sc.tokensB.join(", ") }),
      say("dup.exStop", { list: STOP_WORDS.join(", ") }),
      say("dup.exShared", { n: sc.shared.length,
        words: sc.shared.join(", ") }),
      say("dup.exUnion", { a: sc.tokensA.length, b: sc.tokensB.length,
        n: sc.shared.length, u: sc.union }),
      say("dup.exSum", { n: sc.shared.length, u: sc.union, pct: sc.pct }),
      say("dup.exSetting", { s: pic.setting, pct: sc.pct,
        n: sc.shared.length, min: MIN_SHARED }));
  } else if (w?.kind === "stat") {
    what = say(`dup.s.${w.id}`);
    if (w.id === "items" || w.id === "teams") {
      lines.push(say("dup.exItems", { date: formatDate(p.asOf, lang),
        all: pic.returned, n: pic.considered }));
    }
    if (w.id === "teams") {
      lines.push(say("dup.exTeams", { n: pic.considered,
        n2: pic.teams }));
    }
    if (w.id === "pairs") {
      lines.push(say("dup.exPairs", { min: MIN_SHARED, s: pic.setting,
        n: pic.pairs.length }));
    }
    if (w.id === "setting") {
      lines.push(say("dup.exSettingStat", { s: pic.setting }),
        say(pic.entered ? "dup.setSet" : "dup.setStart"));
    }
  }
  lines.push(say("dup.exBasis", { label: p.label }));
  return (
    <Drawer open={w !== null} onClose={p.onClose}
      title={say("dup.exTitle", { what })} lede={say("dup.exLede")}>
      {w !== null && (
        <ul className={s.choices}>
          {lines.map((l, i) => <li key={i}>{l}</li>)}
        </ul>)}
    </Drawer>
  );
}
