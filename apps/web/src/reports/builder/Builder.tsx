import { Labelled } from "../Labelled";
import { amountsHidden } from "../../ui/mask";
import { useEffect, useMemo, useState } from "react";
import { loadOvertimeRows } from "./datasets/overtime";
import type { Fils } from "@payroll/engine";
import { ExplainLink } from "../../components/explain";
import type { Explanation } from "../../components/explain";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { DownloadPdf } from "../../pdf/DownloadPdf";
import { DownloadData } from "../../ui/DownloadData";
import { MONEY_MASK } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import b from "../../ui/button.module.css";
import t from "../../ui/templates/templates.module.css";
import {
  datasetById, datasetsFor,
} from "./datasets";
import {
  defaultDef, resultPdfDoc, resultSheet, runReport, validateDef, viewerOf,
  visibleColumns,
} from "./engine";
import { BuilderGate } from "./gate";
import type {
  Agg, BuilderColumn, BuilderDataset, Filter, FilterOp, OutCell, ReportDef,
  RunResult, Words,
} from "./types";
import { ViewsPanel } from "./ViewsPanel";
import { useW, type WKey } from "./words";
import s from "./builder.module.css";

const OPS: readonly [FilterOp, WKey][] = [["eq", "opEq"], ["ne", "opNe"],
  ["gt", "opGt"], ["lt", "opLt"], ["contains", "opContains"],
  ["between", "opBetween"]];
const AGGS: readonly [Agg, WKey][] = [["sum", "aggSum"],
  ["count", "aggCount"], ["avg", "aggAvg"], ["min", "aggMin"],
  ["max", "aggMax"]];
const plain = (k: BuilderColumn["kind"]): Agg =>
  k === "money" || k === "number" ? "sum" : "count";

/** Whatever the engine's check returns, as a list of problems. */
function problems(v: unknown): string[] {
  if (v === null || v === undefined || v === true) return [];
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.map(String);
  return [];
}

function Cell(p: { c: OutCell }) {
  if (typeof p.c === "object") {
    return <Money value={p.c.fils as Fils} size="sm" tween={false} />;
  }
  if (typeof p.c === "number") {
    return <span dir="ltr" className={s.num}>{p.c}</span>;
  }
  return <span className={s.text}>{p.c}</span>;
}

/** A report from `#/reports/builder?def=<JSON>`, only if it is valid
 * for this viewer's seat; anything else is ignored. */
export function defFromHash(hash: string, v: ReturnType<typeof viewerOf>)
  : ReportDef | null {
  const q = hash.split("?")[1];
  const raw = q === undefined ? null : new URLSearchParams(q).get("def");
  if (raw === null) return null;
  try {
    const d = JSON.parse(raw) as ReportDef;
    const ds = typeof d.dataset === "string" ? datasetById(d.dataset)
      : undefined;
    if (ds === undefined || !datasetsFor(v).some((x) => x.id === ds.id) ||
      !Array.isArray(d.columns) || !Array.isArray(d.filters) ||
      problems(validateDef(d, ds, v)).length > 0) return null;
    return d;
  } catch { return null; }
}

/** The report page: choose, filter, group, sort, read, download. */
export function BuilderPage() {
  const w = useW();
  return (
    <BuilderGate title={w("title")}>
      <BuilderBody />
    </BuilderGate>
  );
}

function BuilderBody() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const w = useW();
  const v = viewerOf(state);
  const sets = datasetsFor(v);
  const [start] = useState(() => defFromHash(window.location.hash, v));
  const [dsId, setDsId] = useState<string>(start?.dataset ??
    sets[0]?.id ?? "");
  const ds: BuilderDataset | undefined =
    datasetById(dsId) ?? sets[0];
  const [def, setDef] = useState<ReportDef | null>(() =>
    start ?? (ds === undefined ? null : defaultDef(ds, v)));
  if (ds === undefined || def === null) {
    return (
      <div className={t.page}>
        <PageHead title={w("title")} lede={w("lede")} />
        <p>{w("sourceNone")}</p>
      </div>);
  }
  const pick = (id: string): void => {
    const next = datasetById(id);
    if (next === undefined) return;
    setDsId(id);
    setDef(defaultDef(next, v));
  };
  return (
    <Inner ds={ds} def={def} setDef={setDef} sets={sets} pick={pick}
      lang={lang} w={w} ctx={{ data, state }}
      audit={(what, format) => dispatch({ type: "rb-export", what, format,
        by: state.role, role: state.role,
        on: data.workforce.seed.asOf } as never)} />
  );
}

