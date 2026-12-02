import { useState } from "react";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { Empty } from "../../ui/templates/Empty";
import type { DeskCtx } from "../ctx";
import { useDo } from "../ui";
import d from "../desk.module.css";
import s from "./Focus.module.css";
import { blocksOf, DAY_END, DAY_START, IDEA, whyNotBlock } from "./model";
import { useWords } from "./words";

const DAYS = [0, 1, 2, 3, 4] as const;

/** The signed-in person's own focus blocks: they set and remove them. */
export function Blocks(p: { c: DeskCtx }) {
  const say = useWords();
  const act = useDo();
  const [day, setDay] = useState(0);
  const [from, setFrom] = useState("13:00");
  const [to, setTo] = useState("15:00");
  const [err, setErr] = useState("");
  const mine = blocksOf(p.c).filter((x) => x.personId === p.c.viewer.me)
    .sort((x, y) => x.day - y.day || x.from.localeCompare(y.from));
  const add = (): void => {
    const why = whyNotBlock(day, from, to);
    if (why !== null) {
      setErr(why === "day" ? say("b.errDay") : why === "time"
        ? say("b.errTime", { a: DAY_START, b: DAY_END })
        : say("b.errOrder"));
      return;
    }
    setErr("");
    act.log({ idea: IDEA, kind: "focus-add", ref: p.c.viewer.me,
      data: { day, from, to } }, say("b.saidAdd"));
  };
  return (
    <Card as="section" labelledBy="focus-blocks">
      <SectionHeader id="focus-blocks" title={say("s.blocks")} />
      {mine.length === 0 ? (
        <Empty compact title={say("b.emptyTitle")} why={say("b.emptyWhy")} />
      ) : (
        <ul className={s.list} aria-label={say("s.blocks")}>
          {mine.map((x) => (
            <Card as="li" variant="flat" container key={x.id}>
              <SectionHeader level={3} title={say("b.line", {
                day: say(`d.${String(x.day)}`), from: x.from,
                to: x.to })}
                action={<button type="button"
                  className={`${b.btn} ${b.secondary}`}
                  onClick={() => act.log({ idea: IDEA, kind: "focus-drop",
                    ref: x.id }, say("b.saidDrop"))}>
                  {say("b.remove")}</button>} />
            </Card>))}
        </ul>)}
      <div className={d.form}>
        <div className={d.row}>
          <label className={d.field}>{say("b.day")}
            <select className={d.input} value={day}
              onChange={(e) => setDay(Number(e.target.value))}>
              {DAYS.map((n) => (
                <option key={n} value={n}>{say(`d.${String(n)}`)}</option>))}
            </select></label>
          <label className={d.field}>{say("b.from")}
            <input className={d.input} type="time" value={from}
              onChange={(e) => setFrom(e.target.value)} /></label>
          <label className={d.field}>{say("b.to")}
            <input className={d.input} type="time" value={to}
              onChange={(e) => setTo(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={add}>{say("b.add")}</button>
        </div>
        {err !== "" && <p className={d.warn} role="alert">{err}</p>}
        <p className={s.muted}>{say("b.note")}</p>
      </div>
    </Card>
  );
}
