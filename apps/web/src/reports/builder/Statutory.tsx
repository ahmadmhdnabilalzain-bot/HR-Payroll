import { useMemo, useState } from "react";
import { AS_OF } from "./clock";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { DownloadPdf } from "../../pdf";
import { Drawer } from "../../ui/Drawer";
import { DownloadData } from "../../ui/DownloadData";
import { buttonClass } from "../../ui/Button";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { sheetsOfPdf } from "../../lib/exportData";
import { BuilderGate } from "./gate";
import type { OutCell } from "./types";
import { monthsBack } from "./statutory/dates";
import { defOf, fillTemplate, layoutDoc, periodText, viewerFrom,
  type PeriodSel } from "./statutory/fill";
import { allTemplates, FIXED_NOTE, type StatutoryTemplate }
  from "./statutory/templates";
import { fillWords, useWS, WS } from "./words-statutory";
import tp from "../../ui/templates/templates.module.css";
import s from "./statutory.module.css";

/** #/reports/statutory: layouts filled from the records. */
export function StatutoryPage() {
  const ws = useWS();
  return (
    <BuilderGate title={ws("title")}>
      <Statutory />
    </BuilderGate>
  );
}

function Cellv(p: { c: OutCell }) {
  const c = p.c;
  return typeof c === "object" ? <Money value={c.fils as never} size="sm" />
    : <>{c}</>;
}

function Statutory() {
  const ws = useWS();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const list = useMemo(() => allTemplates(), []);
  const [id, setId] = useState(list[0]?.id ?? "");
  const [sel, setSel] = useState<PeriodSel>({ month: null });
  const [why, setWhy] = useState(false);
  const t: StatutoryTemplate | undefined = list.find((x) => x.id === id);
  const viewer = viewerFrom(state);
  const res = useMemo(() => t === undefined ? null
    : fillTemplate(t, { data, state }, viewer, sel),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [t, data, state, sel]);
  if (t === undefined || res === null) return <p>{ws("noDataset")}</p>;
  const log = (format: "csv" | "pdf"): void => dispatch({
    type: "rb-export", what: `statutory:${t.id}`, format,
    by: state.meId ?? state.role, role: state.role, on: AS_OF });
  const doc = () => layoutDoc(t, res, lang, sel);
  const months = monthsBack(AS_OF, 12);
  const href = `#/reports/builder?def=${encodeURIComponent(
    JSON.stringify(defOf(t, sel)))}`;
  return (
    <div className={tp.page}>
      <PageHead title={ws("title")} lede={ws("lede")} />
      <div className={s.cols}>
        <Card className={s.side} container>
        <ul className={s.list} aria-label={ws("listLabel")}>
          {list.map((x) => (
            <li key={x.id}>
              <button type="button" className={s.pick}
                aria-pressed={x.id === id}
                onClick={() => { setId(x.id); setSel({ month: null }); }}>
                {x.name[lang]}
              </button>
            </li>
          ))}
        </ul>
        </Card>
        <Card as="section" labelledBy="stat-title" className={s.main}
          container>
          <SectionHeader id="stat-title" level={2}
            title={t.layout.title[lang]} />
          <p className={s.line}>{t.shows[lang]}</p>
          <p className={s.line}>{periodText(t, sel, lang)}</p>
          {t.period?.mode === "month" && (
            <label className={s.field}>
              <span>{ws("period")}</span>
              <select className={s.select} value={sel.month ?? ""}
                onChange={(e) => setSel({ month: e.target.value === ""
                  ? null : e.target.value })}>
                <option value="">{ws("allDates")}</option>
                {months.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
          )}
          <div className={s.actions}>
            <DownloadPdf doc={doc} onRun={() => log("pdf")}
              label={ws("pdfName")} />
            <DownloadData label={ws("download")} source={() => {
              log("csv");
              return sheetsOfPdf(doc());
            }} filename={t.id} />
            <a className={s.link} href={href}>{ws("saveView")}</a>
            <button type="button" className={buttonClass("quiet")}
              onClick={() => setWhy(true)}>{ws("explain")}</button>
          </div>
          <div className={s.scroll}>
            <table className={s.table}>
              <caption className={s.cap}>
                {ws("preview")}: {fillWords(WS.rows, lang,
                  { n: res.rowCount })}
              </caption>
              <thead>
                <tr>{res.columns.map((c) => (
                  <th key={c.id} scope="col" className={
                    c.kind === "text" || c.kind === "date" ||
                    c.kind === "enum" ? s.th : s.thEnd}>
                    {c.label[lang]}
                  </th>))}
                </tr>
              </thead>
              <tbody>
                {res.rows.map((r, i) => (
                  <tr key={i}>{r.map((c, j) => (
                    <td key={j} className={
                      typeof c === "string" ? s.td : s.tdEnd}>
                      <Cellv c={c} />
                    </td>))}
                  </tr>))}
                {res.rows.length === 0 && (
                  <tr><td className={s.td} colSpan={res.columns.length}>
                    {ws("none")}</td></tr>)}
              </tbody>
              {res.totals !== null && (
                <tfoot>
                  <tr>{res.totals.map((c, j) => (
                    <td key={j} className={s.tot}>
                      {j === 0 && c === "" ? ws("total")
                        : <Cellv c={c} />}
                    </td>))}
                  </tr>
                </tfoot>)}
            </table>
          </div>
          {res.columns.some((c) => c.masked) && (
            <p className={s.line}>{ws("masked")}</p>)}
          {res.notes.map((n, i) => (
            <p key={i} className={s.line}>{n[lang]}</p>))}
          {t.gaps.length > 0 && (
            <div>
              <h3 className={s.h3}>{ws("gaps")}</h3>
              <ul className={s.gaps}>{t.gaps.map((g, i) => (
                <li key={i}>{g[lang]}</li>))}</ul>
            </div>)}
          <div className={s.sign}>
            <div className={s.box}><span>{ws("preparedBy")}</span></div>
            <div className={s.box}><span>{ws("reviewedBy")}</span></div>
          </div>
          <div className={s.foot}>
            <p className={s.note} data-fixed-note="">{FIXED_NOTE[lang]}</p>
          </div>
        </Card>
      </div>
      <Drawer open={why} onClose={() => setWhy(false)}
        title={ws("explain")}>
        <p>{ws("whyRows", { n: res.rowCount,
          source: t.dataset })}</p>
        <p>{ws("columns", { list: res.columns.map((c) =>
          c.label[lang]).join(", ") })}</p>
        <h3 className={s.h3}>{ws("fixedNote")}</h3>
        <p>{FIXED_NOTE[lang]}</p>
      </Drawer>
    </div>
  );
}
