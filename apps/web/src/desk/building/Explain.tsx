import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Drawer } from "../../ui/Drawer";
import s from "../desk.module.css";
import { MIN_DAYS, tenths, WINDOW_DAYS, type Picture, type ZoneRow }
  from "./model";
import { useWords, type Say } from "./words";

export type Why =
  | { kind: "zone"; zone: string; fig: "avg" | "peak" | "kwh" | "per" |
    "prop" }
  | { kind: "stat"; id: "zones" | "days" | "kwh" | "proposals" |
    "setting" };

function zoneLines(r: ZoneRow, fig: string, say: Say, pic: Picture,
  date: (iso: string) => string): string[] {
  if (fig === "avg") {
    return [say("bld.exAvg", { sum: r.sumAverage, days: r.days,
      v: tenths(r.avgTenths) })];
  }
  if (fig === "peak") {
    return [say("bld.exPeak", { v: r.peak,
      on: r.peakDay === "" ? "" : ` (${date(r.peakDay)})` })];
  }
  if (fig === "kwh") {
    return [say("bld.exKwh", { days: r.days, v: r.kwh })];
  }
  if (fig === "per") {
    return [r.perOccTenths === null ? say("bld.exPerNone")
      : say("bld.exPer", { kwh: r.kwh, sum: r.sumAverage,
        v: tenths(r.perOccTenths) })];
  }
  return [say("bld.exSetting", { s: pic.setting }),
    ...r.weekdays.map((w) => say("bld.exDay", {
      wd: say(`bld.wd.${String(w.wd)}`), n: w.days, sum: w.sumPeak,
      cap: r.zone.capacity, base: r.zone.capacity * w.days, pct: w.pct,
      s: pic.setting, verdict: w.days < MIN_DAYS
        ? say("bld.exFew", { min: MIN_DAYS })
        : say(w.under ? "bld.exUnder" : "bld.exOk") }))];
}

/** "Why this figure": inputs, rule and arithmetic, line by line. */
export function Explain(p: { why: Why | null; pic: Picture;
  label: string; asOf: string; onClose(): void }) {
  const say = useWords();
  const { lang } = useLocale();
  const date = (iso: string): string => formatDate(iso, lang);
  const w = p.why;
  const pic = p.pic;
  let what = "";
  let lines: string[] = [];
  if (w?.kind === "zone") {
    const r = pic.rows.find((x) => x.zone.id === w.zone);
    if (r !== undefined) {
      what = `${r.zone.label}, ${say(w.fig === "prop" ? "bld.s.setting"
        : `bld.fig.${w.fig}`)}`;
      lines = zoneLines(r, w.fig, say, pic, date);
    }
  } else if (w?.kind === "stat") {
    what = say(`bld.s.${w.id}`);
    lines = [w.id === "zones" ? say("bld.exZones", { n: pic.rows.length })
      : w.id === "days" ? say("bld.exDays", { w: WINDOW_DAYS,
        date: date(p.asOf), n: pic.days })
        : w.id === "kwh" ? say("bld.exTotal", { v: pic.totalKwh })
          : w.id === "proposals" ? say("bld.exProps", {
            n: pic.rows.filter((x) => x.under.length > 0).length })
            : say("bld.exSetting", { s: pic.setting })];
  }
  return (
    <Drawer open={w !== null} onClose={p.onClose}
      title={say("bld.exTitle", { what })} lede={say("bld.exLede")}>
      {w !== null && (
        <ul className={s.choices}>
          {[...lines, say("bld.exBasis", { label: p.label })]
            .map((l, i) => <li key={i}>{l}</li>)}
        </ul>)}
    </Drawer>
  );
}
