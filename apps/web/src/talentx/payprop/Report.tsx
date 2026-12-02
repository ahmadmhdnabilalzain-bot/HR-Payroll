import { fils } from "@payroll/engine";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage, type Cell } from "../../ui/templates";
import { CyclePick } from "./CyclePick";
import { RATINGS } from "./model";
import { board } from "./source";
import { sayIn } from "./words";
import { useCycle } from "./use";

/**
 * The proposals of a cycle by rating: people, current basics, and the
 * increase as proposed, against the pool. The same figures as the
 * proposals page, summed. The CSV is off while amounts are hidden.
 */
export function PayPropReport() {
  const { data, state } = useDemo();
  const say = sayIn(useLocale().lang);
  const { choices, cycleId, setCycle } = useCycle();
  const b = board(data, state, cycleId);
  const sum = (xs: bigint[]): bigint => xs.reduce((n, x) => n + x, 0n);
  const rows: Cell[][] = RATINGS.map((n) => {
    const r = b.rows.filter((x) => x.who.rating === n);
    return [`${say("rating")} ${n}`, r.length,
      { fils: fils(sum(r.map((x) => x.basic))) },
      { fils: fils(sum(r.map((x) => x.increment))) }];
  });
  return (
    <ReportPage title={say("reportTitle")}
      period={choices.find((c) => c.id === cycleId)?.name ?? cycleId}
      meta={<CyclePick choices={choices} value={cycleId}
        onChange={setCycle} />}
      figure={{ label: say("x.pool"),
        value: <Money value={fils(b.pool)} size="lg" tween={false} /> }}
      columns={[{ label: say("rating") }, { label: say("count"), end: true },
        { label: say("basic"), end: true, money: true },
        { label: say("diff"), end: true, money: true }]}
      rows={rows}
      total={[say("total"), b.rows.length,
        { fils: fils(sum(b.rows.map((x) => x.basic))) },
        { fils: fils(sum(b.rows.map((x) => x.increment))) }]}
      note={say("sources")} csvName={`pay-proposals-${cycleId}`}
      framed={true}
      crumbs={[{ label: say("title"),
        href: "#/talent-payprop/proposals" }]} />
  );
}
