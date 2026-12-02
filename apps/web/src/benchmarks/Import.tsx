import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { parseSurvey, plan, type Parsed } from "./csv";
import type { ImportMode } from "./model";
import { SampleButton, Tabs } from "./parts";
import { useBenchmarks, type BmApi } from "./useBenchmarks";
import s from "./benchmarks.module.css";

const SHOWN = 50;

/** Every fault, with its line and column, in words. */
function Faults(p: { o: BmApi; r: Parsed }) {
  const { o, r } = p;
  return (
    <div role="alert">
      <Card variant="tinted" tone="critical" informational
        className={s.block}>
        <SectionHeader
          title={o.say("imp.faults", { n: r.errors.length })} />
        <ul className={s.errors}>
          {r.errors.slice(0, SHOWN).map((e, i) => (
            <li key={`${e.line}-${e.code}-${e.col}-${String(i)}`}>
              {e.line > 0 ? o.say("imp.at", { line: e.line }) + " " : ""}
              {o.say(`err.${e.code}`, { col: e.col })}</li>))}
        </ul>
        {r.errors.length > SHOWN && <p className={s.muted}>
          {o.say("imp.more", { n: r.errors.length - SHOWN })}</p>}
        <p className={s.muted}>{o.say("imp.nothing")}</p>
      </Card>
    </div>
  );
}

/** What saving would do, and the rows as they will be stored. */
function Preview(p: { o: BmApi; r: Parsed; mode: ImportMode;
  onSave: () => void }) {
  const { o, r } = p;
  const pl = plan(o.bands, r.bands, p.mode);
  return (
    <Card container className={s.block}>
      <SectionHeader title={o.say("imp.preview")} />
      <p className={s.muted}>{o.say(p.mode === "replace" ? "imp.planReplace"
        : "imp.planAppend", { n: r.bands.length, added: pl.added,
        updated: pl.updated, dropped: pl.dropped })}</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">{o.say("imp.preview")}
          </caption>
          <thead><tr>
            <th scope="col">{o.say("col.grade")}</th>
            <th scope="col">{o.say("col.family")}</th>
            <th scope="col" className={s.num}>{o.say("col.min")}</th>
            <th scope="col" className={s.num}>{o.say("col.mid")}</th>
            <th scope="col" className={s.num}>{o.say("col.max")}</th>
            <th scope="col">{o.say("col.source")}</th>
            <th scope="col">{o.say("col.date")}</th></tr></thead>
          <tbody>
            {r.bands.map((x) => (
              <tr key={`${x.grade}|${x.family}`}>
                <th scope="row">{x.grade}</th><td>{x.family}</td>
                <td className={s.num}><Money value={x.min} size="sm" /></td>
                <td className={s.num}><Money value={x.mid} size="sm" /></td>
                <td className={s.num}><Money value={x.max} size="sm" /></td>
                <td>{x.source}</td><td>{o.day(x.date)}</td></tr>))}
          </tbody>
        </table>
      </div>
      <span className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={p.onSave}>{o.say(p.mode === "replace" ? "imp.saveReplace"
            : "imp.saveAppend")}</button>
      </span>
    </Card>
  );
}

/** `#/benchmarks/import`: paste, check, preview, then save. */
export function Import() {
  const o = useBenchmarks();
  const toast = useToast();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<ImportMode>("replace");
  const [r, setR] = useState<Parsed | null>(null);
  const save = (): void => {
    if (r === null || r.errors.length > 0) return;
    o.act({ type: "bm-import", mode, bands: r.bands, sample: false,
      by: o.me, on: o.stamp() });
    toast.show(o.say("imp.saved", { n: r.bands.length }));
    setText("");
    setR(null);
  };
  return (
    <section className={tpl.page} aria-labelledby="bm-h">
      <PageHead id="bm-h" title={o.say("imp.title")}
        lede={o.say("imp.lede")} />
      <Tabs current="import" />
      <Card informational pad="sm" variant="flat">
        <p className={s.note}>{o.say("imp.format")}</p>
      </Card>
      <Card container className={s.block}>
        <label className={s.field}>
          <span>{o.say("imp.paste")}</span>
          <textarea className={s.paste} value={text} spellCheck={false}
            onChange={(e) => {
              setText(e.target.value);
              setR(null);
            }} />
        </label>
        <fieldset className={s.field}>
          <legend>{o.say("imp.mode")}</legend>
          {(["replace", "append"] as const).map((m) => (
            <label key={m} className={s.radio}>
              <input type="radio" name="bm-mode" checked={mode === m}
                onChange={() => setMode(m)} />
              <span>{o.say(`imp.mode.${m}`)}</span></label>))}
        </fieldset>
        <span className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setR(parseSurvey(text, { grades: o.grades,
              asOf: o.seed.asOf }))}>{o.say("imp.check")}</button>
          <SampleButton o={o} />
        </span>
      </Card>
      {r !== null && r.errors.length > 0 && <Faults o={o} r={r} />}
      {r !== null && r.errors.length === 0 && (
        <Preview o={o} r={r} mode={mode} onSave={save} />)}
    </section>
  );
}
