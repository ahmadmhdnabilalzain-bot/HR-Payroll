import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Drawer } from "../ui/Drawer";
import { SectionHeader } from "../ui/kit";
import { bandOf } from "./bradford";
import { bradfordFor, bradfordSettings } from "./bradfordView";
import { KIND_WORD } from "./rules";
import s from "./absence.module.css";

/** The Bradford band of a score, in words. */
export function useBandWord(): (score: number, bands: readonly number[])
  => string {
  const { t } = useLocale();
  return (score, bands) => {
    const n = bandOf(score, bands);
    return n === 0 ? t("absence.bfBelow")
      : t("absence.bfBandWord", { n });
  };
}

/**
 * "How it is worked out": the rule, the formula with the person's own
 * numbers, and each spell it counted. Read by HR and the General
 * Manager for anyone, and by a person for their own score.
 */
export function BradfordExplain(p: { employeeId: string; name: string;
  open: boolean; onClose(): void }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const r = bradfordFor(data, state, p.employeeId);
  const { bands } = bradfordSettings(state);
  const word = useBandWord();
  return (
    <Drawer open={p.open} onClose={p.onClose}
      title={t("absence.bfDrawer", { name: p.name })}
      lede={t("absence.bfNoPay")}>
      <p className={s.who} dir="ltr">{t("absence.bfFormula",
        { s: r.s, d: r.d, score: r.score })}</p>
      <p>{word(r.score, bands)}. {t("absence.bfBandsLine",
        { list: bands.join(", ") })}</p>
      <p className={s.quiet}>{t("absence.bfRule",
        { from: r.from, to: r.to })}</p>
      <SectionHeader level={3} title={t("absence.bfSpellsTitle")} />
      {r.spells.length === 0 ? <p className={s.quiet}>
        {t("absence.bfNoSpells")}</p> : (
        <ul className={s.list}>
          {r.spells.map((x) => (
            <li key={x.start} className={s.item}>
              <span>{t("absence.bfSpell", { from: x.start, to: x.end,
                n: x.days, kinds: x.kinds.map((k) => KIND_WORD[k])
                  .join(", ") })}</span>
            </li>))}
        </ul>)}
    </Drawer>
  );
}
