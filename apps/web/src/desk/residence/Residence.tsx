import { useState, type ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import {
  Avatar, Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import {
  Bell, CalendarDays, Clock, Plane, TriangleAlert,
  type LucideIcon,
} from "../../ui/kit/icons";
import { Empty } from "../../ui/templates/Empty";
import { isOffice, useDeskLite, type DeskCtx } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import s from "../desk.module.css";
import r from "./residence.module.css";
import { residenceDoc } from "./doc";
import { daysOf, declareProblem, IDEA, picture, problemOf, stepsOf,
  tripRef, visible, type Picture, type Row, type Setting, type Trip }
  from "./model";
import { Why } from "./Why";
import { useWords, type Say } from "./words";

/**
 * `#/desk/residence`: days outside the UAE, from trips people declare
 * themselves on their own seat (a leaving date, a return date or still
 * away). HR and the General manager see everyone's days away and who is
 * near the company's own limit; everyone else sees only their own. The
 * limit and the alert steps are the company's own settings. Nothing is
 * filed, no place or login is read, and no legal limit is stated.
 */
export function Residence() {
  const c = useDeskLite();
  const say = useWords();
  const { lang } = useLocale();
  const full = picture(c, c.s);
  const pic = visible(full, c.viewer);
  const office = isOffice(c.viewer);
  const day = (iso: string): string => formatDate(iso, lang);
  const mine = pic.rows.find((r) => r.personId === c.viewer.me);
  const x = pic.setting;
  const state = pic.problem !== null
    ? { word: say("r.state.set"), tone: "warning" as const }
    : office ? (pic.alerts > 0 ? { word: say("r.state.alerts",
      { n: pic.alerts }), tone: "warning" as const }
      : { word: say("r.state.clear"), tone: "success" as const })
      : mine?.level === "over" ? { word: say("r.state.me.over"),
        tone: "danger" as const }
        : mine?.level === "near" ? { word: say("r.state.me.near"),
          tone: "warning" as const }
          : { word: say("r.state.me.clear"), tone: "success" as const };
  const away = mine?.away ?? 0;
  const left = mine?.left ?? x.limit;
  const trips: Item = [say("r.s.trips"),
    <>{pic.trips} <TripsWhy pic={pic} /></>, Plane];
  const items: Item[] = office ? [
    [say("r.s.alerts"), <>{pic.alerts} <AlertsWhy pic={pic} c={c}
      day={day} /></>, Bell],
    [say("r.s.over"), <>{pic.over} <OverWhy pic={pic} c={c} /></>,
      TriangleAlert],
    trips] : [
    [say("r.s.away", { look: x.look }), <>{away}{" "}
      <AwayWhy row={mine} x={x} c={c} day={day} /></>, CalendarDays],
    [say("r.s.left"), <>{Math.max(left, 0)} <LeftWhy row={mine} x={x} />
    </>, Clock], trips];
  return (
    <Page id="residence" title={say("r.title")}
      lede={say(office ? "r.lede.hr" : "r.lede.me")} state={state}
      back={{ label: say("r.back"), href: hrefOf("home") }}
      actions={office ? <DownloadDoc filename="days-outside-uae"
        doc={() => residenceDoc(pic, c.name, c.asOf)} /> : undefined}>
      <div className={r.stats}>
        {items.map(([label, value, icon]) => (
          <StatTile key={label} flat icon={icon} label={label}
            value={value} informational={false} />))}
      </div>
      <Declare pic={full} />
      {office && <SettingForm key={`${x.limit}|${x.steps.join("+")}|` +
        `${x.look}|${String(x.edges)}|${String(x.demo)}`} setting={x} />}
      {pic.problem !== null ? (
        <Empty compact title={say("r.empty.bad")}
          why={say(`r.pr.${pic.problem}`)} />
      ) : pic.rows.length === 0 ? (
        <Empty compact title={say("r.empty.title")}
          why={say("r.empty.why")} />
      ) : (
        <ul className={r.list} aria-label={say("r.list")}>
          {pic.rows.map((row) => <Person key={row.personId} r={row}
            x={x} c={c} day={day} />)}
        </ul>)}
      <Basis>{say("r.basis")}</Basis>
    </Page>
  );
}

type Item = [string, ReactNode, LucideIcon];

/** The colour of a level: over is critical, near attention, clear ok. */
const toneOf = (r: Row): "critical" | "attention" | "positive" =>
  r.level === "over" ? "critical"
    : r.level === "near" ? "attention" : "positive";

const ruleOf = (say: Say, x: Setting): string =>
  say(x.edges ? "r.x.edge2" : "r.x.edge1");

const tripLine = (say: Say, t: Trip, x: Setting, asOf: string,
  day: (iso: string) => string): string => t.to === null
  ? say("r.x.tripopen", { from: day(t.from), today: day(asOf),
    n: daysOf(t, x, asOf) })
  : say("r.x.trip", { from: day(t.from), to: day(t.to),
    n: daysOf(t, x, asOf) });

function AwayWhy(p: { row: Row | undefined; x: Setting; c: DeskCtx;
  day(iso: string): string }) {
  const say = useWords();
  const r = p.row;
  return <Why label={say("r.why")} title={say("r.x.away.title")}
    lede={say("r.x.away.lede")} basis={say("r.x.basis")} lines={[
      say("r.x.in1", { look: p.x.look, today: p.day(p.c.asOf) }),
      say("r.x.in2", { rule: ruleOf(say, p.x) }),
      ...(r?.trips ?? []).map((t) => tripLine(say, t, p.x, p.c.asOf,
        p.day)),
      say("r.x.total", { n: r?.away ?? 0 })]} />;
}

function LeftWhy(p: { row: Row | undefined; x: Setting }) {
  const say = useWords();
  const away = p.row?.away ?? 0;
  const left = p.x.limit - away;
  const reached = p.row?.step ?? null;
  return <Why label={say("r.why")} title={say("r.x.left.title")}
    lede={say("r.x.left.lede")} basis={say("r.x.basis")} lines={[
      say("r.x.l1", { limit: p.x.limit }), say("r.x.l2", { away }),
      say("r.x.l3", { limit: p.x.limit, away, left }),
      say("r.x.l4", { steps: p.x.steps.join(", ") }),
      reached === null ? say("r.x.l5none")
        : say("r.x.l5", { step: reached })]} />;
}

function levelWord(say: Say, r: Row): string {
  return r.level === "over" ? say("r.lv.over")
    : r.level === "near" ? say("r.lv.near", { n: r.step ?? 0 })
      : say("r.lv.clear");
}

function AlertsWhy(p: { pic: Picture; c: DeskCtx;
  day(iso: string): string }) {
  const say = useWords();
  const list = p.pic.rows.filter((r) => r.level !== "clear");
  return <Why label={say("r.why")} title={say("r.x.alerts.title")}
    lede={say("r.x.alerts.lede")} basis={say("r.x.basis")} lines={[
      say("r.x.a1"),
      say("r.x.a2", { steps: p.pic.setting.steps.join(", ") }),
      ...list.map((r) => say("r.x.aline", { who: p.c.name(r.personId),
        "left": Math.max(r.left, 0), word: levelWord(say, r) })),
      say("r.x.atotal", { n: list.length })]} />;
}

function OverWhy(p: { pic: Picture; c: DeskCtx }) {
  const say = useWords();
  const list = p.pic.rows.filter((r) => r.level === "over");
  return <Why label={say("r.why")} title={say("r.x.over.title")}
    lede={say("r.x.over.lede")} basis={say("r.x.basis")} lines={[
      say("r.x.l1", { limit: p.pic.setting.limit }),
      ...list.map((r) => `${p.c.name(r.personId)}: ` + say("r.x.l3",
        { limit: p.pic.setting.limit, away: r.away, "left": r.left })),
      say("r.x.atotal", { n: list.length })]} />;
}

function TripsWhy(p: { pic: Picture }) {
  const say = useWords();
  const sample = p.pic.rows.reduce((n, r) =>
    n + r.trips.filter((t) => t.seed).length, 0);
  return <Why label={say("r.why")} title={say("r.x.trips.title")}
    lede={say("r.x.trips.lede")} basis={say("r.x.basis")} lines={[
      say("r.x.t1", { n: p.pic.trips - sample }),
      say("r.x.t2", { n: sample })]} />;
}

function Person(p: { r: Row; x: Setting; c: DeskCtx;
  day(iso: string): string }) {
  const { r: row, x, c } = p;
  const say = useWords();
  const own = row.personId === c.viewer.me;
  const name = c.name(row.personId);
  return (
    <Card as="li" container>
      <SectionHeader level={2} title={(
        <span className={r.who}>
          <Avatar id={row.personId} name={name} size={32} />
          {name}
        </span>)}
      action={<StatusChip tone={toneOf(row)}>
        {levelWord(say, row)}</StatusChip>} />
      <p className={s.meta}>{say("r.row.away", { n: row.away })}{" "}
        <AwayWhy row={row} x={x} c={c} day={p.day} />{" "}
        {row.left < 0 ? say("r.row.overby", { n: -row.left })
          : say("r.row.left", { n: row.left })}{" "}
        <LeftWhy row={row} x={x} />
        {row.onTrip ? ` ${say("r.row.ontrip")}.` : ""}</p>
      <ul className={r.trips}>
        {row.trips.map((t) => (
          <li key={t.ref} className={r.trip}>
            <a href={itemHref("desk", deskItemId("residence", t.ref))}>
              {t.to === null ? say("r.trip.open", { from: p.day(t.from),
                n: daysOf(t, x, c.asOf) }) : say("r.trip", {
                from: p.day(t.from), to: p.day(t.to),
                n: daysOf(t, x, c.asOf) })}</a>
            {t.seed ? ` (${say("r.trip.sample")})` : ""}
            {own && t.to === null && <Return t={t} />}
          </li>))}
      </ul>
    </Card>
  );
}

function Return(p: { t: Trip }) {
  const say = useWords();
  const c = useDeskLite();
  const act = useDo();
  const [back, setBack] = useState(c.asOf);
  return (
    <span className={s.row}>
      <label className={s.field}>{say("r.ret.date")}
        <input className={s.input} type="date" value={back}
          onChange={(e) => setBack(e.target.value)} /></label>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        disabled={back <= p.t.from}
        onClick={() => act.log({ idea: IDEA, kind: "trip-return",
          ref: p.t.ref, data: { back } }, say("r.ret.said"))}>
        {say("r.ret.go")}</button>
    </span>
  );
}

function Declare(p: { pic: Picture }) {
  const say = useWords();
  const c = useDeskLite();
  const act = useDo();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [away, setAway] = useState(false);
  const have = p.pic.rows.flatMap((r) => r.trips);
  const bad = from === "" && to === "" && !away ? null
    : declareProblem(from, to, away, c.viewer.me, have, p.pic.setting);
  return (
    <Card as="section" labelledBy="res-declare" pad="md">
      <SectionHeader level={2} id="res-declare" title={say("r.declare")} />
      <p className={s.muted}>{say("r.declare.lede")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (declareProblem(from, to, away, c.viewer.me, have,
          p.pic.setting) !== null) return;
        act.log({ idea: IDEA, kind: "trip-declare",
          ref: tripRef(c.viewer.me, from),
          data: { person: c.viewer.me, from, to: away ? "" : to } },
        say("r.declared"));
        setFrom(""); setTo(""); setAway(false);
      }}>
        <div className={s.row}>
          <label className={s.field}>{say("r.from")}
            <input className={s.input} type="date" value={from}
              onChange={(e) => setFrom(e.target.value)} /></label>
          <label className={s.field}>{say("r.to")}
            <input className={s.input} type="date" value={to}
              disabled={away}
              onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <label className={s.check}>
          <input type="checkbox" checked={away}
            onChange={(e) => setAway(e.target.checked)} />
          {say("r.still")}</label>
        {bad !== null && <p className={s.warn} role="status">
          {say(`r.p.${bad}`)}</p>}
        <p><button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("r.declare.go")}</button></p>
      </form>
    </Card>
  );
}