type Wf = ReturnType<typeof useW>;

function Inner(p: {
  ds: BuilderDataset; def: ReportDef; sets: readonly BuilderDataset[];
  setDef(d: ReportDef): void; pick(id: string): void;
  lang: "en" | "ar"; w: Wf;
  ctx: Parameters<typeof runReport>[2];
  audit(what: string, format: "csv" | "pdf"): void;
}) {
  const { ds, def, w, lang, ctx } = p;
  const v = viewerOf(ctx.state);
  const cols = visibleColumns(ds, v);
  const label = (id: string): string =>
    cols.find((c) => c.id === id)?.label[lang] ?? id;
  const bad = problems(validateDef(def, ds, v));
  // Overtime reads the Time data, a lazy chunk: re-run once loaded.
  const [loaded, setLoaded] = useState(0);
  useEffect(() => {
    if (ds.id !== "overtime") return;
    void loadOvertimeRows().then(() => setLoaded((n) => n + 1));
  }, [ds.id]);
  const result: RunResult | null = useMemo(() => {
    if (bad.length > 0 || def.columns.length === 0) return null;
    try { return runReport(def, ds, ctx, v); } catch { return null; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def, ds, ctx.data, ctx.state, bad.length, loaded]);
  const set = (patch: Partial<ReportDef>): void =>
    p.setDef({ ...def, ...patch });
  const chosen = def.columns
    .map((id) => cols.find((c) => c.id === id))
    .filter((c): c is BuilderColumn => c !== undefined);
  const rest = cols.filter((c) => !def.columns.includes(c.id));
  const toggle = (id: string, on: boolean): void =>
    set({ columns: on ? [...def.columns, id]
      : def.columns.filter((x) => x !== id) });
  const move = (id: string, by: -1 | 1): void => {
    const i = def.columns.indexOf(id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= def.columns.length) return;
    const next = [...def.columns];
    [next[i], next[j]] = [next[j]!, next[i]!];
    set({ columns: next });
  };
  const setFilter = (i: number, patch: Partial<Filter>): void =>
    set({ filters: def.filters.map((f, k) => k === i ? { ...f, ...patch }
      : f) });
  const title = ds.label[lang];
  const hide = amountsHidden(ctx.state);
  const aggCols = chosen.filter((c) => c.id !== def.groupBy);
  const rowsText = result === null ? "" : result.rowCount === 1
    ? w("rowsOne") : w("rows", { n: result.rowCount });
  return (
    <div className={t.page}>
      <PageHead title={w("title")} lede={w("lede")}
        actions={result === null ? null : (
          <>
            <DownloadData filename={`report-${ds.id}`}
              source={() => {
                p.audit(ds.id, "csv");
                return [resultSheet(result, title)];
              }} />
            <DownloadPdf filename={`report-${ds.id}`}
              onRun={() => p.audit(ds.id, "pdf")}
              doc={() => resultPdfDoc(result, title, lang)} />
          </>)} />
      <Labelled label={w("controls")}>
      <div className={s.grid}>
        <Card as="section" labelledBy="rb-source" className={s.span4}
          container>
        <div className={s.group} role="group" aria-label={w("source")}
          aria-labelledby="rb-source">
          <SectionHeader id="rb-source" level={2} title={w("source")} />
          <div className={[b.seg, b.segWrap, s.pills].join(" ")}>
            {p.sets.map((d) => (
              <button key={d.id} type="button" aria-pressed={d.id === ds.id}
                className={b.segItem} onClick={() => p.pick(d.id)}>
                {d.label[lang]}</button>
            ))}
          </div>
          <ExplainLink explanation={sourceExplain(ds, def, result, w, lang,
            label)}>{w("howSource")}</ExplainLink>
        </div>
        </Card>
        <Card as="section" labelledBy="rb-columns" className={s.span4}
          container>
        <div className={s.group} role="group" aria-labelledby="rb-columns">
          <SectionHeader id="rb-columns" level={2} title={w("columns")} />
          <ul className={s.list}>
            {chosen.map((c, i) => (
              <li key={c.id} className={s.item}>
                <label className={s.check}>
                  <input type="checkbox" checked
                    aria-label={w("columnShow", { name: c.label[lang] })}
                    onChange={() => toggle(c.id, false)} />
                  <span>{c.label[lang]}</span>
                </label>
                <button type="button"
                  className={`${b.btn} ${b.secondary} ${s.small}`}
                  disabled={i === 0}
                  aria-label={w("moveUp", { name: c.label[lang] })}
                  onClick={() => move(c.id, -1)}>{w("up")}</button>
                <button type="button"
                  className={`${b.btn} ${b.secondary} ${s.small}`}
                  disabled={i === chosen.length - 1}
                  aria-label={w("moveDown", { name: c.label[lang] })}
                  onClick={() => move(c.id, 1)}>{w("down")}</button>
              </li>
            ))}
            {rest.map((c) => (
              <li key={c.id} className={s.item}>
                <label className={s.check}>
                  <input type="checkbox" checked={false}
                    aria-label={w("columnShow", { name: c.label[lang] })}
                    onChange={() => toggle(c.id, true)} />
                  <span>{c.label[lang]}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
        </Card>
        <Card as="section" labelledBy="rb-filters" container
          className={`${s.span12} ${s.after1}`}>
        <div className={s.group} role="group" aria-labelledby="rb-filters">
          <SectionHeader id="rb-filters" level={2} title={w("filters")} />
          {def.filters.length === 0 && <p>{w("filterNone")}</p>}
          {def.filters.map((f, i) => {
            const cm = cols.find((c) => c.id === f.col);
            const mk = hide && cm !== undefined &&
              (cm.kind === "money" || cm.pay === true);
            return (
            <div key={i} className={s.filter}>
              <select value={f.col} className={s.field}
                aria-label={w("filterColumn", { n: i + 1 })}
                onChange={(e) => setFilter(i, { col: e.target.value })}>
                {cols.map((c) => (
                  <option key={c.id} value={c.id}>{c.label[lang]}</option>
                ))}
              </select>
              <select value={f.op} className={s.field}
                aria-label={w("filterOp", { n: i + 1 })}
                onChange={(e) =>
                  setFilter(i, { op: e.target.value as FilterOp })}>
                {OPS.map(([o, k]) => (
                  <option key={o} value={o}>{w(k)}</option>))}
              </select>
              <input type="text" value={mk ? MONEY_MASK : f.value}
                readOnly={mk} dir="auto" className={s.field}
                aria-label={w("filterValue", { n: i + 1 })}
                onChange={(e) => setFilter(i, { value: e.target.value })} />
              {f.op === "between" && (
                <input type="text" value={mk ? MONEY_MASK : f.to ?? ""}
                  readOnly={mk} dir="auto" className={s.field}
                  aria-label={w("filterTo", { n: i + 1 })}
                  onChange={(e) => setFilter(i, { to: e.target.value })} />
              )}
              <button type="button"
                  className={`${b.btn} ${b.secondary} ${s.small}`}
                aria-label={w("filterRemove", { n: i + 1 })}
                onClick={() => set({ filters: def.filters
                  .filter((_, k) => k !== i) })}>×</button>
            </div>
            );
          })}
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => set({ filters: [...def.filters,
              { col: cols[0]?.id ?? "", op: "eq", value: "" }] })}>
            {w("filterAdd")}</button>
        </div>
        </Card>
        <Card className={s.span4} container>
        <div className={s.group}>
          <label className={s.row}>
            <span>{w("group")}</span>
            <select className={s.field} value={def.groupBy ?? ""}
              onChange={(e) => set({ groupBy: e.target.value === ""
                ? null : e.target.value })}>
              <option value="">{w("groupNone")}</option>
              {cols.map((c) => (
                <option key={c.id} value={c.id}>{c.label[lang]}</option>
              ))}
            </select>
          </label>
          {def.groupBy !== null && aggCols.map((c) => (
            <label key={c.id} className={s.row}>
              <span>{w("aggFor", { name: c.label[lang] })}</span>
              <select className={s.field}
                value={def.aggs[c.id] ?? plain(c.kind)}
                onChange={(e) => set({ aggs: { ...def.aggs,
                  [c.id]: e.target.value as Agg } })}>
                {AGGS.map(([a, k]) => (
                  <option key={a} value={a}>{w(k)}</option>))}
              </select>
            </label>
          ))}
          <label className={s.row}>
            <span>{w("sort")}</span>
            <select className={s.field} value={def.sort?.col ?? ""}
              onChange={(e) => set({ sort: e.target.value === "" ? null
                : { col: e.target.value, dir: def.sort?.dir ?? "asc" } })}>
              <option value="">{w("sortNone")}</option>
              {chosen.map((c) => (
                <option key={c.id} value={c.id}>{c.label[lang]}</option>
              ))}
            </select>
          </label>
          {def.sort !== null && (
            <label className={s.row}>
              <span>{w("sortDir")}</span>
              <select className={s.field} value={def.sort.dir}
                onChange={(e) => set({ sort: { col: def.sort!.col,
                  dir: e.target.value as "asc" | "desc" } })}>
                <option value="asc">{w("asc")}</option>
                <option value="desc">{w("desc")}</option>
              </select>
            </label>
          )}
          <label className={s.check}>
            <input type="checkbox" checked={def.totals}
              onChange={(e) => set({ totals: e.target.checked })} />
            <span>{w("totals")}</span>
          </label>
        </div>
        </Card>
      </div>
      </Labelled>
      <Labelled label={w("result")}>
        <Card as="section" labelledBy="rb-result" container>
        <SectionHeader id="rb-result" level={2} title={w("result")} />
        {hide && (
          <p className={s.note}>
            {ctx.state.role === "it" ? w("itNote") : w("hidden")}</p>)}
        {bad.length > 0 && (
          <p role="alert" className={s.note}>
            {w("invalid", { why: bad.join(", ") })}</p>)}
        {bad.length === 0 && def.columns.length === 0 && (
          <p>{w("noColumns")}</p>)}
        {result !== null && (
          <>
            <p className={s.count} aria-live="polite">{rowsText}</p>
            {result.notes.length > 0 && (
              <ul className={s.notes} aria-label={w("notes")}>
                {result.notes.map((n: Words, i) => (
                  <li key={i}>{n[lang]}</li>))}
              </ul>)}
            <div className={s.scroll} tabIndex={0} role="region"
              aria-label={w("table")}>
              <table className={s.table}>
                <caption className={s.cap}>{title}</caption>
                <thead>
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c.id} scope="col"
                        data-end={c.kind !== "text" && c.kind !== "enum"}>
                        {c.label[lang]}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r, i) => (
                    <tr key={i}>
                      {r.map((c, k) => (
                        <td key={k}
                          data-end={result.columns[k]!.kind !== "text" &&
                            result.columns[k]!.kind !== "enum"}>
                          <Cell c={c} /></td>))}
                    </tr>))}
                </tbody>
                {result.totals !== null && (
                  <tfoot>
                    <tr>
                      {result.totals.map((c, k) => (
                        <td key={k}
                          data-end={result.columns[k]!.kind !== "text" &&
                            result.columns[k]!.kind !== "enum"}>
                          {k === 0 && typeof c === "string" && c === ""
                            ? <strong>{w("totalsRow")}</strong>
                            : <strong><Cell c={c} /></strong>}</td>))}
                    </tr>
                  </tfoot>)}
              </table>
            </div>
            {result.rows.length === 0 && <p>{w("empty")}</p>}
            {result.totals !== null && (
              <ExplainLink explanation={totalsExplain(ds, def, result, w,
                lang, label)}>{w("howTotals")}</ExplainLink>)}
          </>
        )}
        <div className={s.foot}>
          <p className={s.source}>{w("fromLine",
            { source: ds.source[lang] })}</p>
        </div>
      </Card></Labelled>
      <ViewsPanel def={def} dataset={ds}
        onLoad={(d) => {
          const next = datasetById(d.dataset);
          if (next === undefined) return;
          p.pick(d.dataset);
          p.setDef(d);
        }} />
    </div>
  );
}

