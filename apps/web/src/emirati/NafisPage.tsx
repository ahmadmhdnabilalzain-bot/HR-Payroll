import type { Tri } from "@payroll/engine";
import { useState } from "react";
import { dayText } from "../intel/workforce/dates";
import { Closed } from "../intel/workforce/parts";
import { Nav } from "../intel/workforce/Nav";
import s from "../intel/workforce/intel.module.css";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { changesOf, type ChangeKind } from "./changes";
import { RuleFlag } from "./Fig";
import type { PersonRec } from "./model";
import { useEmirati } from "./useEmirati";
import type { WordKey } from "./words";

const KIND: Record<ChangeKind, WordKey> = { revision: "ch.revision",
  move: "ch.move", end: "ch.end" };
const TRI: Tri[] = ["unknown", "yes", "no"];
const TRI_WORD: Record<Tri, WordKey> = { yes: "tri.yes", no: "tri.no",
  unknown: "tri.unknown" };

function Periods(p: { rec: PersonRec }) {
  const e = useEmirati();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [label, setLabel] = useState("");
  const r = p.rec;
  return (
    <div className={s.section}>
      <h4 className={s.cardTitle}>{e.say("nf.periods")}</h4>
      {r.nafis.periods.length === 0
        ? <p className={s.muted}>{e.say("nf.periodNone")}</p>
        : <ul className={s.list}>
          {r.nafis.periods.map((x) => (
            <li key={x.id} className={s.item}>
              <span>{dayText(x.from)} - {x.to === "" ? "..." : dayText(x.to)}
                {x.label === "" ? "" : `, ${x.label}`}</span>
              {e.hr && <button type="button"
                className={`${b.btn} ${b.secondary}`}
                onClick={() => e.run({ op: "period-remove", personId: r.id,
                  id: x.id }, "toast.saved")}>{e.say("nf.remove")}</button>}
            </li>))}
        </ul>}
      {e.hr && (
        <div className={s.row}>
          <label className={s.field}><span>{e.say("nf.from")}</span>
            <input className={s.input} type="date" value={from}
              onChange={(ev) => setFrom(ev.target.value)} /></label>
          <label className={s.field}><span>{e.say("nf.to")}</span>
            <input className={s.input} type="date" value={to}
              onChange={(ev) => setTo(ev.target.value)} /></label>
          <label className={s.field}><span>{e.say("nf.label")}</span>
            <input className={s.input} value={label}
              onChange={(ev) => setLabel(ev.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={from === ""} onClick={() => {
              e.run({ op: "period-add", personId: r.id, from, to, label },
                "toast.saved");
              setFrom("");
              setTo("");
              setLabel("");
            }}>{e.say("nf.add")}</button>
        </div>)}
    </div>
  );
}

function Person(p: { rec: PersonRec }) {
  const e = useEmirati();
  const r = p.rec;
  const [prog, setProg] = useState(r.nafis.programme);
  return (
    <li className={s.card} data-nafis={r.id}>
      <h3 className={s.cardTitle}>{r.name}</h3>
      <div className={s.row}>
        <label className={s.field}><span>{e.say("nf.enrolled")}</span>
          <select className={s.input} value={r.nafis.enrolled}
            disabled={!e.hr} aria-label={`${e.say("nf.enrolled")}: ${
              r.name}`}
            onChange={(ev) => e.run({ op: "nafis", personId: r.id,
              patch: { enrolled: ev.target.value as Tri } }, "toast.saved")}>
            {TRI.map((t) => <option key={t} value={t}>
              {e.say(TRI_WORD[t])}</option>)}</select></label>
        <label className={s.field}><span>{e.say("nf.programme")}</span>
          <input className={s.input} value={prog} disabled={!e.hr}
            onChange={(ev) => setProg(ev.target.value)}
            onBlur={() => prog !== r.nafis.programme && e.run({ op: "nafis",
              personId: r.id, patch: { programme: prog } }, "toast.saved")}
          /></label>
      </div>
      <Periods rec={r} />
    </li>
  );
}

/** `#/intel/nafis`: enrolment, support periods and what to report. */
export function NafisPage() {
  const e = useEmirati();
  if (!e.state.intel.flags["intel.emiratisation"]) return <Closed off />;
  if (!e.office) return <Closed off={false} />;
  const changes = changesOf(e.data, e.state);
  const emiratis = e.recs.filter((r) => r.group === "emirati");
  return (
    <section className={s.page} aria-labelledby="nf-h">
      <PageHead id="nf-h" title={e.say("nf.title")}
        lede={e.say("nf.lede")} />
      <Nav current="nafis" />
      <p className={s.note} data-nafis-note="">{e.say("nf.noPay")}{" "}
        <RuleFlag keys={["emirati.nafis.noPayReduction"]} say={e.say} />
      </p>
      <p className={s.note} data-nafis-amounts="">{e.say("nf.amounts")}{" "}
        <RuleFlag keys={["emirati.nafis.amounts"]} say={e.say} /></p>
      <div className={s.card} aria-labelledby="nf-todo">
        <h2 id="nf-todo" className={s.h2}>{e.say("nf.todo")}</h2>
        <p className={s.muted}>{e.say("nf.report")}{" "}
          <RuleFlag keys={["emirati.nafis.reportContractChange"]}
            say={e.say} /></p>
        {changes.length === 0
          ? <p className={s.muted}>{e.say("nf.todoNone")}</p>
          : <ul className={s.list}>
            {changes.map((c) => {
              const done = e.em.reported[c.key];
              return (
                <li key={c.key} className={s.item} data-change={c.key}>
                  <span>{e.say("nf.todoLine", { kind: e.say(KIND[c.kind]),
                    name: e.nameOf(c.employeeId), on: dayText(c.on) })}
                  {done !== undefined && <><br />
                    <span className={s.muted}>{e.say("nf.reported", {
                      who: e.nameOf(done.by), on: dayText(done.on) })}
                    </span></>}</span>
                  {e.hr && (done === undefined
                    ? <button type="button" className={`${b.btn} ${
                      b.primary}`} onClick={() => e.run({ op: "reported",
                      key: c.key, by: e.actor, on: e.asOf },
                    "toast.reported")}>{e.say("nf.mark")}</button>
                    : <button type="button" className={`${b.btn} ${
                      b.secondary}`} onClick={() => e.run({ op: "unreport",
                      key: c.key }, "toast.unreported")}>
                      {e.say("nf.unmark")}</button>)}
                </li>);
            })}
          </ul>}
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>{e.say("nf.people")}</h2>
        {emiratis.length === 0
          ? <p className={s.muted}>{e.say("nf.none")}</p>
          : <ul className={s.list}>
            {emiratis.map((r) => <Person key={r.id} rec={r} />)}</ul>}
      </div>
    </section>
  );
}