function SettingForm(p: { setting: Setting }) {
  const say = useWords();
  const act = useDo();
  const [limit, setLimit] = useState(String(p.setting.limit));
  const [steps, setSteps] = useState(p.setting.steps.join(", "));
  const [look, setLook] = useState(String(p.setting.look));
  const [edges, setEdges] = useState(p.setting.edges);
  const next: Setting = { limit: Number(limit), steps: stepsOf(steps),
    look: Number(look), edges, demo: false };
  const bad = problemOf(next);
  return (
    <Card as="section" labelledBy="res-set" pad="md">
      <SectionHeader level={2} id="res-set" title={say("r.setting")} />
      <p className={s.muted}>{say("r.setting.lede")} {p.setting.demo
        ? say("r.tag.demo") : say("r.tag.own")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (bad !== null) return;
        act.log({ idea: IDEA, kind: "res-set", ref: "setting",
          data: { limit: next.limit, steps: next.steps.join(","),
            look: next.look, edges } }, say("r.saved"));
      }}>
        <div className={s.row}>
          <label className={s.field}>{say("r.limit")}
            <input className={s.input} type="number" value={limit}
              onChange={(e) => setLimit(e.target.value)} /></label>
          <label className={s.field}>{say("r.steps")}
            <input className={s.input} type="text" value={steps}
              onChange={(e) => setSteps(e.target.value)} /></label>
          <label className={s.field}>{say("r.look")}
            <input className={s.input} type="number" value={look}
              onChange={(e) => setLook(e.target.value)} /></label>
        </div>
        <label className={s.check}>
          <input type="checkbox" checked={edges}
            onChange={(e) => setEdges(e.target.checked)} />
          {say("r.edges")}</label>
        {bad !== null && <p className={s.warn} role="status">
          {say(`r.pr.${bad}`)}</p>}
        <p><button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("r.save")}</button></p>
      </form>
    </Card>
  );
}
