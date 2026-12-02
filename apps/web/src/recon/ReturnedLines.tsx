import type { ReconPeriod, ReturnedLine }
  from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { dayMonth } from "../pay/derive";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { RowChevron, useRowLink } from "../ui/RowLink";
import { useMaskText } from "../ui/mask";
import { exHref, useRecon } from "./model";
import s from "./recon.module.css";
import { useReconWords, type Say } from "./words";

function Line(p: { x: ReturnedLine; period: ReconPeriod; say: Say }) {
  const { lang } = useLocale();
  const mask = useMaskText();
  const link = useRowLink({ href: exHref(p.period, p.x.exceptionId) });
  const { x, say } = p;
  return (
    <li {...link} className={`${link.className} ${s.item}`}
      data-returned={x.reference}>
      <span className={s.itemMain}>
        <span className={s.itemTitle}>{mask(say("ret.row", { name: x.name,
          why: x.why, date: dayMonth(x.on, lang) }))}</span>
        <span className={s.itemSub}>{say("ret.credit", {
          ref: x.creditReference })}</span>
      </span>
      <Money value={x.amount} size="sm" />
      <span className={s.acts}>
        <span>{say("ret.open")}</span>
        <RowChevron />
      </span>
    </li>
  );
}

/**
 * The lines the bank gave back, as a result list: who, why, when, and a
 * link to the exception that holds each one. A sample from the demo
 * statement (demo-data run-seed.ts), shown once the statement is
 * loaded. It posts nothing and moves no figure.
 */
export function ReturnedLines(p: { period: ReconPeriod }) {
  const { data } = useDemo();
  const r = useRecon(p.period);
  const say = useReconWords();
  if (r.loaded === null) return null;
  const rows = data.recon.returned(p.period);
  return (
    <div data-testid="returned-lines">
    <Card container as="section" pad="md" ariaLabel={say("ret.title")}
      className={s.stack}>
      <SectionHeader level={2} title={say("ret.title")} />
      <p className={s.note}>{say("ret.sub")}</p>
      {rows.length === 0 ? (
        <p className={s.note}>{say("ret.none", { month: r.label })}</p>
      ) : (
        <>
          <ul className={s.list}>
            {rows.map((x) => (
              <Line key={x.reference} x={x} period={p.period} say={say} />
            ))}
          </ul>
          <p className={s.note}>{say("ret.note")}</p>
        </>
      )}
    </Card>
    </div>
  );
}
