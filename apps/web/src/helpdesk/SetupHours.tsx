import { useState } from "react";
import { Explainable } from "../components/explain";
import { Card, SectionHeader } from "../ui/kit";
import { span } from "./bits";
import type { DeskSettings } from "./model";
import { hoursExplain } from "./setup-explain";
import { Btn, Problems, Text, Tick } from "./setup-ui";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import s from "./helpdesk.module.css";
import c from "./setup.module.css";

const p2 = (n: number): string => String(n).padStart(2, "0");
const clock = (m: number): string =>
  `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
const minutes = (t: string): number => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  return m === null ? -1 : Number(m[1]) * 60 + Number(m[2]);
};

/** Working days, hours and the warning percent, with what they mean. */
export function SetupHours(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const cur = desk.settings;
  const [days, setDays] = useState<number[]>(cur.workDays);
  const [start, setStart] = useState(clock(cur.startMin));
  const [end, setEnd] = useState(clock(cur.endMin));
  const [warn, setWarn] = useState(String(cur.warnPct));
  const st = minutes(start), en = minutes(end);
  const pct = /^\d{1,3}$/.test(warn.trim()) ? Number(warn) : -1;
  const lines = [...(days.length === 0 ? [say("set.err.days")] : []),
    ...(st < 0 || en < 0 || en > 1440 || st >= en ? [say("set.err.time")]
      : []),
    ...(pct < 10 || pct > 95 ? [say("set.err.warn")] : [])];
  const draft: DeskSettings = { workDays: [...days].sort((a, b) => a - b),
    startMin: st, endMin: en, warnPct: pct };
  const len = en - st;
  const save = (): void => desk.act({ type: "hd-settings-set",
    settings: draft, by: desk.me, at: desk.now });
  const hours = Math.round(len / 6) / 10;
  return (
    <div className={c.section} id="hours">
    <Card as="section" labelledBy="set-h" pad="md">
      <SectionHeader level={2} id="set-h" title={say("set.h")} />
      <p className={s.muted}>{say("set.h.intro")}</p>
      <fieldset className={c.group}>
        <legend>{say("set.h.days")}</legend>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => <Tick key={d}
          label={say(`set.d.${String(d)}` as WordKey)}
          on={days.includes(d)}
          onChange={(on) => setDays(on ? [...days, d]
            : days.filter((x) => x !== d))} />)}
      </fieldset>
      <div className={s.grid2}>
        <Text label={say("set.h.start")} value={start} dir="ltr"
          onChange={setStart} />
        <Text label={say("set.h.end")} value={end} dir="ltr"
          onChange={setEnd} />
        <Text label={say("set.h.warn")} value={warn} dir="ltr" numeric
          onChange={setWarn} />
      </div>
      <Problems title={say("set.problems")} lines={lines} />
      {lines.length > 0 ? null : <Card container variant="flat" pad="md">
        <Explainable explanation={hoursExplain(desk, draft, "len")}>
          {say("set.h.perDay", { h: hours })}</Explainable>
        <Explainable explanation={hoursExplain(desk, draft, "warn")}>
          {say("set.h.warnLine", { pct })}</Explainable>
        {desk.w.policies.map((pol) => {
          const t = pol.targets.normal;
          const name = pol.name[desk.lang];
          const first = span(desk, t.firstMin);
          const res = span(desk, t.resolveMin);
          return (
            <Explainable key={pol.id}
              explanation={hoursExplain(desk, draft, pol.id)}>
              {pol.calendar === "always"
                ? say("set.h.conseqAlways", { name, first, res })
                : say("set.h.conseq", { name, first, res, hours,
                  days: Math.round((t.resolveMin * 10) / len) / 10 })}
            </Explainable>);
        })}
      </Card>}
      <div className={s.actions}>
        <Btn primary disabled={lines.length > 0} onClick={save}>
          {say("set.h.save")}</Btn>
      </div>
    </Card>
    </div>
  );
}
