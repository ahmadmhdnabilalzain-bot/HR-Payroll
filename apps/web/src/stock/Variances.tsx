import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { Money } from "../ui/Money";
import { StatTile } from "../ui/kit";
import { ReportPage, type Cell } from "../ui/templates";
import { Method, Tabs } from "./Bits";
import { countLines, countVarianceValue } from "./counts";
import { varianceExplanation } from "./explain";
import { itemOf, placeOf } from "./world";
import { placeLabel, varianceSums } from "./tie";
import type { Stock } from "./useStock";
import s from "./stock.module.css";

const sm = (n: number): Cell => ({ fils: fils(BigInt(n)), signed: true });
const m = (n: number): Cell => ({ fils: fils(BigInt(n)) });

/** `#/stock/variances`: every counted line of the CLOSED counts. The
 * variance is counted less what was frozen when the count started, at
 * the item's cost as the close recorded it; stock that moved after the
 * freeze is not a variance. */
export function VariancesPage(p: { st: Stock; rest: string[] }) {
  const { st } = p;
  const { say, w, lang } = st;
  const lines = w.counts.filter((c) => c.status === "closed")
    .flatMap((c) => countLines(w, c).flatMap((l) => {
      const item = itemOf(w, l.itemId);
      return l.counted === null || l.variance === null ||
        item === undefined ? [] : [{ c, l, item, counted: l.counted,
        variance: l.variance, value: countVarianceValue(l) }];
    }));
  const sums = varianceSums(lines);
  const net = sums.gainValue - sums.lostValue;
  const netUnits = sums.gainUnits - sums.lostUnits;
  const where = (id: string): string => {
    const x = placeOf(w, id);
    return x === undefined ? id : placeLabel(x, lang);
  };
  return (
    <ReportPage title={say("rep.vrTitle")}
      period={say("rep.vrAsAt", { day: st.day(st.today) })}
      crumbs={[{ label: say("tab.home"), href: hrefOf("stock") }]}
      figure={{ label: say("rep.vrTotal"), value: (
        <Money value={fils(BigInt(net))} size="lg" tween={false}
          signed /> ) }}
      meta={(
        <div className={s.metaBox}>
          <Tabs at="variances" say={say} />
          <Method say={say} />
          <div className={s.bridgeGrid} role="group"
            aria-label={say("rep.vrSummary")}>
            <StatTile flat label={say("rep.vrGained", { n: st.num(
              sums.gainUnits) })} value={<Money value={fils(
              BigInt(sums.gainValue))} size="sm" tween={false} />} />
            <StatTile flat label={say("rep.vrLost", { n: st.num(
              sums.lostUnits) })} value={<Money value={fils(
              BigInt(sums.lostValue))} size="sm" tween={false} />} />
          </div>
        </div>)}
      columns={[{ label: say("rep.vrCount") }, { label: say("rep.vrDay") },
        { label: say("rep.vrPlace") }, { label: say("rep.vrItem") },
        { label: say("rep.vrSnap"), end: true },
        { label: say("rep.vrSince"), end: true },
        { label: say("rep.vrCounted"), end: true },
        { label: say("rep.vrUnits"), end: true },
        { label: say("rep.vrValue"), end: true, money: true }]}
      rows={lines.map((x): Cell[] => [x.c.id.toUpperCase(),
        st.day(x.c.closed), where(x.c.locId),
        `${x.item.code} ${st.nameOf(x.item)}`, x.l.snap, x.l.since,
        x.counted, x.variance, sm(x.value)])}
      total={[say("rep.vrTotal"), "", "", "", "", "", "", netUnits,
        sm(net)]}
      empty={{ title: say("rep.vrNone"), why: say("rep.vrNoneWhy") }}
      explain={(r, col) => {
        const x = lines[r];
        return x === undefined || col !== 8 ? undefined
          : varianceExplanation(say, { ...x.item,
            name: st.nameOf(x.item) }, x.c.id, { snap: x.l.snap,
            counted: x.counted, since: x.l.since, variance: x.variance,
            value: x.value });
      }}
      rowHref={(r) => {
        const x = lines[r];
        return x === undefined ? undefined
          : hrefOf("stock", "counts", x.c.id);
      }}
      note={say("rep.vrNote")}
      csvName={`stock-variances-${st.today}.csv`}
      pdf={{ landscape: true, sections: [
        { heading: say("rep.vrSummary"), kvs: [
          [say("rep.vrGained", { n: sums.gainUnits }), m(sums.gainValue)],
          [say("rep.vrLost", { n: sums.lostUnits }), m(sums.lostValue)]] },
        { paragraphs: [say("rep.vrNote"), say("method.line", { rounding:
          say("method.rounding") })] }] }} />
  );
}
