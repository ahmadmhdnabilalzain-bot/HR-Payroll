import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import h from "../people/hiring/hiring.module.css";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { previewFor, type Preview } from "./calc";
import { Explain, ExplainButton, Guard } from "./Bits";
import { checkPeriods, isHours, periodsOf, whyNotHours } from "./model";
import { usePt, type PtApi } from "./use";
import s from "./parttime.module.css";

type Which = "leave" | "grat" | "prob" | null;

function leaveLines(o: PtApi, pv: Preview, hrs: number): string[] {
  const { say, pt } = o;
  return [say("exLeave1", { hours: hrs, week: pt.fullTimeHours ?? 0,
    share: `${pv.share}%` }),
  say("exLeave2", { days: pv.leave.fullTimeDays, days2: pv.leave.days }),
  say("exLeave3"), say("exLeave4")];
}

function gratLines(o: PtApi, pv: Preview): string[] {
  const g = pv.grat;
  if (g === null) return [o.say("notComputed")];
  return [o.say("exGrat1", { amount: o.money(g.fullTimeAmount) }),
    o.say("exGrat2", { share: `${pv.share}%`,
      part: o.money(g.amount) }), o.say("exGrat3"), o.say("exGrat4")];
}

/** The hours form of one person. */
function HoursForm(p: { id: string; o: PtApi }) {
  const { o } = p;
  const { say, pt } = o;
  const [text, setText] = useState("");
  const [why, setWhy] = useState<"whyBad" | "whyNeedWeek" |
    "whyNotPart" | null>(null);
  const save = (): void => {
    const n = Number(text.trim().replace(",", "."));
    if (text.trim() === "" || !isHours(n)) {
      setWhy("whyBad");
      return;
    }
    const bad = whyNotHours(n, pt.fullTimeHours);
    if (bad !== null) {
      setWhy(bad === "need-week" ? "whyNeedWeek" : "whyNotPart");
      return;
    }
    setWhy(null);
    o.run({ op: "hours", empId: p.id, hours: n }, "hoursSaved");
    setText("");
  };
  return (
    <section className={h.group} aria-labelledby="pt-hours">
      <h2 id="pt-hours" className={h.section}>{say("hoursTitle")}</h2>
      <p className={s.line} data-week="">
        {pt.fullTimeHours === null ? say("weekNone")
          : say("weekNow", { hours: pt.fullTimeHours })}</p>
      <label className={h.field}>
        <span>{say("hoursLabel")}</span>
        <input inputMode="decimal" value={text} disabled={!o.may}
          onChange={(e) => setText(e.target.value)} />
        {why !== null && <small role="alert">{say(why)}</small>}
      </label>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={!o.may} onClick={save}>{say("hoursSave")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={!o.may || pt.hours[p.id] === undefined}
          onClick={() => o.run({ op: "hours", empId: p.id, hours: null },
            "hoursCleared")}>{say("hoursClear")}</button>
      </div>
    </section>
  );
}

/** `#/parttime/person/<id>`: hours, previews and probation of one. */
export function PersonPage(p: { id: string }) {
  const o = usePt();
  const { say, pt, emps, asOf } = o;
  const e = emps.find((x) => x.id === p.id);
  const [open, setOpen] = useState<Which>(null);
  if (e === undefined) return <Outside missing />;
  const hrs = pt.hours[e.id];
  const pv = hrs === undefined || pt.fullTimeHours === null ? null
    : previewFor({ contract: hrs, week: pt.fullTimeHours,
      joiningDate: e.joiningDate, basicMonthly: e.basicMonthly,
      workerClass: e.workerClass, asOf });
  const periods = periodsOf(e, pt.probations, asOf);
  const chk = checkPeriods(periods, asOf);
  const g = pv?.grat ?? null;
  const lines = open === "leave" && pv !== null && hrs !== undefined
    ? leaveLines(o, pv, hrs) : open === "grat" && pv !== null
      ? gratLines(o, pv) : open === "prob"
        ? [say("exProb1", { n: periods.length }), say("exProb2"),
          say("exProb3"), say("exProb4", { n: chk.countsToward })] : [];
  const title = open === "leave" ? say("exLeaveTitle")
    : open === "grat" ? say("exGratTitle") : say("exProbTitle");
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("personTitle", { name: o.name(e.id) })}
          lede={say("previewNote")}
          back={{ label: say("back"), href: hrefOf("parttime") }} />
        <HoursForm id={e.id} o={o} />
        <section className={h.group} aria-labelledby="pt-prev">
          <h2 id="pt-prev" className={h.section}>{say("previewTitle")}
          </h2>
          {pv === null ? <p className={`${h.wide} ${h.quiet}`}>
            {hrs === undefined || pt.fullTimeHours === null
              ? say("noHours") : say("notComputed")}</p> : (
            <div className={`${h.wide} ${s.shown}`} data-preview="">
              <p className={s.line}>{say("ratioLine",
                { share: `${pv.share}%` })}</p>
              <p className={s.line} data-leave="">
                <strong>{say("leaveTitle")}</strong>{": "}
                {say("leaveDays", { days: pv.leave.days })}
                {pv.leave.minimumApplied && <>{" "}{say("leaveMin")}</>}
                {" "}<ExplainButton label={say("leaveTitle")}
                  onOpen={() => setOpen("leave")} /></p>
              <p className={s.line}>{say("leaveEq",
                { days: pv.leave.equivalentDaysPerWeek })}</p>
              <p className={s.line}>{say("srcLeave")}</p>
              <p className={s.line} data-grat="">
                <strong>{say("gratTitle")}</strong>{": "}
                {g === null
                  ? <span className={s.notComputed}>
                    {say("notComputed")}</span>
                  : g.outcome === "paid"
                    ? <Money value={g.amount} size="sm" />
                    : say("gratNone")}
                {" "}<ExplainButton label={say("gratTitle")}
                  onOpen={() => setOpen("grat")} /></p>
              {g !== null && g.outcome === "paid" && (
                <p className={s.line}>{say("gratFull",
                  { amount: o.money(g.fullTimeAmount) })}{" ("}
                {say("gratAsOf", { date: o.day(asOf) })}{")"}</p>)}
              <p className={s.line}>{say("srcGrat")}</p>
            </div>)}
        </section>
        <section className={h.group} aria-labelledby="pt-prob">
          <h2 id="pt-prob" className={h.section}>
            {say("probPerson", { name: o.name(e.id) })}</h2>
          <div className={`${h.wide} ${s.shown}`}>
            {periods.length === 0 ? <p className={s.line}>
              {say("noProb")}</p> : periods.map((x) => (
              <p className={s.line} key={x.from}>
                {say("probWorkforce", { start: o.day(x.startDate),
                  end: o.day(x.end), months: x.months })}{", "}
                {x.passed ? say("probEnded") : say("probRunning")}</p>))}
            <p className={s.line}>
              {chk.notChecked ? <span className={s.flag}>
                {say("flagNoPack")}</span> : null}
              {chk.flags.length === 0 && !chk.notChecked ? say("flagNone")
                : chk.flags.map((f) => <span key={f} className={s.flag}>
                  {f === "second" ? say("flagSecond") : say("flagOver")}
                </span>)}
              {" "}{chk.countsToward > 0
                ? say("counts", { n: chk.countsToward }) : say("countsNone")}
              {" "}<ExplainButton label={say("probTitle")}
                onOpen={() => setOpen("prob")} /></p>
            <p className={s.line}>{say("srcProb")}</p>
            <p><a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("parttime", "probation")}>
              {say("navProbation")}</a></p>
          </div>
        </section>
        <Explain open={open !== null} onClose={() => setOpen(null)}
          title={title} lines={lines} />
      </div>
    </Guard>
  );
}
