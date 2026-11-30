import { useLocale } from "../../i18n/LocaleProvider";
import { Drawer } from "../../ui/Drawer";
import { useWords, type Say } from "./words";
import type { Gap, Picture } from "./model";
import { itemLine, linesOf } from "./parts";
import s from "./policygap.module.css";

/**
 * "Why this figure" for one comparison: the policy value and where it
 * is set, the records counted, the rule, one arithmetic line per
 * record (a reference, never a name), the total and the basis.
 */
export function GapExplain(p: { gap: Gap | null; onClose(): void }) {
  const say = useWords();
  const { lang } = useLocale();
  const g = p.gap;
  const l = g === null ? null : linesOf(say, g);
  return (
    <Drawer open={g !== null} onClose={p.onClose}
      title={say("explain.title", { what: l?.name ?? "" })}
      lede={say("explain.lede")}>
      {g !== null && l !== null && (
        <ol className={s.explainList}>
          <li>{say("explain.policy", { v: l.policy })}</li>
          <li>{say("explain.where", { w: l.where })}</li>
          <li>{say("explain.counted", { n: g.n, skipped: g.skipped })}</li>
          <li>{l.rule}</li>
          {g.n === 0 ? <li>{say("explain.noRecords")}</li>
            : g.items.map((it) => (
              <li key={it.ref}>{itemLine(say, lang, it)}</li>))}
          <li>{say("explain.total", { diff: g.differences, n: g.n })}</li>
          <li>{say("explain.basis")}</li>
        </ol>)}
    </Drawer>
  );
}

/** The four figures in the strip, added up. */
export function AllExplain(p: { open: boolean; pic: Picture;
  onClose(): void }) {
  const say: Say = useWords();
  const withDiff = p.pic.gaps.filter((g) => g.differences > 0).length;
  const review = p.pic.toReview;
  return (
    <Drawer open={p.open} onClose={p.onClose} title={say("all.title")}
      lede={say("explain.lede")}>
      <ol className={s.explainList}>
        <li>{say("all.read", { n: p.pic.gaps.length })}</li>
        <li>{say("all.diff", { n: withDiff })}</li>
        <li>{say("all.review", { n: review })}</li>
        <li>{say("all.done", { n: p.pic.done })}</li>
        <li>{say("all.sum", { diff: withDiff, review,
          done: p.pic.done })}</li>
        <li>{say("explain.basis")}</li>
      </ol>
    </Drawer>
  );
}
