import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty } from "../../ui/templates/Empty";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { PortNote } from "../PortNote";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { demoWeather } from "./demo-adapter";
import { middayDoc } from "./doc";
import { IDEA, picture, problemOf, STEP_KINDS, type Day, type Picture,
  type Setting, type StepKind } from "./model";
import { ROLE_KEYS } from "./seed";
import { Why } from "./Why";
import { useWords, type Say } from "./words";

const STEP_WORD: Record<StepKind, string> = { "midday-break": "m.step.break",
  "midday-moved": "m.step.moved", "midday-none": "m.step.none" };
const DO_WORD: Record<StepKind, [string, string]> = {
  "midday-break": ["m.do.break", "m.said.break"],
  "midday-moved": ["m.do.moved", "m.said.moved"],
  "midday-none": ["m.do.none", "m.said.none"] };

/**
 * `#/desk/midday`: the evidence of what was scheduled for outdoor-role
 * staff across the company's own midday-break window, on the days the
 * weather port reads at or over the company's own heat threshold. HR
 * records a step per day (break scheduled, shift moved, outdoor work
 * none). It keeps evidence and makes no compliance claim. The window,
 * the hours and the threshold are the company's settings, kept in the
 * desk log so they undo and are audited.
 */
export function Midday(p: { rest: string[] }) {
  const c = useDeskLite();
  const say = useWords();
  const { lang } = useLocale();
  const port = demoWeather(c.asOf);
  const pic = picture(c, c.s, port);
  const [id] = p.rest;
  const shown = id === undefined ? pic.days
    : pic.days.filter((d) => d.day === id);
  const open = pic.days.filter((d) => d.step === null).length;
  const day = (iso: string): string => formatDate(iso, lang);
  const state = pic.problem !== null
    ? { word: say("m.state.set"), tone: "warning" as const }
    : pic.days.length === 0
      ? { word: say("m.state.none"), tone: "success" as const }
      : open > 0 ? { word: say("m.state.open", { n: open }),
        tone: "warning" as const }
        : { word: say("m.state.done"), tone: "success" as const };
  return (
    <Page id="midday" title={say("m.title")} lede={say("m.lede")}
      state={state}
      back={id === undefined ? { label: say("m.back"),
        href: hrefOf("home") } : { label: say("m.title"),
        href: hrefOf("desk", "midday") }}
      actions={<DownloadDoc filename="midday-break-evidence"
        doc={() => middayDoc(pic, c.asOf)} />}>
      <Strip items={[
        [say("m.stat.days"), <Fig key="d" n={pic.days.length}
          why={<DaysWhy pic={pic} day={day} />} />],
        [say("m.stat.shifts"), <Fig key="s" n={pic.shiftTotal}
          why={<ShiftsWhy pic={pic} day={day} />} />],
        [say("m.stat.logged"), <Fig key="l" n={pic.withStep}
          why={<LoggedWhy pic={pic} day={day} />} />]]} />
      <SettingForm key={settingKey(pic.setting)} setting={pic.setting} />
      <PortNote adapter={pic.adapter} />
      {pic.problem !== null ? (
        <Empty compact title={say("m.empty.bad")}
          why={say(`m.p.${pic.problem}`)} />
      ) : shown.length === 0 ? (
        <Empty compact title={say("m.empty.title")}
          why={say("m.empty.why")} />
      ) : (
        <ul className={s.list} aria-label={say("m.days")}>
          {shown.map((d) => <Card key={d.day} d={d} pic={pic} day={day}
            say={say} />)}
        </ul>)}
      <Basis>{say("m.basis")}</Basis>
    </Page>
  );
}

const settingKey = (x: Setting): string => [x.from, x.to, x.start, x.end,
  x.heat, x.roles.join("+"), x.demo].join("|");

function Fig(p: { n: number; why: React.ReactNode }) {
  return <>{p.n} {p.why}</>;
}

function DaysWhy(p: { pic: Picture; day(iso: string): string }) {
  const say = useWords();
  const x = p.pic.setting;
  return <Why label={say("m.why")} title={say("m.x.days.title")}
    lede={say("m.x.days.lede")} basis={say("m.x.basis")} lines={[
      say("m.x.in1", { from: p.day(x.from), to: p.day(x.to) }),
      say("m.x.in2", { limit: x.heat }),
      say("m.x.in3", { n: p.pic.read }), say("m.x.rule"),
      ...p.pic.days.map((d) => say("m.x.day", { day: p.day(d.day),
        heat: d.heat, limit: x.heat })),
      say("m.x.total", { n: p.pic.days.length })]} />;
}

function ShiftsWhy(p: { pic: Picture; day(iso: string): string }) {
  const say = useWords();
  const c = useDeskLite();
  const x = p.pic.setting;
  const words = c.d.shifts.roleWord as Record<string, string>;
  const roles = x.roles.map((r) => words[r] ?? r).join(", ");
  return <Why label={say("m.why")} title={say("m.x.shifts.title")}
    lede={say("m.x.shifts.lede")} basis={say("m.x.basis")} lines={[
      say("m.x.sin1", { start: x.start, end: x.end }),
      say("m.x.sin2", { roles }), say("m.x.srule"),
      ...p.pic.days.map((d) => say("m.x.sday", { day: p.day(d.day),
        n: d.shifts.length })),
      say("m.x.stotal", { n: p.pic.shiftTotal })]} />;
}