const AGG_KEY: Record<Agg, WKey> = { sum: "aggSum", count: "aggCount",
  avg: "aggAvg", min: "aggMin", max: "aggMax" };

function base(id: string, title: string, summary: string, subject: string,
  rows: number, w: Wf, steps: Explanation["steps"], from: string)
  : Explanation {
  return {
    id, title, subject, summary,
    result: { label: w("exRowsLabel"),
      value: { kind: "count", n: rows, text: String(rows) } },
    inputs: [{ label: w("exInputSource"),
      value: { kind: "text", text: from }, from }],
    rules: [{ text: w("exRule"), status: "convention", statusLabel: null,
      citation: w("exCite") }],
    steps,
    notComputed: [w("exNone")],
    scope: w("exScope"),
  };
}

/** The dataset source and how the rows were narrowed. */
function sourceExplain(ds: BuilderDataset, def: ReportDef,
  r: RunResult | null, w: Wf, lang: "en" | "ar",
  label: (id: string) => string): Explanation {
  const steps: Explanation["steps"] = [{ text: w("exStepSource",
    { name: ds.label[lang], how: ds.explain[lang] }) }];
  for (const f of def.filters) {
    const op = OPS.find(([o]) => o === f.op);
    steps.push({ text: w("exStepFilter", { col: label(f.col),
      op: op === undefined ? f.op : w(op[1]),
      value: f.op === "between" ? `${f.value} – ${f.to ?? ""}`
        : f.value }) });
  }
  if (def.groupBy !== null) {
    steps.push({ text: w("exStepGroup", { col: label(def.groupBy) }) });
  }
  const n = r?.rowCount ?? 0;
  steps.push({ text: w("exStepRows"),
    value: { kind: "count", n, text: String(n) } });
  return base(`builder:source:${ds.id}`,
    w("exSourceTitle", { name: ds.label[lang] }),
    w("exSourceSummary"), w("exSourceSubject", { name: ds.label[lang] }),
    n, w, steps, ds.source[lang]);
}

/** How each totals cell was added up. */
function totalsExplain(ds: BuilderDataset, def: ReportDef, r: RunResult,
  w: Wf, lang: "en" | "ar", label: (id: string) => string): Explanation {
  const steps: Explanation["steps"] = r.columns.map((c) => {
    if (c.masked) {
      return { text: w("exStepMasked", { col: c.label[lang] }) };
    }
    const a = def.aggs[c.id] ?? (def.groupBy === null ? "sum"
      : plain(c.kind));
    return { text: w("exStepAgg", { col: label(c.id) || c.label[lang],
      agg: w(AGG_KEY[a]), n: r.rowCount }) };
  });
  const out = base(`builder:totals:${ds.id}`,
    w("exTotalsTitle", { name: ds.label[lang] }), w("exTotalsSummary"),
    w("exSourceSubject", { name: ds.label[lang] }), r.rowCount, w,
    steps.length === 0 ? [{ text: w("exStepRows") }] : steps,
    ds.source[lang]);
  out.inputs[0] = { label: w("exTotalsInput"),
    value: { kind: "text", text: String(r.rowCount) },
    from: ds.source[lang] };
  return out;
}
