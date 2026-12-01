import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Empty, PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import s from "../../people/talent/talent.module.css";
import { Outside } from "../../shell/Outside";
import { latestOfKind, type PersonGapRow, personGaps } from "./selectors";
import { type Assessment, type CompetencyAction, type Level, LEVELS,
  refusal } from "./state";
import { fill, pick, REFUSAL, W } from "./words";
import { useCompState, useMeId } from "./use";

/** Self and manager assessments. A person records their own self
 * assessment; a manager records the manager assessment of each direct
 * report and their own self assessment. Each entry says who recorded it
 * and when. The reducer checks each record again. */
export function Assess() {
  const { state, data } = useDemo();
  const { lang } = useLocale();
  const cs = useCompState();
  const me = useMeId();
  if (state.role !== "employee" && state.role !== "manager") {
    return <Outside />;
  }
  const reports = state.role === "manager"
    ? data.grades.reportsTo(me)?.directReportIds ?? [] : [];
  const people = [me, ...reports.filter((x) => x !== me)];
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.ledeAssess, lang)} />
      <p className={s.note}>{pick(state.role === "manager" ? W.managerOnly
        : W.youOnly, lang)}</p>
      {state.role === "manager" && reports.length === 0 && (
        <Empty compact title={pick(W.noTeam, lang)} />)}
      {people.map((id) => (
        <section key={id} aria-labelledby={`as-${id}`}>
          <h2 id={`as-${id}`}>{data.employee(id).name[lang]}
            {id === me ? ` (${pick(W.you, lang)})` : ""}</h2>
          <AssessTable id={id} me={me} rows={personGaps(cs, id)}
            reports={reports} />
        </section>))}
      <PageFoot />
    </div>
  );
}

function AssessTable(p: { id: string; me: string; rows: PersonGapRow[];
  reports: readonly string[] }) {
  const { lang } = useLocale();
  return (
    <div className={`${s.scroll} ${s.reflow}`} role="region" tabIndex={0}
      aria-label={p.id}>
      <table className={s.table}>
        <thead>
          <tr>
            <th scope="col">{pick(W.competency, lang)}</th>
            <th scope="col">{pick(W.expectedWord, lang)}</th>
            <th scope="col">{pick(W.self, lang)}</th>
            <th scope="col">{pick(W.manager, lang)}</th>
            <th scope="col">{pick(W.recordBtn, lang)}</th>
          </tr>
        </thead>
        <tbody>
          {p.rows.map((r) => (
            <tr key={r.competencyId}>
              <th scope="row">{pick(r.name, lang)}</th>
              <td data-label={pick(W.expectedWord, lang)}>
                {r.expected ?? pick(W.notYet, lang)}</td>
              <td data-label={pick(W.self, lang)}>
                <Cell id={p.id} cid={r.competencyId} kind="self" /></td>
              <td data-label={pick(W.manager, lang)}>
                <Cell id={p.id} cid={r.competencyId} kind="manager" /></td>
              <td><Record id={p.id} cid={r.competencyId}
                kind={p.id === p.me ? "self" : "manager"}
                expected={r.expected} reports={p.reports} /></td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}

/** One kind's newest level, with who recorded it and when. */
function Cell(p: { id: string; cid: string; kind: Assessment["kind"] }) {
  const { data } = useDemo();
  const { lang } = useLocale();
  const cs = useCompState();
  const a = latestOfKind(cs, p.id, p.cid, p.kind);
  if (a === null) return <span>{pick(W.notYet, lang)}</span>;
  return (
    <span>{a.level}
      <br /><small>{fill(W.recordedBy, lang, {
        who: data.employee(a.by).name[lang],
        date: formatDate(a.on, lang) })}</small></span>
  );
}

/** A level picker and a Record button. The level starts at the expected
 * level (or 1) so a plain Record is a sensible first step. */
function Record(p: { id: string; cid: string; kind: Assessment["kind"];
  expected: number | null; reports: readonly string[] }) {
  const { state, data, dispatch } = useDemo();
  const { lang } = useLocale();
  const cs = useCompState();
  const me = useMeId();
  const [level, setLevel] = useState<Level>(
    (p.expected ?? 1) as Level);
  const [msg, setMsg] = useState<string | null>(null);
  const act: CompetencyAction = { type: "comp-assess", employeeId: p.id,
    competencyId: p.cid, kind: p.kind, level, by: me, role: state.role,
    at: data.people.asOf, reports: p.reports };
  const why = refusal(cs, act);
  const label = pick(W.pick, lang);
  return (
    <span className={s.tools}>
      <label><span className="visually-hidden">{label}</span>
        <select value={level} onChange={(e) => setLevel(
          Number(e.target.value) as Level)}>
          {LEVELS.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </label>
      <Button type="button" variant="secondary" onClick={() => {
        if (why !== null) { setMsg(why); return; }
        setMsg(null);
        dispatch(act);
      }}>{pick(W.recordBtn, lang)}</Button>
      {msg !== null && <span role="status">
        {pick(REFUSAL[msg] ?? W.refuse, lang)}</span>}
    </span>
  );
}
