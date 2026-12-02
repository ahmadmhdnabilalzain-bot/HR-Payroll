import { useState } from "react";
import { Explainable } from "../components/explain";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { addDays, mondayOf, weekDates } from "./dates";
import { useTemp } from "./ctx";
import { dayCountExplain } from "./explain";
import { agencyUsable, mayEnter, seesPay, sitesFor } from "./model";
import { Pick } from "./parts";
import s from "./tempstaff.module.css";

/** `#/tempstaff/schedule`: the temps on each day and site, a week at a
 * time. A manager sees and plans their own site; the IT manager sees
 * how many, never who. */
export function Schedule() {
  const { tx, lang, data, state, on, by, dispatch, say, nameOfSite } =
    useTemp();
  const [week, setWeek] = useState(mondayOf(on));
  const [workerId, setWorkerId] = useState("");
  const [date, setDate] = useState(week);
  const [site, setSite] = useState("");
  const sites = sitesFor(data, state);
  const plan = mayEnter(state);
  const names = state.role !== "it";
  const dates = weekDates(week);
  const mySite = site !== "" ? site : sites[0] ?? "";
  const day = dates.includes(date) ? date : week;
  const usable = state.tmpWorkers.filter((w) => {
    const a = state.tmpAgencies.find((x) => x.id === w.agencyId);
    return w.active && a !== undefined && agencyUsable(a, day).ok &&
      !state.tmpPlaces.some((p) => p.workerId === w.id && p.date === day);
  });
  const places = state.tmpPlaces.filter((p) => sites.includes(p.siteId));
  const inWeek = places.filter((p) => dates.includes(p.date));
  const prev = places.filter((p) => weekDates(addDays(week, -7))
    .includes(p.date) && (site === "" || p.siteId === site)).length;
  return (
    <div className={s.block}>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setWeek(addDays(week, -7))}>{tx("prevWeek")}
        </button>
        <strong data-testid="temp-week">{tx("weekOf",
          { date: formatDate(week, lang) })}</strong>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setWeek(addDays(week, 7))}>{tx("nextWeek")}
        </button>
        {plan && (
          <button type="button" disabled={prev === 0}
            className={`${b.btn} ${b.secondary}`} onClick={() => {
              dispatch({ type: "tmp-copy-week", from: addDays(week, -7),
                to: week, siteId: state.role === "manager" ? mySite
                  : null, on, by });
              say("toastCopied");
            }}>{tx("copyLast")}</button>)}
      </div>
      <ul className={s.list} data-testid="temp-days">
        {dates.map((d) => {
          const rows = sites.map((id) => ({ site: nameOfSite(id), id,
            list: inWeek.filter((p) => p.date === d && p.siteId === id) }))
            .filter((r) => r.list.length > 0);
          const total = rows.reduce((n, r) => n + r.list.length, 0);
          return (
            <li key={d} data-testid={`day-${d}`}>
              <Card container pad="md">
                <div className={s.row}>
                  <SectionHeader level={3} title={formatDate(d, lang)} />
                  <Explainable explanation={dayCountExplain(tx, lang, d,
                    rows.map((r) => ({ site: r.site, n: r.list.length })))}>
                    <span>{tx("tempsN", { n: total })}</span>
                  </Explainable>
                </div>
                {rows.map((r) => (
                  <div key={r.id} className={s.block}>
                    <span className={s.label}>{`${r.site}: ` +
                      tx("tempsN", { n: r.list.length })}</span>
                    {names && (
                      <ul className={s.list}>
                        {r.list.map((p) => {
                          const w = state.tmpWorkers.find((x) =>
                            x.id === p.workerId);
                          const locked = state.tmpSheets.some((x) =>
                            x.workerId === p.workerId &&
                            weekDates(x.weekStart).includes(p.date));
                          return (
                            <li key={p.id} className={s.line}>
                              <span>{`${w?.name ?? ""} · ${w?.trade ?? ""}`}
                              </span>
                              {plan && !locked && (
                                <button type="button"
                                  className={`${b.btn} ${b.secondary}`}
                                  onClick={() => dispatch({
                                    type: "tmp-unplace",
                                    workerId: p.workerId, date: p.date,
                                    on, by })}>{tx("lift")}</button>)}
                            </li>);
                        })}
                      </ul>)}
                  </div>))}
                {rows.length === 0 && (
                  <p className={s.muted}>{tx("nobodyThisDay")}</p>)}
              </Card>
            </li>);
        })}
      </ul>
      {plan && (
        <Card as="section" pad="md" container>
          <form className={s.fields} aria-label={tx("scheduleOne")}
            onSubmit={(e) => {
              e.preventDefault();
              if (workerId === "" || mySite === "") return;
              dispatch({ type: "tmp-place", workerId, date: day,
                siteId: mySite, on, by });
              setWorkerId("");
              say("toastScheduled");
            }}>
            <Pick id="pl-day" label={tx("day")} value={day}
              onChange={(v) => { setDate(v); setWorkerId(""); }}
              options={dates.map((d) => ({ value: d,
                label: formatDate(d, lang) }))} />
            <Pick id="pl-site" label={tx("site")} value={mySite}
              onChange={setSite} options={sites.map((id) => ({ value: id,
                label: nameOfSite(id) }))} />
            <Pick id="pl-worker" label={tx("temp")} value={workerId}
              onChange={setWorkerId} blank={tx("choose")}
              options={usable.map((w) => ({ value: w.id,
                label: `${w.name} · ${w.trade}` }))} />
            <p className={`${s.muted} ${s.wide}`}>{usable.length === 0
              ? tx("noneUsable") : tx("onlyChecked")}</p>
            <div className={`${s.row} ${s.wide}`}>
              <button type="submit" disabled={workerId === ""}
                className={`${b.btn} ${b.primary}`}>{tx("scheduleOne")}
              </button>
            </div>
          </form>
        </Card>)}
      {!seesPay(state) && <p className={s.muted}>{tx("noPayHere")}</p>}
    </div>
  );
}
