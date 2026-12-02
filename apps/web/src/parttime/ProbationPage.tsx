import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Explain, ExplainButton, Guard, SubNav } from "./Bits";
import {
  checkPeriods,
  periodsOf,
  whyNotProbation,
  workforcePeriod,
  type ProbRec,
} from "./model";
import { usePt, type PtApi } from "./use";
import type { Key } from "./words";
import s from "./parttime.module.css";

const WHY: Record<string, Key> = { second: "refuseSecond",
  over: "refuseOver", "need-note": "refuseNote",
  "bad-date": "refuseDate", "bad-months": "refuseMonths",
  "bad-person": "refusePerson" };

/** Record a probation: refused for a second one at the same employer. */
function RecordForm(p: { o: PtApi }) {
  const { o } = p;
  const { say, pt, emps, asOf } = o;
  const [emp, setEmp] = useState("");
  const [start, setStart] = useState(asOf);
  const [months, setMonths] = useState("3");
  const [other, setOther] = useState(false);
  const [note, setNote] = useState("");
  const [why, setWhy] = useState<Key | null>(null);
  const go = (): void => {
    const e = emps.find((x) => x.id === emp);
    const m = /^\d+$/.test(months) ? Number(months) : 0;
    const prior = e === undefined ? [] : periodsOf(e, pt.probations, asOf);
    const bad = whyNotProbation({ empId: emp, start, months: m,
      otherEntity: other, note }, prior);
    if (bad !== null || e === undefined) {
      setWhy(WHY[bad ?? "bad-person"] ?? "refusePerson");
      return;
    }
    setWhy(null);
    o.run({ op: "prob-add", empId: emp, start, months: m,
      otherEntity: other, note, asOf,
      workforce: workforcePeriod(e, asOf) }, "recorded");
    setNote("");
    setOther(false);
  };
  return (
    <Card as="section" labelledBy="pt-rec" pad="md">
      <SectionHeader level={2} id="pt-rec" title={say("recTitle")} />
      <div className={s.shown}>
        <p className={s.quiet}>{say("recLede")}</p>
        <div className={s.form}>
          <label className={s.field}>
            <span>{say("fPerson")}</span>
            <select value={emp} disabled={!o.may}
              onChange={(e) => setEmp(e.target.value)}>
              <option value="">{say("fPick")}</option>
              {emps.map((e) => (
                <option key={e.id} value={e.id}>{o.name(e.id)}</option>))}
            </select>
          </label>
          <label className={s.field}>
            <span>{say("fStart")}</span>
            <input type="date" value={start} disabled={!o.may}
              onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className={s.field}>
            <span>{say("fMonths")}</span>
            <input inputMode="numeric" value={months} disabled={!o.may}
              onChange={(e) => setMonths(e.target.value.replace(/\D/g, ""))} />
          </label>
          <label className={`${s.check} ${s.wide}`}>
            <input type="checkbox" checked={other} disabled={!o.may}
              onChange={(e) => setOther(e.target.checked)} />
            <span>{say("fOther")}</span>
          </label>
          <label className={`${s.field} ${s.wide}`}>
            <span>{say("fNote")}</span>
            <input value={note} maxLength={200} disabled={!o.may}
              onChange={(e) => setNote(e.target.value)} />
          </label>
          {why !== null && <p className={`${s.wide} ${s.alert}`}
            role="alert">{say(why)}</p>}
          <div className={s.wide}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!o.may} onClick={go}>{say("recGo")}</button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function LogRow(p: { r: ProbRec; o: PtApi }) {
  const { r, o } = p;
  const { say } = o;
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");
  const [need, setNeed] = useState(false);
  return (
    <li className={s.row} data-record={r.id}
      data-voided={r.voided === null ? "no" : "yes"}>
      <span className={s.rowHead}>{o.name(r.empId)}</span>
      <span className={s.rowText}>
        {say("logLine", { start: o.day(r.start), months: r.months })}
        {r.otherEntity && <>{", "}{say("logOther")}</>}
        {r.note !== "" && <>{": "}{r.note}</>}
        {r.voided !== null && <>{" "}<StatusChip tone="neutral">
          {say("voidedTag")}</StatusChip></>}
      </span>
      {r.voided === null && !voiding && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={!o.may} onClick={() => setVoiding(true)}>
          {say("voidBtn")}</button>)}
      {voiding && (
        <span className={s.block}>
          <label className={s.field}>
            <span>{say("voidReason")}</span>
            <input value={reason} maxLength={200}
              onChange={(e) => setReason(e.target.value)} />
            {need && <small role="alert">{say("voidNeed")}</small>}
          </label>
          <span className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                if (reason.trim() === "") {
                  setNeed(true);
                  return;
                }
                o.run({ op: "prob-void", id: r.id, reason }, "voided");
                setVoiding(false);
              }}>{say("voidGo")}</button>
          </span>
        </span>)}
    </li>
  );
}

