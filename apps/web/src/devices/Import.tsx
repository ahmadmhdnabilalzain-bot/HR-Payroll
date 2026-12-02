import {
  ADAPTERS,
  adapterById,
  dedupe,
  demoCsv,
  demoPunches,
  detectAdapter,
  parsePunches,
  type Deduped,
  type ParseResult,
} from "@payroll/time-client/devices";
import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageFoot, PageHead } from "../ui/templates";
import { holders, keptKeys, mayAct } from "./model";
import { formatName, problemWord } from "./words";
import s from "./devices.module.css";

/** The Demo device's code and the number of staff badges it uses. */
export const DEMO_DEVICE = "DEMO-01";
const DEMO_STAFF = 6;

interface Checked { r: ParseResult; d: Deduped }

/**
 * `#/devices/import`: pasted lines or a file, read by one adapter (or
 * the one the first line shows), checked line by line, then imported:
 * new punches wait to be matched; repeats are counted and left out.
 */
export function ImportPunches() {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [text, setText] = useState("");
  const [fmt, setFmt] = useState("auto");
  const [checked, setChecked] = useState<Checked | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const act = mayAct(state.role);
  const asOf = data.people.asOf;
  const edit = (v: string): void => {
    setText(v);
    setChecked(null);
    setNote(null);
  };
  const check = (): void => {
    const a = fmt === "auto" ? detectAdapter(text) : adapterById(fmt);
    if (a === null) {
      setChecked(null);
      return setNote(t("devices.detectNone"));
    }
    const r = parsePunches(text, a);
    setNote(null);
    setChecked({ r, d: dedupe(r.punches, keptKeys(state)) });
  };
  const runDemo = (): void => {
    const badges = holders(data).slice(0, DEMO_STAFF)
      .map((h) => h.badges[0]).filter((x): x is string => x !== undefined);
    setFmt("csv");
    edit(demoCsv(demoPunches(asOf, DEMO_DEVICE, badges)));
  };
  const commit = (): void => {
    if (checked === null) return;
    const n = checked.d.fresh.length;
    const dup = checked.d.duplicates.length;
    if (n === 0) return setNote(t("devices.nothingNew"));
    dispatch({ type: "dev-import", duplicates: dup,
      punches: checked.d.fresh.map((x) => x.punch),
      source: formatName(checked.r.adapterId) });
    toast.show(t("devices.imported", { n, dup }));
    navigate("devices", "match");
  };
  const chosen = fmt === "auto" ? null : adapterById(fmt);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="di-h">
      <PageHead id="di-h" title={t("devices.importTitle")}
        lede={t("devices.importLede")}
        back={{ label: t("devices.title"), href: hrefOf("devices") }}
        meta={<p className={s.muted}>{t("devices.fictional")}</p>} />
      {!act ? <p className={s.muted}>{t("devices.readOnly")}</p> : (
        <Card container pad="md">
        <div className={s.form}>
          <label className={s.field}>
            <span className={s.label}>{t("devices.format")}</span>
            <select className={s.input} value={fmt}
              onChange={(e) => { setFmt(e.target.value); setChecked(null); }}>
              <option value="auto">{t("devices.detect")}</option>
              {ADAPTERS.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>))}
            </select>
          </label>
          {chosen !== null && (
            <div className={s.field}>
              <span className={s.label}>{t("devices.sample")}</span>
              <Card pad="sm" informational>
                <pre className={s.sample}>{chosen.sample.join("\n")}</pre>
              </Card>
            </div>)}
          <label className={s.field}>
            <span className={s.label}>{t("devices.lines")}</span>
            <textarea className={s.area} value={text} spellCheck={false}
              data-testid="dev-lines" onChange={(e) => edit(e.target.value)}
            />
          </label>
          <label className={s.field}>
            <span className={s.label}>{t("devices.file")}</span>
            <input className={s.input} type="file" accept=".csv,.txt,.log"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f !== undefined) void f.text().then(edit);
              }} />
          </label>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={check}>{t("devices.check")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={runDemo}>{t("devices.demo")}</button>
          </div>
          <p className={s.muted}>{t("devices.demoHint",
            { date: formatDate(asOf, lang) })}</p>
          {note !== null && <p className={s.error} role="alert">{note}</p>}
          {checked !== null && (
            <Result c={checked} onImport={commit} />)}
        </div>
        </Card>)}
      <PageFoot />
    </section>
  );
}

function Result(p: { c: Checked; onImport(): void }) {
  const { t } = useLocale();
  const { r, d } = p.c;
  return (
    <div data-testid="dev-check" role="status">
    <Card variant="flat" container pad="md">
    <div className={s.block}>
      <p className={s.muted}>{t("devices.readAs",
        { format: formatName(r.adapterId) })}</p>
      <p>{t("devices.result", { ok: r.punches.length, bad: r.errors.length,
        dup: d.duplicates.length })}</p>
      {r.errors.length > 0 && (
        <ul className={s.problems} data-testid="dev-problems">
          {r.errors.map((e) => (
            <li key={e.line}>{t("devices.lineNo", { n: e.line })}:{" "}
              {problemWord(e.problem, t)} <code>{e.text}</code></li>))}
        </ul>)}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={d.fresh.length === 0} onClick={p.onImport}>
          {t("devices.doImport", { n: d.fresh.length })}</button>
      </div>
    </div>
    </Card>
    </div>
  );
}
