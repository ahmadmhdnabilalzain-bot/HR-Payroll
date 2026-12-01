import { useEffect, useMemo, useRef, useState } from "react";
import { ExplainLink } from "../../components/explain";
import { useDemo } from "../../demo/state";
import { personFor, requestRows } from "../../demo/time-off";
import { formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { dayText, rangeText } from "../../people/words";
import {
  coverOn,
  daysBetween,
  isWeekend,
  monthDays,
  shiftMonth,
  shortDays,
  teamOf,
  type DayCover,
} from "./coverage";
import { coverExplain } from "./explain";
import { useWords } from "./words";
import s from "./flow.module.css";

/** Monday first: 0 for Monday to 6 for Sunday. */
const lead = (iso: string): number =>
  (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;

const plus = (iso: string, n: number): string =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000)
    .toISOString().slice(0, 10);

/**
 * The leave day picker with the team's cover on each day. A day says,
 * in words, how many of the team are already off ("2 off"), "Day off" on
 * a rest day and "Short-staffed" where the team would fall below its
 * minimum if you were away. Keys: arrows move (logical, so mirrored in
 * Arabic), Home and End the week, Page Up and Down the month, Enter or
 * Space picks the first day and then the last.
 */
export function LeavePicker(p: { start: string; end: string;
  onChange(start: string, end: string): void }) {
  const { lang } = useLocale();
  const say = useWords();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const rtl = lang === "ar";
  const team = useMemo(() => teamOf(data, me), [data, me]);
  const rows = useMemo(() => requestRows(data, state), [data, state]);
  const [ym, setYm] = useState((p.start || data.people.asOf).slice(0, 7));
  const [at, setAt] = useState(p.start || data.people.asOf);
  const [phase, setPhase] = useState<"first" | "last">("first");
  const cells = useRef(new Map<string, HTMLButtonElement>());
  const moved = useRef(false);
  const days = monthDays(ym);
  const cover = (iso: string): DayCover => coverOn({ rows, team, me, iso,
    rest: isWeekend(iso) || data.people.holidayOn(iso) !== null });
  useEffect(() => {
    if (!moved.current) return;
    cells.current.get(at)?.focus({ preventScroll: true });
  }, [at, ym]);
  const go = (iso: string): void => {
    moved.current = true;
    setAt(iso);
    setYm(iso.slice(0, 7));
  };
  const pick = (iso: string): void => {
    if (phase === "first" || iso < p.start) {
      p.onChange(iso, iso);
      setPhase("last");
    } else {
      p.onChange(p.start, iso);
      setPhase("first");
    }
  };
  const key = (e: React.KeyboardEvent, iso: string): void => {
    const step = (n: number): void => {
      e.preventDefault();
      go(plus(iso, n));
    };
    switch (e.key) {
      case "ArrowRight": return step(rtl ? -1 : 1);
      case "ArrowLeft": return step(rtl ? 1 : -1);
      case "ArrowDown": return step(7);
      case "ArrowUp": return step(-7);
      case "Home": return step(-lead(iso));
      case "End": return step(6 - lead(iso));
      case "PageDown": e.preventDefault();
        return go(`${shiftMonth(iso.slice(0, 7), 1)}-01`);
      case "PageUp": e.preventDefault();
        return go(`${shiftMonth(iso.slice(0, 7), -1)}-01`);
      case "Enter": case " ": e.preventDefault(); return pick(iso);
    }
  };
  const chosen = p.start !== "" && p.end >= p.start
    ? daysBetween(p.start, p.end) : [];
  const covers = chosen.map(cover);
  const short = shortDays(covers);
  const word = (c: DayCover): string => c.state === "rest"
    ? say("pick.rest") : c.state === "short" ? say("pick.short")
      : c.off === 0 ? say("pick.none") : say("pick.off",
        { n: c.off, team: c.team - 1 });
  // The visible word is compact ("2 off"); the full words are the name.
  const small = (c: DayCover): string => c.state === "rest"
    ? say("pick.rest") : c.state === "short" ? say("pick.short")
      : c.off === 0 ? "" : say("pick.offShort", { n: c.off });
  /* The name starts with what the cell shows ("16, 1 off"), so what
   * is seen is in the name; then the date and the full words. */
  const cellName = (iso: string, c: DayCover, edge: boolean): string => {
    const seen = [String(Number(iso.slice(8))), small(c)]
      .filter((x) => x !== "").join(", ");
    const state = [word(c) === small(c) ? "" : word(c),
      edge ? say(iso === p.start ? "pick.first" : "pick.last") : ""]
      .filter((x) => x !== "").join(", ");
    return `${seen}, ${state === "" ? dayText(iso, lang)
      : say("pick.cell", { date: dayText(iso, lang), state })}`;
  };
  const head = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-AE" : "en-GB",
      { weekday: "short", timeZone: "UTC" })
      .format(new Date(Date.UTC(2026, 0, 5 + i))));
  const first = days[0] ?? `${ym}-01`;
  const blanks = lead(first);
  const weeks: (string | null)[][] = [];
  const flat = [...Array<null>(blanks).fill(null), ...days];
  for (let i = 0; i < flat.length; i += 7) {
    const w = flat.slice(i, i + 7);
    while (w.length < 7) w.push(null);
    weeks.push(w);
  }
  const focusDay = days.includes(at) ? at : first;
  const here = cover(focusDay);
  return (
    <fieldset className={s["picker"]} data-testid="leave-picker">
      <legend className={s["month"]}>{say("pick.title")}</legend>
      <p className={s["help"]}>{say("pick.help")}</p>
      <div className={s["pickHead"]}>
        <button type="button" className={s["nav"]}
          aria-label={say("pick.prev")}
          onClick={() => setYm(shiftMonth(ym, -1))}>
          {rtl ? "›" : "‹"}
        </button>
        <h3 className={s["month"]} aria-live="polite">
          {formatMonth(ym, lang)}
        </h3>
        <button type="button" className={s["nav"]}
          aria-label={say("pick.next")}
          onClick={() => setYm(shiftMonth(ym, 1))}>
          {rtl ? "‹" : "›"}
        </button>
      </div>
      <table className={s["grid"]} role="grid"
        aria-label={say("pick.grid", { month: formatMonth(ym, lang) })}>
        <thead>
          <tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>
              {w.map((iso, j) => {
                if (iso === null) return <td key={j} />;
                const c = cover(iso);
                const on = chosen.includes(iso);
                const edge = iso === p.start || iso === p.end;
                return (
                  <td key={iso} role="gridcell" aria-selected={on}>
                    <button type="button" className={s["day"]}
                      ref={(el) => {
                        if (el === null) cells.current.delete(iso);
                        else cells.current.set(iso, el);
                      }}
                      tabIndex={iso === focusDay ? 0 : -1}
                      data-state={c.state} data-in={on}
                      data-day={iso}
                      aria-pressed={edge}
                      aria-label={cellName(iso, c, edge)}
                      onFocus={() => setAt(iso)}
                      onKeyDown={(e) => key(e, iso)}
                      onClick={() => {
                        moved.current = true;
                        setAt(iso);
                        pick(iso);
                      }}>
                      <span>{Number(iso.slice(8))}</span>{" "}
                      <span className={s["word"]}>{small(c)}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={s["status"]} aria-live="polite" data-testid="cover-line">
        {dayText(focusDay, lang)}: {word(here)}
      </p>
      <p className={s["status"]} aria-live="polite">
        {chosen.length === 0 ? say("pick.none2") : say("pick.chosen",
          { range: rangeText(p.start, p.end, lang) })}
        {" · "}
        <span className={short > 0 ? s["short"] : undefined}>
          {short > 0 ? say("pick.shortSome", { n: short })
            : say("pick.shortNone")}
        </span>
      </p>
      <ExplainLink explanation={coverExplain({ team: team.length,
        shortDays: short, subject: say("pick.xSubject",
          { team: team.length }), say })}>{say("pick.why")}</ExplainLink>
    </fieldset>
  );
}
