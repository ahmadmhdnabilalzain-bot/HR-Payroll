import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Recipients } from "./Recipients";
import { Card } from "../ui/kit";
import { useFmt } from "./bits";
import { areaOf, clockNow } from "./derive";
import { nextRun } from "./dates";
import { useSched } from "./useSched";
import { reportOptions, sourceOf, viewOptions } from "./formModel";
import { carriesPay, type Format, type Recipient } from "./model";
import { maySchedule, whyNot, type Draft, type Why } from "./rules";
import { Outside } from "../shell/Outside";
import type { Schedule } from "./model";
import s from "./schedule.module.css";

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

/** `#/schedule/new/<report:id | view:id>`: the form, with the reason a
 * save is refused written under it (rules.ts); nothing saves until it
 * is null. */
export function Form(p: { source: string | undefined }) {
  const sched = useSched();
  const f = useFmt();
  const { data, state, ctx, say, dispatch, toast } = sched;
  const reports = reportOptions(ctx, f.lang);
  const views = viewOptions(ctx, data, state);
  const [pick, setPick] = useState(p.source ?? "");
  const src = sourceOf(pick);
  const areaId = src === null ? null : areaOf(data, state, src);
  const label = [...reports, ...views].find((o) => o.value === pick)?.label;
  const [name, setName] = useState(label ?? "");
  const [freq, setFreq] = useState<Schedule["freq"]>("weekly");
  const [weekday, setWeekday] = useState(1);
  const [day, setDay] = useState(1);
  const [time, setTime] = useState("08:00");
  const [format, setFormat] = useState<Format>("pdf");
  const [to, setTo] = useState<Recipient[]>([]);
  if (!maySchedule(ctx)) return <Outside />;
  const draft: Draft = { name, areaId, recipients: to, freq, weekday, day,
    time, format };
  const why: Why | null = whyNot(ctx, draft, f.role);
  const choose = (v: string): void => {
    const was = [...reports, ...views].find((o) => o.value === pick);
    setPick(v);
    const next = [...reports, ...views].find((o) => o.value === v);
    if (next !== undefined && (name === "" || name === was?.label)) {
      setName(next.label);
    }
  };
  const save = (): void => {
    if (why !== null || src === null) return;
    dispatch({ type: "sched-add", schedule: { name: name.trim(),
      source: src, freq, weekday, day, time, recipients: to, format,
      ownerId: ctx.me, createdOn: sched.today } });
    toast.show(say("f.saved", { name: name.trim() }));
    navigate("schedule");
  };
  return (
    <div className={tp.page}>
      <PageHead title={say("f.title")} lede={say("f.lede")}
        crumbs={[{ label: say("detail.back"), href: hrefOf("schedule") }]} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        <Card as="section" className={s.group}>
        <div className={tp.field}>
          <label htmlFor="sc-report">{say("f.report")}</label>
          <select id="sc-report" value={pick}
            onChange={(e) => choose(e.target.value)}>
            <option value="">{say("f.pick")}</option>
            <optgroup label={say("f.reports")}>
              {reports.map((o) => <option key={o.value} value={o.value}>
                {o.label}</option>)}</optgroup>
            {views.length > 0 && <optgroup label={say("f.views")}>
              {views.map((o) => <option key={o.value} value={o.value}>
                {o.label}</option>)}</optgroup>}
          </select>
        </div>
        <div className={tp.field}>
          <label htmlFor="sc-name">{say("f.name")}</label>
          <input id="sc-name" type="text" value={name}
            onChange={(e) => setName(e.target.value)} />
        </div>
        </Card>
        <Card as="section" className={s.group}>
        <div className={s.row2}>
          <div className={tp.field}>
            <label htmlFor="sc-freq">{say("f.freq")}</label>
            <select id="sc-freq" value={freq} onChange={(e) =>
              setFreq(e.target.value as Schedule["freq"])}>
              <option value="daily">{say("fq.daily", { time: "…" })}</option>
              <option value="weekly">{say("fq.weekly", { time: "…",
                weekday: "…" })}</option>
              <option value="monthly">{say("fq.monthly", { time: "…",
                day: "…" })}</option>
            </select>
          </div>
          {freq === "weekly" && (
            <div className={tp.field}>
              <label htmlFor="sc-weekday">{say("f.weekday")}</label>
              <select id="sc-weekday" value={weekday} onChange={(e) =>
                setWeekday(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <option key={d} value={d}>
                    {say(`day.${d}` as "day.0")}</option>))}
              </select>
            </div>)}
          {freq === "monthly" && (
            <div className={tp.field}>
              <label htmlFor="sc-day">{say("f.day")}</label>
              <select id="sc-day" value={day} onChange={(e) =>
                setDay(Number(e.target.value))}>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>)}
          <div className={tp.field}>
            <label htmlFor="sc-time">{say("f.time")}</label>
            <input id="sc-time" type="time" value={time}
              onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className={tp.field}>
            <label htmlFor="sc-format">{say("f.format")}</label>
            <select id="sc-format" value={format} onChange={(e) =>
              setFormat(e.target.value as Format)}>
              <option value="pdf">{say("fmt.pdf")}</option>
              <option value="csv">{say("fmt.csv")}</option>
            </select>
          </div>
        </div>
        </Card>
        {ctx.role === "manager" && <p className={s.note}>{say("f.team")}</p>}
        {areaId !== null && carriesPay(areaId) &&
          <p className={s.note}>{say("f.pay")}</p>}
        <Recipients ctx={ctx} value={to} onChange={setTo} />
        {why !== null && (
          <Card variant="tinted" tone="attention" pad="sm">
            <p className={s.alertText} role="alert">
              {say(`why.${why.code}`, { who: why.who ?? "" })}</p>
          </Card>)}
        {why === null && src !== null && (
          <p className={s.note}>{say("f.next", { when: f.when(nextRun(draft,
            time, clockNow(data))) })}</p>)}
        <div className={s.acts}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={why !== null}>{say("f.save")}</button>
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("schedule")}>{say("f.cancel")}</a>
        </div>
      </form>
    </div>
  );
}
