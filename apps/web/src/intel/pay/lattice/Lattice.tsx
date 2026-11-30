import {
  LATTICE_NO_PAY,
  latticeOf,
  type Lattice as LatticeData,
} from "../data";
import { useState } from "react";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Empty, PageHead } from "../../../ui/templates";
import { Basis, Chip, Guard, Section, useDay } from "../parts";
import { useIp } from "../store";
import s from "../ip.module.css";

/**
 * `#/intel-pay/lattice`: for each person, the next two grades, what the
 * company's own roles there ask for, and an estimate of the gratuity
 * from the engine only. The employee sees their own; a manager sees the
 * team's lattice with no pay in it; HR and the General manager see all.
 * It is a map of roles, not a plan: a promotion is never promised.
 */
export function LatticePage() {
  return <Guard page="lattice"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { c, viewer } = ip;
  const office = viewer.role === "hr" || viewer.role === "gm";
  const manager = viewer.role === "manager";
  const team = c.employees.filter((e) => e.leavingDate === null &&
    (office || (manager && ip.data.people.person(e.id)?.approverId ===
      viewer.me && e.id !== viewer.me)));
  const [pick, setPick] = useState(team[0]?.id ?? "");
  const id = office || manager ? pick : viewer.me;
  const l = id === "" ? null : latticeOf(c, id, office);
  const money = office || id === viewer.me;
  return (
    <section className={s.page} aria-labelledby="ip-lat">
      <PageHead id="ip-lat" title="Career lattice"
        state={l === null ? { word: "Nobody to show" }
          : { word: `Now ${l.current.code}` }}
        lede={office ? "Any person's next two grades and what the roles " +
          "there ask for." : manager ? "Your team's next grades and the " +
          "skills they ask for, without any pay." : "Your next two " +
          "grades and what the roles there ask for."}
        actions={l === null ? null : <DownloadDoc filename="career-lattice"
          doc={() => latticeDoc(l, ip.name(l.employeeId), money)} />} />
      {office || manager ? (
        <div className={s.field}>
          <label htmlFor="ip-lat-who">{manager ? "Team member" : "Person"}
          </label>
          <select id="ip-lat-who" className={s.select} value={pick}
            onChange={(e) => setPick(e.target.value)}>
            {team.map((e) => <option key={e.id} value={e.id}>{e.fullName}
            </option>)}
          </select>
        </div>) : null}
      {l === null ? <Empty compact title="No one to show"
        why="People you may see appear here." />
        : <View l={l} money={money} />}
      {money ? null : <p className={s.note}>{LATTICE_NO_PAY}</p>}
      <Basis>A promotion is not promised: this is a map of what the
        company's own roles ask for.</Basis>
    </section>
  );
}

function View(p: { l: LatticeData; money: boolean }) {
  const day = useDay();
  const { l } = p;
  return (
    <>
      <ul className={s.strip}>
        <li className={s.stat}><span className={s.statValue}>{
          l.current.code}</span><span className={s.statLabel}>
          Now: {l.current.levelName}</span></li>
        {l.next.map((n, i) => (
          <li key={n.step.code} className={s.stat}>
            <span className={s.statValue}>{n.step.code}</span>
            <span className={s.statLabel}>{i === 0 ? "Next" : "After that"}:
              {" "}{n.step.levelName}{n.step.newLevel ? " (new level)"
                : " (a step in the same level)"}</span>
          </li>))}
      </ul>
      {l.next.length === 0 ? <p className={s.note}>This is the top of the
        ladder.</p> : null}
      <ul className={s.cards}>
        {l.next.map((n) => (
          <li key={n.step.code} className={s.card}>
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}>Grade {n.step.code}</h2>
              {n.basicFloor === null ? null : (
                <Chip>Band starts at <Money value={n.basicFloor}
                  size="sm" /></Chip>)}
            </div>
            {!n.step.newLevel ? <p className={s.muted}>The same level as
              now: no new skills are asked, only more time and results in
              the role.</p> : n.roles.length === 0 ? <p className={s.muted}>
              No role at this grade in the person's department.</p> : (
              <>
                <p className={s.muted}>Roles here: {n.roles.map((r) =>
                  r.title).join(", ")}.</p>
                <h3 className={s.cardTitle}>What is asked that the current
                  role does not list</h3>
                <ul className={s.list}>
                  {n.newAsks.map((t) => <li key={t} className={s.item}>
                    {t}</li>)}
                </ul>
                <h3 className={s.cardTitle}>Competencies at this level
                </h3>
                <ul className={s.list}>
                  {n.newCompetencies.map((k) => (
                    <li key={k.title} className={s.item}>
                      <span>{k.title}</span>
                      <span className={s.muted}>{k.asks}</span></li>))}
                </ul>
              </>)}
          </li>))}
      </ul>
      {!p.money ? null : (
        <Section id="ip-lat-g" title="End-of-service estimate"
          lede="From the labour-law formula, run by the engine.">
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">Estimate</caption>
              <thead><tr><th scope="col">After</th><th scope="col">On</th>
                <th scope="col" className={s.num}>At the current basic</th>
                {l.projections.some((x) => x.atNextBasic !== null) ? (
                  <th scope="col" className={s.num}>If the basic were the
                    next grade's lowest</th>) : null}
                <th scope="col">Note</th></tr></thead>
              <tbody>
                {l.projections.map((x) => (
                  <tr key={x.years}>
                    <td>{x.years} years</td><td>{day(x.date)}</td>
                    <td className={s.num}>{x.atCurrentBasic === null
                      ? "Not applicable" : <Money value={x.atCurrentBasic}
                        size="sm" />}</td>
                    {l.projections.some((y) => y.atNextBasic !== null) ? (
                      <td className={s.num}>{x.atNextBasic === null ? "None"
                        : <Money value={x.atNextBasic} size="sm" />}</td>)
                      : null}
                    <td>{x.note}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <ul className={s.list}>
            {l.assumptions.map((a) => <li key={a} className={s.muted}>{a}
            </li>)}
          </ul>
        </Section>)}
    </>
  );
}

function latticeDoc(l: LatticeData, name: string, money: boolean): PdfDoc {
  return { kind: "report", title: "Career lattice", subtitle: name,
    sections: [
      { heading: "Grades", table: { columns: ["Step", "Level", "New asks"],
        rows: [[`${l.current.code} (now)`, l.current.levelName, "-"],
          ...l.next.map((n) => [n.step.code, n.step.levelName,
            n.newAsks.join("; ") || "No new asks"])] } },
      ...(!money ? [] : [{ heading: "End-of-service estimate",
        table: { columns: ["After", "On", "At the current basic"],
          rows: l.projections.map((x) => [`${String(x.years)} years`,
            x.date, x.atCurrentBasic === null ? x.note
              : { fils: x.atCurrentBasic }]) } },
      { heading: "Basis", paragraphs: l.assumptions }])] };
}
