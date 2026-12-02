import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { nextJournal } from "./effects";
import { useNextRun } from "./NextRun";
import s from "./payfx.module.css";

/** The next run's journal view: both sides, equal (24ap). */
export function NextJournal() {
  const { t } = useLocale();
  const { next, items } = useNextRun();
  const j = nextJournal(next, items);
  if (j.debits.length === 0 && j.credits.length === 0) return null;
  const sides = [...j.debits.map((l) => ({ ...l, side: "Dr" })),
    ...j.credits.map((l) => ({ ...l, side: "Cr" }))];
  return (
    <div className={s.block} data-testid="next-journal">
      <Card as="section" labelledBy="next-journal-title" pad="md">
        <SectionHeader level={3} id="next-journal-title"
          title={t("payfx.journalTitle", { month: j.month })} />
        <p className={s.lede}>{t("payfx.journalLede")}</p>
        <div className={s.list}>
          {sides.map((l) => (
            <div key={`${l.side}${l.account}`} className={s.row}>
              <span className={s.what}>{l.account}</span>
              <span>{l.side}</span>
              <span className={s.end}><Money value={l.amount} size="sm"
                tween={false} /></span>
            </div>
          ))}
        </div>
        <p className={s.lede}>
          {j.balanced ? t("payfx.journalBalanced") : ""}</p>
      </Card>
    </div>
  );
}
