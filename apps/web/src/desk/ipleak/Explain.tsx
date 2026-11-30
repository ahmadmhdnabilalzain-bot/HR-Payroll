import { useLocale } from "../../i18n/LocaleProvider";
import { formatDate } from "../../i18n/format";
import { Drawer } from "../../ui/Drawer";
import { KEEP_DAYS, PLAN } from "./seed";
import { totals, type Leaver } from "./model";
import { useWords } from "./words";
import s from "./ipleak.module.css";

/** "Why these figures": who is listed and each count, added up. */
export function TotalsExplain(p: { open: boolean; list: readonly Leaver[];
  today: string; onClose(): void }) {
  const say = useWords();
  const { lang } = useLocale();
  const t = totals(p.list);
  return (
    <Drawer open={p.open} onClose={p.onClose} title={say("explain.title")}
      lede={say("explain.lede")}>
      <ol className={s.explainList}>
        <li>{say("explain.who", { days: KEEP_DAYS })}</li>
        {p.list.map((x) => (
          <li key={x.employeeId}>{say("explain.one", { name: x.name,
            done: x.steps.length - x.open, total: x.steps.length,
            open: x.open, late: x.late })}</li>))}
        <li>{say("explain.open", { sum: t.open })}</li>
        <li>{say("explain.late", { sum: t.late,
          today: formatDate(p.today, lang) })}</li>
        <li>{say("explain.clear", { n: t.clear, leavers: t.leavers })}</li>
        <li>{say("explain.basis")}</li>
      </ol>
    </Drawer>
  );
}

/** "Why these dates": the last working day plus each step's days. */
export function DatesExplain(p: { leaver: Leaver | null; today: string;
  onClose(): void }) {
  const say = useWords();
  const { lang } = useLocale();
  const x = p.leaver;
  const day = (iso: string): string => formatDate(iso, lang);
  return (
    <Drawer open={x !== null} onClose={p.onClose}
      title={say("dates.title", { name: x?.name ?? "" })}
      lede={say("explain.lede")}>
      {x !== null && (
        <ol className={s.explainList}>
          <li>{say("dates.rule")}</li>
          {PLAN.filter((pl) => x.steps.some((y) => y.kind === pl.kind))
            .map((pl) => (
              <li key={pl.kind}>{say("dates.line", {
                step: say(`kind.${pl.kind}`), last: day(x.lastDay),
                sign: pl.offset < 0 ? "\u2212" : "+",
                n: Math.abs(pl.offset),
                due: day(x.steps.find((y) => y.kind === pl.kind)!.due),
              })}</li>))}
          <li>{say("dates.late", { today: day(p.today) })}</li>
        </ol>)}
    </Drawer>
  );
}
