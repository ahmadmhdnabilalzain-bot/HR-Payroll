import {
  EXPORT_LAYOUTS,
  type ExportLayout,
} from "@payroll/engine";
import { fils } from "@payroll/engine";
import { useId, useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { downloadBytes } from "../lib/download";
import { RUN } from "../ledger/sources";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Money } from "../ui/Money";
import { amountsHidden } from "../ui/mask";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { makeFile, type FileRequest } from "./feed";
import type { ExportFormat } from "./model";
import { exportsOf } from "./model";
import { useGex } from "./useGex";
import { useSay, type Say, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import x from "./gexport.module.css";

/** Days in a month, from the period's year and month (no Date here). */
const lastDay = (period: string): string => {
  const [y, m] = period.split("-").map(Number);
  const leap = (y! % 4 === 0 && y! % 100 !== 0) || y! % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31];
  return `${period}-${String(days[m! - 1]).padStart(2, "0")}`;
};

const layoutWord = (k: ExportLayout): WordKey =>
  `x.layout.${k}` as WordKey;

/** What stopped a file, in words. */
function refusal(say: Say, why: { code: string; journal?: string }): string {
  switch (why.code) {
    case "EXPORT_EMPTY": return say("x.empty");
    case "EXPORT_UNBALANCED": return say("x.unbalanced",
      { id: why.journal ?? "" });
    default: return say("x.bad");
  }
}

/** The log of exports: who, what, when, the hash, the count, the totals. */
function Log(p: { say: Say }) {
  const api = useGex();
  const { lang } = useLocale();
  const id = useId();
  const rows = exportsOf(api.gex).reverse();
  return (
    <Card as="section" labelledBy={id} ariaLabel={p.say("x.log")}
      pad="md" informational>
      <div className={x.stack}>
        <SectionHeader id={id} title={p.say("x.log")} />
        <p className={l.note}>{p.say("x.logLede")}</p>
        {rows.length === 0 ? <Empty compact title={p.say("x.logNone")} />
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
      </div>
    </Card>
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
  const layoutId = useId();
  const resultId = useId();
  const [layout, setLayout] = useState<ExportLayout>("generic");
  const [from, setFrom] = useState(`${RUN}-01`);
  const [to, setTo] = useState(lastDay(RUN));
  const [bom, setBom] = useState(true);
  const [checksum, setChecksum] = useState(false);
  const req: FileRequest = { layout, from, to, bom, format: "csv",
    checksum };
  const dates = from <= to;
  const plan = useMemo(() => hidden || !dates ? null
    : makeFile(api.ledger, api.mode, req),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [hidden, dates, api.ledger, api.mode, layout, from, to, bom,
    checksum]);
  const take = (f: ExportFormat): void => {
    const r = makeFile(api.ledger, api.mode, { ...req, format: f });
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
  return (
    <div className={t0.page}>
      <PageHead title={say("x.title")} lede={say("x.lede")}
        state={hidden ? { word: say("x.st.hidden"), tone: "warning" }
          : ok ? { word: say("x.st.ready"), tone: "success" }
            : { word: say("x.st.stop"), tone: "warning" }} />
      <Card as="section" labelledBy={layoutId}
        ariaLabel={say("x.layout")} pad="md" container>
        <div className={x.stack}>
          <SectionHeader id={layoutId} title={say("x.layout")} />
          <fieldset className={x.fieldset}>
            <legend className="visually-hidden">{say("x.layout")}</legend>
            {EXPORT_LAYOUTS.map((k) => (
              <label key={k} className={x.choice}>
                <input type="radio" name="layout" checked={layout === k}
                  onChange={() => setLayout(k)} />
                <span className={x.choiceText}>
                  <span>{say(layoutWord(k))}</span>
                  <span className={l.note}>
                    {say(`x.help.${k}` as WordKey)}</span>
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
            <input type="checkbox" checked={checksum}
              onChange={(e) => setChecksum(e.target.checked)} />
            <span>{say("x.checksum")}</span>
          </label>
        </div>
      </Card>
      <Card as="section" labelledBy={resultId}
        ariaLabel={say("x.result")} pad="md" container>
        <div className={x.stack}>
          <SectionHeader id={resultId} title={say("x.result")} />
          {hidden ? <p className={l.alert} role="alert">
            {say("x.hidden")}</p>
            : stop !== null ? (
              <>
                {stop.code === "EXPORT_EMPTY"
                  ? <Empty compact title={say("x.empty")} />
                  : <p className={l.alert} role="alert">
                    {refusal(say, stop)}</p>}
              </>)
              : plan !== null && plan.ok ? (
                <>
                  <div className={x.sums}>
                    <StatTile flat label={say("x.journals")}
                      value={plan.file.journals} />
                    <StatTile flat label={say("x.records")}
                      value={plan.file.records} />
                    <StatTile flat label={say("x.debits")}
                      value={<Money value={fils(plan.file.debit)}
                        tween={false} />} />
                    <StatTile flat label={say("x.credits")}
                      value={<Money value={fils(plan.file.credit)}
                        tween={false} />} />
                  </div>
                  <p className={l.note}>{say(plan.file.tiesToTrial
                    ? "x.ties" : "x.tiesNot")}</p>
                </>) : null}
          <div className={l.acts}>
            <Button variant="primary" disabled={!ok}
              onClick={() => take("csv")}>{say("x.downloadCsv")}</Button>
            <Button disabled={!ok} onClick={() => take("xlsx")}>
              {say("x.downloadXlsx")}</Button>
          </div>
        </div>
      </Card>
      <Log say={say} />
      <PageFoot />
    </div>
  );
}
