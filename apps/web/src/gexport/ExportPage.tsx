import {
  EXPORT_LAYOUTS,
  XERO_LINE_LIMIT,
  isImportReady,
  type ExportLayout,
} from "@payroll/engine";
import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { downloadBytes } from "../lib/download";
import { Page } from "../ledger/bits";
import { RUN } from "../ledger/sources";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { amountsHidden } from "../ui/mask";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { makeFile, type FileRequest } from "./feed";
import type { ExportFormat } from "./model";
import { exportsOf } from "./model";
import { useGex } from "./useGex";
import { useSay, type Say, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import x from "./gexport.module.css";

const lastDay = (period: string): string => {
  const [y, m] = period.split("-").map(Number);
  return `${period}-${String(new Date(Date.UTC(y!, m!, 0)).getUTCDate())
    .padStart(2, "0")}`;
};

const layoutWord = (k: ExportLayout): WordKey =>
  `x.layout.${k}` as WordKey;

/** What stopped a file, in words. */
function refusal(say: Say, why: { code: string; unmapped?: string[];
  journal?: string; lines?: number; limit?: number }): string {
  switch (why.code) {
    case "EXPORT_EMPTY": return say("x.empty");
    case "EXPORT_UNMAPPED": return say("x.unmapped",
      { codes: (why.unmapped ?? []).join(", ") });
    case "EXPORT_TOO_MANY_LINES": return say("x.tooMany",
      { lines: why.lines ?? 0, limit: why.limit ?? XERO_LINE_LIMIT });
    case "EXPORT_UNBALANCED": return say("x.unbalanced",
      { id: why.journal ?? "" });
    case "EXPORT_CSV_ONLY": return say("x.csvOnly");
    default: return say("x.bad");
  }
}

/** The log of exports: who, what, when, the hash, the count, the totals. */
function Log(p: { say: Say }) {
  const api = useGex();
  const { lang } = useLocale();
  const rows = exportsOf(api.gex).reverse();
  return (
    <section className={l.card} aria-label={p.say("x.log")}>
      <h2 className={l.h2}>{p.say("x.log")}</h2>
      <p className={l.note}>{p.say("x.logLede")}</p>
      {rows.length === 0 ? <p className={l.note}>{p.say("x.logNone")}</p>
        : (
          <div className={x.scroll} role="region" tabIndex={0}
            aria-label={p.say("x.log")}>
            <table className={l.table}>
              <thead><tr>
                {(["when", "by", "layout", "dates", "file", "records",
                  "debits", "credits", "hash"] as const).map((k) => (
                  <th key={k} scope="col">{p.say(`x.col.${k}` as
                    WordKey)}</th>))}
              </tr></thead>
              <tbody>{rows.map((e) => (
                <tr key={e.seq}>
                  <td>{formatDate(e.on, lang)}</td>
                  <td>{api.d.employee(e.by).name[lang]}</td>
                  <td>{p.say(layoutWord(e.layout))}</td>
                  <td>{e.from} / {e.to}</td>
                  <td>{e.file}</td>
                  <td>{e.records}</td>
                  <td><Money value={fils(BigInt(e.debit))} tween={false} />
                  </td>
                  <td><Money value={fils(BigInt(e.credit))} tween={false} />
                  </td>
                  <td className={x.hash}>{e.hash}</td>
                </tr>))}
              </tbody>
            </table>
          </div>)}
    </section>
  );
}

/** `#/ledger/export`: choose the layout and dates, see what the file
 * holds, take it. Reading only: the books are the same afterwards. */
export function ExportPage() {
  const api = useGex();
  const say = useSay();
  const toast = useToast();
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const [layout, setLayout] = useState<ExportLayout>("generic");
  const [from, setFrom] = useState(`${RUN}-01`);
  const [to, setTo] = useState(lastDay(RUN));
  const [bom, setBom] = useState(true);
  const [checksum, setChecksum] = useState(false);
  const ready = isImportReady(layout);
  const req: FileRequest = { layout, from, to, bom, format: "csv",
    checksum: checksum && !ready };
  const dates = from <= to;
  const plan = useMemo(() => hidden || !dates ? null
    : makeFile(api.ledger, api.mode, api.map, req),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [hidden, dates, api.ledger, api.mode, api.map, layout, from, to, bom,
    checksum]);
  const take = (f: ExportFormat): void => {
    const r = makeFile(api.ledger, api.mode, api.map, { ...req,
      format: f });
    if (!r.ok || !r.file.tiesToTrial) return;
    const { file } = r;
    downloadBytes(file.name, file.bytes, file.type);
    api.add({ kind: "export", layout, from, to, format: f,
      file: file.name, journals: file.journals, records: file.records,
      debit: file.debit.toString(), credit: file.credit.toString(),
      hash: file.hash, checksum: req.checksum, bom: f === "csv" && bom });
    toast.show(say("x.done", { file: file.name }));
  };
  const stop = plan !== null && !plan.ok ? plan.why : null;
  const ok = plan !== null && plan.ok && plan.file.tiesToTrial;
  const setLayoutTo = (k: ExportLayout): void => {
    setLayout(k);
    setBom(!isImportReady(k));
  };
  return (
    <Page>
      <PageHead title={say("x.title")} lede={say("x.lede")} />
      <section className={l.card} aria-label={say("x.layout")}>
        <fieldset className={x.fieldset}>
          <legend className={l.h2}>{say("x.layout")}</legend>
          {EXPORT_LAYOUTS.map((k) => (
            <label key={k} className={x.choice}>
              <input type="radio" name="layout" checked={layout === k}
                onChange={() => setLayoutTo(k)} />
              <span className={x.choiceText}>
                <span>{say(layoutWord(k))}</span>
                <span className={l.note}>{say(`x.help.${k}` as WordKey,
                  { limit: XERO_LINE_LIMIT })}</span>
              </span>
            </label>))}
        </fieldset>
        <div className={x.row}>
          <div className={l.field}>
            <label htmlFor="gx-from">{say("x.from")}</label>
            <input id="gx-from" type="date" className={l.input}
              value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className={l.field}>
            <label htmlFor="gx-to">{say("x.to")}</label>
            <input id="gx-to" type="date" className={l.input} value={to}
              onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        {!dates && <p className={l.alert} role="alert">
          {say("x.badDates")}</p>}
        <label className={x.choice}>
          <input type="checkbox" checked={bom}
            onChange={(e) => setBom(e.target.checked)} />
          <span>{say("x.bom")}</span>
        </label>
        <label className={x.choice}>
          <input type="checkbox" checked={checksum && !ready}
            disabled={ready} onChange={(e) =>
              setChecksum(e.target.checked)} />
          <span className={x.choiceText}>
            <span>{say("x.checksum")}</span>
            {ready && <span className={l.note}>
              {say("x.checksumOff")}</span>}
          </span>
        </label>
      </section>
      <section className={l.card} aria-label={say("x.result")}>
        <h2 className={l.h2}>{say("x.result")}</h2>
        {hidden ? <p className={l.alert} role="alert">
          {say("x.hidden")}</p>
          : stop !== null ? (
            <>
              <p className={l.alert} role="alert">
                {refusal(say, stop)}</p>
              {stop.code === "EXPORT_UNMAPPED" && (
                <a className={`${b.btn} ${b.secondary}`}
                  href="#/setup/erp/gl">{say("x.unmappedLink")}</a>)}
            </>)
            : plan !== null && plan.ok ? (
              <>
                <dl className={l.sums}>
                  <div><dt>{say("x.journals")}</dt>
                    <dd>{plan.file.journals}</dd></div>
                  <div><dt>{say("x.records")}</dt>
                    <dd>{plan.file.records}</dd></div>
                  <div><dt>{say("x.debits")}</dt>
                    <dd><Money value={fils(plan.file.debit)}
                      tween={false} /></dd></div>
                  <div><dt>{say("x.credits")}</dt>
                    <dd><Money value={fils(plan.file.credit)}
                      tween={false} /></dd></div>
                </dl>
                <p className={l.note}>{say(plan.file.tiesToTrial
                  ? "x.ties" : "x.tiesNot")}</p>
              </>) : null}
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!ok} onClick={() => take("csv")}>
            {say("x.downloadCsv")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!ok || ready} onClick={() => take("xlsx")}>
            {say("x.downloadXlsx")}</button>
        </div>
        {ready && <p className={l.note}>{say("x.csvOnly")}</p>}
      </section>
      <Log say={say} />
      <PageFoot />
    </Page>
  );
}
