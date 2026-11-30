import { useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { downloadBytes } from "../lib/download";
import b from "../ui/button.module.css";
import { amountsHidden } from "../ui/mask";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Frame } from "./Common";
import { HEX64, type ExportScope } from "./model";
import { bytesOf, checksumOf, makeFile, SCHEMA_FIELDS, selectDocs,
  verifies, type Made } from "./exportFile";
import type { EinvApi } from "./useEinv";
import type { WordKey } from "./words";
import x from "./einvoice.module.css";
import l from "../ledger/ledger.module.css";

const SCOPES: readonly ExportScope[] = ["all", "sales", "supplier"];

function Log(p: { api: EinvApi }) {
  const { api } = p;
  const { say } = api;
  const rows = [...api.log].reverse();
  const what = (e: (typeof rows)[number]): string => e.kind === "verify"
    ? say(e.matched ? "x.fmt.verifyYes" : "x.fmt.verifyNo")
    : say(`x.fmt.${e.format}` as WordKey);
  return (
    <section className={l.card} aria-label={say("x.log")} data-static="">
      <h2 className={l.h2}>{say("x.log")}</h2>
      <p className={l.note}>{say("x.logLede")}</p>
      {rows.length === 0 ? <Empty compact title={say("x.logNone")} /> : (
        <div className={x.scroll} role="region" tabIndex={0}
          aria-label={say("x.log")}>
          <table className={`${l.table} ${x.wide}`}>
            <thead><tr>
              {(["when", "by", "what", "file", "count", "checksum"] as const)
                .map((k) => (<th key={k} scope="col">
                  {say(`x.col.${k}` as WordKey)}</th>))}
            </tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={e.seq}>
                <td>{api.day(e.on)}</td><td>{api.who(e.by)}</td>
                <td>{what(e)}</td><td>{e.file}</td>
                <td>{e.kind === "export" ? e.invoices : ""}</td>
                <td className={x.hash}>{e.checksum}</td>
              </tr>))}
            </tbody>
          </table>
        </div>)}
    </section>
  );
}

function Verify(p: { api: EinvApi; current: string }) {
  const { api, current } = p;
  const { say } = api;
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } |
    null>(null);
  const [written, setWritten] = useState("");
  const [result, setResult] = useState<"match" | "no" | "bad" | "nofile" |
    null>(null);
  const run = (): void => {
    const w = written.replace(/\s+/g, "").toLowerCase();
    if (file === null) { setResult("nofile"); return; }
    if (!HEX64.test(w)) { setResult("bad"); return; }
    const ok = verifies(file.bytes, w);
    setResult(ok ? "match" : "no");
    const name = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120);
    api.add({ kind: "verify", file: name === "" ? "file" : name,
      matched: ok, checksum: checksumOf(file.bytes) });
  };
  return (
    <section className={l.card} aria-label={say("x.verify")}>
      <h2 className={l.h2}>{say("x.verify")}</h2>
      <p className={l.note}>{say("x.verifyLede")}</p>
      <div className={l.field}>
        <label htmlFor="ei-file">{say("x.pickFile")}</label>
        <input id="ei-file" type="file" className={l.input}
          onChange={(e) => {
            const f = e.target.files?.[0];
            setResult(null);
            if (f === undefined) { setFile(null); return; }
            void f.arrayBuffer().then((buf) => setFile({ name: f.name,
              bytes: new Uint8Array(buf) }));
          }} />
      </div>
      <div className={l.field}>
        <label htmlFor="ei-written">{say("x.written")}</label>
        <input id="ei-written" className={`${l.input} ${x.hash}`} dir="ltr"
          value={written} onChange={(e) => { setWritten(e.target.value);
            setResult(null); }} />
      </div>
      <div className={l.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => { setWritten(current); setResult(null); }}>
          {say("x.useCurrent")}</button>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={run}>{say("x.verifyNow")}</button>
      </div>
      {result !== null && (
        <p className={x.result} role="status" data-einv="verify"
          data-result={result}>
          {say(result === "match" ? "x.match" : result === "no" ? "x.noMatch"
            : result === "bad" ? "x.badChecksum" : "x.noFile")}</p>)}
    </section>
  );
}

/** `#/einvoice/export`: JSON and XML of the checked invoices. */
export function ExportPage(p: { api: EinvApi }) {
  const { api } = p;
  const { say, checked, today } = api;
  const toast = useToast();
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const [scope, setScope] = useState<ExportScope>("all");
  const [onlyPassing, setOnlyPassing] = useState(false);
  const opts = { scope, onlyPassing, asOf: today };
  const json = useMemo(() => hidden ? null : makeFile(checked, "json", opts),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [hidden, checked, scope, onlyPassing, today]);
  const count = selectDocs(checked, opts).length;
  const take = (format: "json" | "xml"): void => {
    if (hidden || count === 0) return;
    const m: Made = makeFile(checked, format, opts);
    downloadBytes(m.name, m.bytes, m.type);
    api.add({ kind: "export", format, scope, onlyPassing,
      invoices: m.count, file: m.name, checksum: m.checksum,
      bytes: m.bytes.length });
    toast.show(say("x.done", { file: m.name }));
  };
  return (
    <Frame api={api} at="export" title={say("x.title")}
      lede={say("x.lede")}>
      <section className={l.card} aria-label={say("x.scope")}>
        <fieldset className={x.fieldset}>
          <legend className={l.h2}>{say("x.scope")}</legend>
          {SCOPES.map((k) => (
            <label key={k} className={x.choice}>
              <input type="radio" name="scope" checked={scope === k}
                onChange={() => setScope(k)} />
              <span>{say(`x.scope.${k}` as WordKey)}</span>
            </label>))}
        </fieldset>
        <label className={x.choice}>
          <input type="checkbox" checked={onlyPassing}
            onChange={(e) => setOnlyPassing(e.target.checked)} />
          <span>{say("x.onlyPassing")}</span>
        </label>
      </section>
      <section className={l.card} aria-label={say("x.preview")}>
        <h2 className={l.h2}>{say("x.preview")}</h2>
        {hidden ? <p className={l.alert} role="alert">{say("x.hidden")}</p>
          : count === 0 ? <p className={l.alert} role="alert">
            {say("x.empty")}</p> : json !== null && (
            <dl className={l.sums}>
              <div><dt>{say("x.invoices")}</dt>
                <dd data-einv="count">{count}</dd></div>
              <div><dt>{say("x.name")}</dt>
                <dd className={x.hash}>{json.name}</dd></div>
              <div><dt>{say("x.size")}</dt>
                <dd>{say("x.bytes", { n: bytesOf(json.text).length })}</dd>
              </div>
              <div><dt>{say("x.checksum")}</dt>
                <dd className={x.hash} data-einv="checksum">
                  {json.checksum}</dd></div>
            </dl>)}
        <p className={l.note}>{say("x.checksumHelp")}</p>
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={hidden || count === 0}
            onClick={() => take("json")}>{say("x.downloadJson")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={hidden || count === 0}
            onClick={() => take("xml")}>{say("x.downloadXml")}</button>
        </div>
      </section>
      <Verify api={api} current={json?.checksum ?? ""} />
      <section className={l.card} aria-label={say("x.schema")}>
        <h2 className={l.h2}>{say("x.schema")}</h2>
        <p className={l.note}>{say("x.schemaLede")}</p>
        <ul className={x.fieldsList}>
          {SCHEMA_FIELDS.map(([k, v]) => (
            <li key={k}><span className={x.hash}>{k}</span>: {v}</li>))}
        </ul>
      </section>
      <Log api={api} />
    </Frame>
  );
}