function LoggedWhy(p: { pic: Picture; day(iso: string): string }) {
  const say = useWords();
  return <Why label={say("m.why")} title={say("m.x.logged.title")}
    lede={say("m.x.logged.lede")} basis={say("m.x.basis")} lines={[
      ...p.pic.days.map((d) => say("m.x.lday", { day: p.day(d.day),
        step: d.step === null ? say("m.step.open")
          : say(STEP_WORD[d.step.kind as StepKind]) })),
      say("m.x.ltotal", { n: p.pic.withStep, all: p.pic.days.length })]} />;
}

function Card(p: { d: Day; pic: Picture; day(iso: string): string;
  say: Say }) {
  const { d, say } = p;
  const act = useDo();
  const x = p.pic.setting;
  const span = { from: x.start, to: x.end };
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("midday", d.day))}>
            {p.day(d.day)}</a></h2>
        <Pill strong={d.step === null}>{d.step === null
          ? say("m.step.open") : say(STEP_WORD[d.step.kind as StepKind])}
        </Pill>
      </div>
      <p className={s.meta}>{say("m.reading",
        { heat: d.heat, limit: x.heat })}</p>
      {!d.rosterRead ? <p className={s.meta}>{say("m.noroster")}</p>
        : d.shifts.length === 0 ? <p className={s.meta}>
          {say("m.noshifts", span)}</p> : (
          <>
            <p className={s.meta}>{say("m.shifts",
              { n: d.shifts.length, ...span })}</p>
            <ul>{d.shifts.map((h) => <li key={h.personId}>
              {h.name}: {h.label}, {h.hours}</li>)}</ul>
          </>)}
      {d.step === null && (
        <div className={s.actions}>
          {STEP_KINDS.map((k) => (
            <button key={k} type="button"
              className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ idea: IDEA, kind: k, ref: d.day,
                data: { shifts: d.shifts.length } }, say(DO_WORD[k][1]))}>
              {say(DO_WORD[k][0])}</button>))}
        </div>)}
    </li>
  );
}

function SettingForm(p: { setting: Setting }) {
  const say = useWords();
  const c = useDeskLite();
  const act = useDo();
  const [x, set] = useState<Setting>(p.setting);
  const bad = problemOf(x);
  const put = (k: "from" | "to" | "start" | "end", v: string): void =>
    set({ ...x, [k]: v });
  return (
    <section className={s.section} aria-labelledby="midday-set">
      <h2 id="midday-set" className={s.h}>{say("m.setting")}</h2>
      <p className={s.muted}>{say("m.setting.lede")} {p.setting.demo
        ? say("m.tag.demo") : say("m.tag.own")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (bad !== null) return;
        act.log({ idea: IDEA, kind: "midday-set", ref: "setting",
          data: { from: x.from, to: x.to, start: x.start, end: x.end,
            heat: x.heat, roles: x.roles.join(",") } }, say("m.saved"));
      }}>
        <div className={s.row}>
          <label className={s.field}>{say("m.from")}
            <input className={s.input} type="date" value={x.from}
              onChange={(e) => put("from", e.target.value)} /></label>
          <label className={s.field}>{say("m.to")}
            <input className={s.input} type="date" value={x.to}
              onChange={(e) => put("to", e.target.value)} /></label>
        </div>
        <div className={s.row}>
          <label className={s.field}>{say("m.start")}
            <input className={s.input} type="time" value={x.start}
              onChange={(e) => put("start", e.target.value)} /></label>
          <label className={s.field}>{say("m.end")}
            <input className={s.input} type="time" value={x.end}
              onChange={(e) => put("end", e.target.value)} /></label>
          <label className={s.field}>{say("m.heat")}
            <input className={s.input} type="number" value={x.heat}
              onChange={(e) => set({ ...x, heat: Number(e.target.value) })}
            /></label>
        </div>
        <fieldset className={s.field}>
          <legend>{say("m.roles")}</legend>
          {ROLE_KEYS.map((r) => (
            <label key={r} className={s.check}>
              <input type="checkbox" checked={x.roles.includes(r)}
                onChange={(e) => set({ ...x, roles: e.target.checked
                  ? [...x.roles, r] : x.roles.filter((y) => y !== r) })} />
              {c.d.shifts.roleWord[r]}</label>))}
        </fieldset>
        {bad !== null && <p className={s.warn} role="status">
          {say(`m.p.${bad}`)}</p>}
        <p><button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("m.save")}</button></p>
      </form>
      <p className={s.basis}><strong>{say("m.hint.title")}.</strong>{" "}
        {say("m.hint")}</p>
    </section>
  );
}
