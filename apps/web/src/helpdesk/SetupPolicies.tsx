import { useState } from "react";
import { Explainable } from "../components/explain";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { span } from "./bits";
import { PRIORITIES, type Priority, type SlaPolicy } from "./model";
import { targetExplain } from "./setup-explain";
import { Btn, Pick, Problems, Text } from "./setup-ui";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import s from "./helpdesk.module.css";
import c from "./setup.module.css";

type Draft = Record<Priority, { first: string; resolve: string }>;

/**
 * A target is typed as a length of time: "90", "90m", "4h", "1h 30m".
 * A bare number is minutes. Anything else is -1 (not a time).
 */
const minutesOf = (t: string): number => {
  const m = /^(?:(\d{1,4})\s*h)?\s*(?:(\d{1,6})\s*m?)?$/i.exec(t.trim());
  if (m === null || (m[1] === undefined && m[2] === undefined)) return -1;
  return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
};
/** The same time as it is edited: "40h", "90m" or "1h 30m". */
const timeText = (min: number): string => {
  const h = Math.floor(min / 60), r = min % 60;
  return h === 0 ? `${r}m` : r === 0 ? `${h}h` : `${h}h ${r}m`;
};
const prName = (desk: Desk, p: Priority): string =>
  desk.say(`core.pr.${p}` as WordKey);

function Editor(p: { desk: Desk; pol: SlaPolicy; done: () => void }) {
  const { desk, pol } = p;
  const { say } = desk;
  const [nameEn, setNameEn] = useState(pol.name.en);
  const [nameAr, setNameAr] = useState(pol.name.ar);
  const [cal, setCal] = useState(pol.calendar);
  const [d, setD] = useState<Draft>(() => Object.fromEntries(
    PRIORITIES.map((x) => [x, { first: timeText(pol.targets[x].firstMin),
      resolve: timeText(pol.targets[x].resolveMin) }])) as Draft);
  const lines: string[] = nameEn.trim() === "" ? [say("set.err.pname")]
    : [];
  for (const x of PRIORITIES) {
    const f = minutesOf(d[x].first), r = minutesOf(d[x].resolve);
    if (f < 1 || r < 1 || f > 86400 || r > 86400) {
      lines.push(say("set.err.num", { priority: prName(desk, x) }));
    } else if (r < f) {
      lines.push(say("set.err.order", { priority: prName(desk, x) }));
    }
  }
  const patch = (x: Priority, k: "first" | "resolve", v: string): void =>
    setD({ ...d, [x]: { ...d[x], [k]: v } });
  const save = (): void => {
    const targets = Object.fromEntries(PRIORITIES.map((x) => [x,
      { firstMin: minutesOf(d[x].first),
        resolveMin: minutesOf(d[x].resolve) }])) as
      SlaPolicy["targets"];
    desk.act({ type: "hd-policy-save", by: desk.me, at: desk.now,
      policy: { id: pol.id, name: { en: nameEn, ar: nameAr },
        calendar: cal, targets } });
    p.done();
  };
  return (
    <Card container variant="flat" pad="md">
      <div className={s.grid2}>
        <Text label={say("set.p.nameEn")} value={nameEn} dir="ltr"
          onChange={setNameEn} />
        <Text label={say("set.p.nameAr")} value={nameAr} dir="rtl"
          onChange={setNameAr} />
        <Pick label={say("set.p.cal")} value={cal}
          options={[["business", say("set.cal.business")],
            ["always", say("set.cal.always")]]}
          onChange={(v) => setCal(v as SlaPolicy["calendar"])} />
      </div>
      <div className={c.targets}>
        {PRIORITIES.map((x) => <div key={x} className={s.grid2}>
          <Text label={say("set.p.firstIn", { priority: prName(desk, x) })}
            value={d[x].first} dir="ltr"
            onChange={(v) => patch(x, "first", v)} />
          <Text label={say("set.p.resolveIn",
            { priority: prName(desk, x) })} value={d[x].resolve} dir="ltr"
          onChange={(v) => patch(x, "resolve", v)} />
        </div>)}
      </div>
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.actions}>
        <Btn primary disabled={lines.length > 0} onClick={save}>
          {say("set.p.save")}</Btn>
        <Btn onClick={p.done}>{say("set.cancel")}</Btn>
      </div>
    </Card>
  );
}

function Policy(p: { desk: Desk; pol: SlaPolicy; edit: () => void }) {
  const { desk, pol } = p;
  const { say } = desk;
  return (
    <Card container variant="flat" pad="md">
      <SectionHeader level={3} title={pol.name[desk.lang]} action={
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-label={say("set.p.editFor", { name: pol.name[desk.lang] })}
          onClick={p.edit}>{say("set.edit")}</button>} />
      <p className={s.muted}>{say("set.p.calLine", { cal: say(
        pol.calendar === "always" ? "set.cal.always"
          : "set.cal.business") })}</p>
      <div className={s.scroll} role="region" tabIndex={0}
        aria-label={pol.name[desk.lang]}>
        <table className={s.table}>
          <thead><tr>
            <th scope="col">{say("set.p.priority")}</th>
            <th scope="col">{say("set.p.first")}</th>
            <th scope="col">{say("set.p.resolve")}</th>
          </tr></thead>
          <tbody>
            {PRIORITIES.map((x) => <tr key={x}>
              <th scope="row">{prName(desk, x)}</th>
              {(["first", "resolve"] as const).map((k) => <td key={k}>
                <Explainable explanation={targetExplain(desk, pol, x, k)}>
                  <span className={c.cell}>{span(desk, k === "first"
                    ? pol.targets[x].firstMin
                    : pol.targets[x].resolveMin)}</span>
                </Explainable></td>)}
            </tr>)}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const BLANK: SlaPolicy = { id: "", name: { en: "", ar: "" },
  calendar: "business", targets: {
    low: { firstMin: 480, resolveMin: 2400 },
    normal: { firstMin: 240, resolveMin: 960 },
    high: { firstMin: 120, resolveMin: 480 },
    urgent: { firstMin: 60, resolveMin: 240 } } };

/** SLA policies: targets per priority, edit and add. */
export function SetupPolicies(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const [edit, setEdit] = useState<SlaPolicy | null>(null);
  return (
    <div className={c.section} id="policies">
    <Card as="section" labelledBy="set-p" pad="md">
      <SectionHeader level={2} id="set-p" title={say("set.p")} />
      <p className={s.muted}>{say("set.p.intro")}</p>
      {desk.w.policies.map((x) => edit?.id === x.id && x.id !== ""
        ? <Editor key={x.id} desk={desk} pol={edit}
          done={() => setEdit(null)} />
        : <Policy key={x.id} desk={desk} pol={x}
          edit={() => setEdit(x)} />)}
      {edit !== null && edit.id === "" ? <Editor desk={desk} pol={edit}
        done={() => setEdit(null)} />
        : <div className={s.actions}>
          <Btn onClick={() => setEdit(BLANK)}>{say("set.p.add")}</Btn>
        </div>}
    </Card>
    </div>
  );
}
