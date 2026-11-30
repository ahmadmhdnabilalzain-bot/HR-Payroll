import { useMemo, useState } from "react";
import { sha256 } from "@payroll/tenant";
import { ExplainLink } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import { dryRunBalances, BALANCE_COLUMNS, BALANCE_FIELDS,
  type BalanceResult, type BalanceValues } from "./balances";
import { STATUSES, type Counts, type RowStatus } from "./diff";
import { extraPeopleFindings, sayExtra, type ExtraFinding }
  from "./engine-bridge";
import { countExplain, totalExplain } from "./explain";
import { daysPlain, parseDate, toFils } from "./norm";
import { balancesHeld, knownWith, type BalanceBatchRow,
  type PeopleBatchRow } from "./overlay";
import { dryRunPeople, PERSON_FIELDS, isBankField,
  type PeopleResult } from "./people";
import { useActor, useDemoPeople, useSay } from "./shared";
import { guessMapping, readTable, type Mapping, type Table } from "./table";
import { say as sayIn, type WordKey } from "./strings";
import s from "./dataimport.module.css";

type Kind = "people" | "balances";
type Result = ({ kind: "people" } & PeopleResult) |
  ({ kind: "balances" } & BalanceResult);

const FIELDS = (k: Kind) => k === "people" ? PERSON_FIELDS
  : BALANCE_COLUMNS.map((f) => ({ ...f, required: true, bank: false }));

function ProblemList(p: { r: Result }) {
  const { lang } = useLocale();
  if (p.r.problems.length === 0) return null;
  return (
    <ul className={s.list} data-testid="di-problems">
      {p.r.problems.map((x, i) => (
        <li key={i} className={s.note}>
          {sayIn(lang, `p.${x.code}` as WordKey, x.code ===
            "missing-column" ? { field: sayIn(lang,
              `f.${x.field}` as WordKey) } : {})}</li>))}
    </ul>
  );
}

function Detail(p: { r: { status: RowStatus; reasons: { code: string;
  field?: string }[]; changed: string[] } }) {
  const { lang } = useLocale();
  const f = (x: string): string => sayIn(lang, `f.${x}` as WordKey);
  if (p.r.status === "rejected") {
    return <>{p.r.reasons.map((x) => `${sayIn(lang,
      `r.${x.code}` as WordKey)}${x.field === undefined ? ""
      : ` (${f(x.field)})`}`).join("; ")}</>;
  }
  // A bank field is named, never its value.
  return <>{p.r.changed.map(f).join(", ")}</>;
}

function Figures(p: { v: BalanceValues | null | undefined }) {
  const v = p.v;
  if (v === null || v === undefined) {
    return <><td /><td /><td /><td /></>;
  }
  return (
    <>
      <td className={s.end}><Money value={toFils(v.ytdGross)}
        tween={false} /></td>
      <td className={s.end}><Money value={toFils(v.ytdDeductions)}
        tween={false} /></td>
      <td className={s.end}>{daysPlain(v.leaveDays)}</td>
      <td className={s.end}><Money value={toFils(v.gratuity)}
        tween={false} /></td>
    </>
  );
}