/** The flags of one row, as kit status chips (the word is the status). */
function Flags(p: { chk: ReturnType<typeof checkPeriods>; o: PtApi }) {
  const { chk, o } = p;
  const { say } = o;
  return (
    <>
      {chk.notChecked ? <span data-not-checked="">
        <StatusChip tone="attention">{say("flagNoPack")}</StatusChip>
      </span> : null}
      {chk.flags.length === 0 && !chk.notChecked
        ? say("flagNone") : chk.flags.map((f) => (
          <StatusChip key={f} tone={f === "second" ? "critical"
            : "attention"}>
            {f === "second" ? say("flagSecond") : say("flagOver")}
          </StatusChip>))}
    </>
  );
}

/** `#/parttime/probation`: the probation check for everyone. */
export function ProbationPage() {
  const o = usePt();
  const { say, pt, emps, asOf } = o;
  const [open, setOpen] = useState<string | null>(null);
  const rows = emps.map((e) => ({ e, ps: periodsOf(e, pt.probations,
    asOf) })).filter((r) => r.ps.length > 0)
    .map((r) => ({ ...r, chk: checkPeriods(r.ps, asOf) }));
  const on = rows.find((r) => r.e.id === open);
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("probTitle")} lede={say("probLede")} />
        <SubNav here="probation" />
        <Card pad="none" container={rows.length > 0}
          informational={rows.length === 0}>
          <p className={s.source}>{say("srcProb")}</p>
          {rows.length === 0 ? <p className={s.note}>{say("noProb")}</p> : (
            <div className={s.tableWrap}>
              <table className={s.table} data-probation="">
                <caption className="visually-hidden">{say("probTitle")}
                </caption>
                <thead><tr>
                  <th scope="col">{say("colPerson")}</th>
                  <th scope="col">{say("colJoined")}</th>
                  <th scope="col">{say("colProbEnd")}</th>
                  <th scope="col" className={s.num}>{say("colMonths")}</th>
                  <th scope="col">{say("colFlags")}</th>
                  <th scope="col">{say("colCounts")}</th>
                  <th scope="col"><span className="visually-hidden">
                    {say("open")}</span></th>
                </tr></thead>
                <tbody>
                  {rows.map(({ e, ps, chk }) => {
                    const last = ps[ps.length - 1];
                    return (
                      <tr key={e.id} data-person={e.id}>
                        <th scope="row">
                          <a href={hrefOf("parttime", "person", e.id)}>
                            {o.name(e.id)}</a></th>
                        <td>{o.day(e.joiningDate)}</td>
                        <td>{last === undefined ? "" : o.day(last.end)}</td>
                        <td className={s.num}>{last?.months}</td>
                        <td>
                          <Flags chk={chk} o={o} />{" "}
                          <ExplainButton label={o.name(e.id)}
                            onOpen={() => setOpen(e.id)} />
                        </td>
                        <td>{chk.countsToward > 0
                          ? say("counts", { n: chk.countsToward })
                          : say("countsNone")}</td>
                        <td><a className={`${b.btn} ${b.secondary}`}
                          href={hrefOf("parttime", "person", e.id)}
                          aria-label={`${say("open")}: ${o.name(e.id)}`}>
                          {say("open")}</a></td>
                      </tr>);
                  })}
                </tbody>
              </table>
            </div>)}
        </Card>
        <RecordForm o={o} />
        <Card as="section" labelledBy="pt-log" pad="md"
          informational={pt.probations.length === 0}>
          <SectionHeader level={2} id="pt-log" title={say("logTitle")} />
          {pt.probations.length === 0
            ? <Empty compact title={say("logNone")} />
            : (
              <ul className={s.rows} aria-label={say("logTitle")}>
                {pt.probations.map((r) => <LogRow key={r.id} r={r}
                  o={o} />)}
              </ul>)}
        </Card>
        <Explain open={on !== undefined} onClose={() => setOpen(null)}
          title={say("exProbTitle")} lines={on === undefined ? []
            : [say("exProb1", { n: on.ps.length }), say("exProb2"),
              say("exProb3"), say("exProb4",
                { n: on.chk.countsToward })]} />
      </div>
    </Guard>
  );
}