/** The dry run, row by row, with counts that each explain themselves. */
function ResultView(p: { r: Result; fileName: string;
  extra: readonly ExtraFinding[] | null }) {
  const { lang } = useLocale();
  const say = useSay();
  const [show, setShow] = useState<RowStatus | "all">("all");
  const rows: readonly { row: number; status: RowStatus; id: string }[] =
    p.r.rows;
  const kind = p.r.kind;
  const total = (c: Counts, k: RowStatus): number => c[k];
  const bal = p.r.kind === "balances" ? new Map(p.r.rows.map((x) =>
    [x.row, x.status === "rejected" ? null : x.values])) : null;
  const shown = p.r.rows.filter((x) => show === "all" || x.status === show);
  return (
    <div className={s.block} data-testid="di-result">
      <ProblemList r={p.r} />
      {p.extra !== null && p.extra.length > 0 && (
        <ul className={s.list} data-testid="di-extra">
          {p.extra.map((x, i) => (
            <li key={i} className={s.note}>{say("extraRow", { row: x.row,
              text: sayExtra(lang, x, sayIn(lang, `f.${x.field}` as
                WordKey)) })}</li>))}
        </ul>)}
      <div className={s.cards}>
        <div className={s.card}>
          <span className={s.muted}>{say("rowsRead")}</span>
          <span className={s.big} data-testid="di-count-read">
            {p.r.counts.read}</span>
        </div>
        {STATUSES.map((k) => (
          <div className={s.card} key={k}>
            <span className={s.muted}>{say(k)}</span>
            <span className={s.big} data-testid={`di-count-${k}`}>
              {total(p.r.counts, k)}</span>
            <ExplainLink explanation={countExplain(lang, kind, k,
              p.r.counts, rows, p.fileName)}>
              {say("why")}<span className="visually-hidden"> {say(k)}
              </span></ExplainLink>
          </div>))}
      </div>
      {p.r.kind === "balances" && p.r.rows.length > 0 && (
        <div className={s.block} data-testid="di-totals">
          <h3 className={s.h2}>{say("totals")}</h3>
          <ul className={s.list}>
            {(["ytdGross", "ytdDeductions", "gratuity", "leaveDays"] as
              const).map((f) => {
              const t = p.r.kind === "balances" ? totalsFor(p.r, f) : 0;
              return (
                <li key={f} className={s.line}>
                  <span>{say(`f.${f}` as WordKey)}</span>
                  <strong>{f === "leaveDays" ? say("days",
                    { n: daysPlain(t) })
                    : <Money value={toFils(t)} tween={false} />}</strong>
                  <ExplainLink explanation={totalExplain(lang, f,
                    p.r.kind === "balances" ? p.r.rows : [], p.fileName)}>
                    {say("why")}<span className="visually-hidden">
                      {" "}{say(`f.${f}` as WordKey)}</span></ExplainLink>
                </li>);
            })}
          </ul>
        </div>)}
      <div className={s.chips} role="group" aria-label={say("colResult")}>
        {(["all", ...STATUSES] as const).map((k) => (
          <button key={k} type="button" className={s.chip}
            aria-pressed={show === k} onClick={() => setShow(k)}>
            {say(k)}</button>))}
      </div>
      <div className={s.scroll}>
        <table className={s.table} data-testid="di-rows">
          <thead><tr><th>{say("colRow")}</th><th>{say("colId")}</th>
            <th>{say("colResult")}</th><th>{say("colDetail")}</th>
            {p.r.kind === "balances" && (<>
              <th className={s.end}>{say("colGross")}</th>
              <th className={s.end}>{say("colDeductions")}</th>
              <th className={s.end}>{say("colLeave")}</th>
              <th className={s.end}>{say("colGratuity")}</th></>)}
          </tr></thead>
          <tbody>
            {shown.map((x) => (
              <tr key={x.row} data-status={x.status}>
                <td>{x.row}</td><td>{x.id}</td>
                <td>{say(x.status)}</td>
                <td><Detail r={x} /></td>
                {bal !== null && <Figures v={bal.get(x.row)} />}
              </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function totalsFor(r: BalanceResult, f: typeof BALANCE_FIELDS[number]):
  number {
  let t = 0;
  for (const x of r.rows) {
    if (x.values !== null && x.status !== "rejected") t += x.values[f];
  }
  return t;
}

/** Pick or paste, match, dry run, commit: for one kind of file. */
export function Flow(p: { kind: Kind }) {
  const say = useSay();
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const me = useActor();
  const demo = useDemoPeople();
  const [text, setText] = useState("");
  // A picked file's text is kept here, never shown (it holds pay).
  const [fileText, setFileText] = useState("");
  const [fileName, setFileName] = useState("");
  const [table, setTable] = useState<Table | null>(null);
  const [mapping, setMapping] = useState<Mapping>({});
  const [asAt, setAsAt] = useState(me.today);
  const [result, setResult] = useState<Result | null>(null);
  // The extra check pass (policy dataimport.extraChecks, off by default).
  const [extra, setExtra] = useState<ExtraFinding[] | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const known = useMemo(() => knownWith(demo, state.diBatches),
    [demo, state.diBatches]);
  const fields = FIELDS(p.kind);
  const asAtOk = p.kind === "people" ||
    (parseDate(asAt) !== null && parseDate(asAt)! <= me.today);

  const load = (t: string, name: string): void => {
    const tb = readTable(t);
    setTable(tb);
    setFileName(name);
    setMapping(guessMapping(tb.headers, fields));
    setResult(null);
    setDone(null);
  };
  const run = (): void => {
    if (table === null) return;
    const r: Result = p.kind === "people"
      ? { kind: "people", ...dryRunPeople({ table, mapping, known,
        asOf: me.today }) }
      : { kind: "balances", ...dryRunBalances({ table, mapping, known,
        held: balancesHeld(state.diBatches) }) };
    setResult(r);
    setExtra(p.kind === "people" && state.diSettings.extraChecks === true
      ? extraPeopleFindings(table, mapping, me.today) : null);
    setDone(null);
    dispatch({ type: "di-dryrun", kind: p.kind, by: me.by,
      role: state.role, on: me.today,
      nameHash: sha256(fileName).slice(0, 12), counts: r.counts });
  };
  const writable = result === null ? 0
    : result.counts.new + result.counts.changed;
  const canCommit = me.role === "hr" && !me.readOnly && result !== null &&
    result.problems.length === 0 && writable > 0 && asAtOk &&
    done === null;
  const commit = (): void => {
    if (result === null) return;
    const people: PeopleBatchRow[] = [];
    const balances: BalanceBatchRow[] = [];
    if (result.kind === "people") {
      for (const x of result.rows) {
        if ((x.status === "new" || x.status === "changed") &&
          x.key !== null) people.push({ key: x.key, id: x.id,
          status: x.status, values: x.values });
      }
    } else {
      for (const x of result.rows) {
        if ((x.status === "new" || x.status === "changed") &&
          x.key !== null && x.values !== null) balances.push({ key: x.key,
          id: x.id, status: x.status, values: x.values });
      }
    }
    const contentHash = sha256(fileText);
    const next = state.diSeq + 1;
    dispatch({ type: "di-commit", key: `${p.kind}:${contentHash}:${next}`,
      kind: p.kind, by: me.by, role: state.role, on: me.today, fileName,
      nameHash: sha256(fileName).slice(0, 12),
      contentHash: contentHash.slice(0, 12),
      asOf: p.kind === "balances" ? parseDate(asAt) : null,
      counts: result.counts, people, balances });
    setDone(next);
  };
  const title = say(p.kind === "people" ? "peopleFile" : "balancesFile");
  return (
    <div className={s.frame}>
      <PageHead title={title}
        lede={say(p.kind === "people" ? "peopleLede" : "balancesLede")}
        back={{ label: say("back"), href: hrefOf("dimport") }} />
      <section className={s.block} aria-labelledby="di-s1">
        <h2 className={s.h2} id="di-s1">{say("step1")}</h2>
        <div className={s.field}>
          <label className={s.label} htmlFor="di-file">{say("pick")}</label>
          <input id="di-file" className={s.input} type="file"
            accept=".csv,text/csv,text/plain"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f === undefined) return;
              void f.text().then((t) => {
                setText("");
                setFileText(t);
                load(t, f.name);
              });
            }} />
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="di-paste">{say("paste")}
          </label>
          <textarea id="di-paste" className={s.area} dir="auto"
            value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={text.trim() === ""}
            onClick={() => {
              setFileText(text);
              load(text, sayIn(lang, "pastedName"));
            }}>
            {say("read")}</button>
          {table !== null && table.problem === null && (
            <span className={s.muted} role="status" data-testid="di-read">
              {say("fileRead", { rows: table.rows.length,
                name: fileName })}</span>)}
          {table !== null && table.problem !== null && (
            <span className={s.note} role="status" data-testid="di-bad">
              {sayIn(lang, `p.${table.problem}` as WordKey)}</span>)}
        </div>
      </section>
      {table !== null && table.headers.length > 0 && (
        <section className={s.block} aria-labelledby="di-s2">
          <h2 className={s.h2} id="di-s2">{say("step2")}</h2>
          <div className={s.maps}>
            {fields.map((f) => (
              <div className={s.field} key={f.id}>
                <label className={s.label} htmlFor={`di-map-${f.id}`}>
                  {say(`f.${f.id}` as WordKey)}
                  {f.required ? ` ${say("required")}` : ""}</label>
                <select id={`di-map-${f.id}`} className={s.input}
                  value={mapping[f.id] ?? -1}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setMapping({ ...mapping, [f.id]: v < 0 ? null : v });
                    setResult(null);
                  }}>
                  <option value={-1}>{say("notMapped")}</option>
                  {table.headers.map((h, i) => (
                    <option key={i} value={i}>{h === "" ? `#${i + 1}`
                      : h}</option>))}
                </select>
              </div>))}
            {p.kind === "balances" && (
              <div className={s.field}>
                <label className={s.label} htmlFor="di-asat">
                  {say("asAt")}</label>
                <input id="di-asat" className={s.input} type="text"
                  inputMode="numeric" value={asAt}
                  onChange={(e) => { setAsAt(e.target.value);
                    setResult(null); }} />
                {!asAtOk && <span className={s.muted}>
                  {say("asAtBad")}</span>}
              </div>)}
          </div>
          <p className={s.muted}>{fields.filter((f) => isBankField(f.id))
            .length > 0 ? sayIn(lang, "x.notWritten") : ""}</p>
        </section>)}
      {table !== null && table.headers.length > 0 && (
        <section className={s.block} aria-labelledby="di-s3">
          <h2 className={s.h2} id="di-s3">{say("step3")}</h2>
          <p className={s.muted}>{say("dryLede")}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              data-testid="di-run" disabled={me.readOnly || me.role !== "hr"
                || !asAtOk} onClick={run}>{say("dryRun")}</button>
            {me.role !== "hr" && <span className={s.muted}>
              {say("onlyHr")}</span>}
          </div>
          {result !== null && (
            <ResultView r={result} fileName={fileName}
              extra={extra} />)}
        </section>)}
      {result !== null && (
        <section className={s.block} aria-labelledby="di-s4">
          <h2 className={s.h2} id="di-s4">{say("step4")}</h2>
          {result.problems.length > 0 && <p className={s.note}>
            {say("fixFile")}</p>}
          {result.problems.length === 0 && writable === 0 && (
            <p className={s.note}>{say("nothingToCommit")}</p>)}
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              data-testid="di-commit" disabled={!canCommit}
              onClick={commit}>{say("commit")}</button>
            {done !== null && (
              <a href={hrefOf("dimport", "batch", String(done))}
                data-testid="di-committed" role="status">
                {say("committed", { no: done })}</a>)}
          </div>
        </section>)}
      <PageFoot />
    </div>
  );
}
