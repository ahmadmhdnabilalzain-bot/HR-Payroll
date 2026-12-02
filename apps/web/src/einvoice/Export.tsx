import { useId, useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { downloadBytes } from "../lib/download";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { amountsHidden } from "../ui/mask";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Frame, Notice } from "./Common";
import { HEX64, type ExportScope } from "./model";
import { bytesOf, checksumOf, makeFile, SCHEMA_FIELDS, selectDocs,
  verifies, type Made } from "./exportFile";
import type { EinvApi } from "./useEinv";
import type { WordKey } from "./words";
import x from "./einvoice.module.css";

const SCOPES: readonly ExportScope[] = ["all", "sales", "supplier"];

function Log(p: { api: EinvApi }) {
  const { api } = p;
  const { say } = api;
  const rows = [...api.log].reverse();
  const what = (e: (typeof rows)[number]): string => e.kind === "verify"
    ? say(e.matched ? "x.fmt.verifyYes" : "x.fmt.verifyNo")
    : say(`x.fmt.${e.format}` as WordKey);
  return (
    <Card as="section" ariaLabel={say("x.log")} informational pad="md">
      <div className={x.stack}>
        <SectionHeader level={2} title={say("x.log")} />
        <p className={x.note}>{say("x.logLede")}</p>
        {rows.length === 0 ? <Empty compact title={say("x.logNone")} /> : (
          <div className={x.scroll} role="region" tabIndex={0}
            aria-label={say("x.log")}>
            <table className={x.table}>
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
      </div>
    </Card>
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
    <Card as="section" ariaLabel={say("x.verify")} pad="md">
      <div className={x.stack}>
        <SectionHeader level={2} title={say("x.verify")} />
        <p className={x.note}>{say("x.verifyLede")}</p>
        <div className={x.field}>
          <label htmlFor="ei-file">{say("x.pickFile")}</label>
          <input id="ei-file" type="file" className={x.input}
            onChange={(e) => {
              const f = e.target.files?.[0];
              setResult(null);
              if (f === undefined) { setFile(null); return; }
              void f.arrayBuffer().then((buf) => setFile({ name: f.name,
                bytes: new Uint8Array(buf) }));
            }} />
        </div>
        <div className={x.field}>
          <label htmlFor="ei-written">{say("x.written")}</label>
          <input id="ei-written" className={`${x.input} ${x.hash}`} dir="ltr"
            value={written} onChange={(e) => { setWritten(e.target.value);
              setResult(null); }} />
        </div>
        <div className={x.actions}>
          <Button variant="secondary"
            onClick={() => { setWritten(current); setResult(null); }}>
            {say("x.useCurrent")}</Button>
          <Button variant="primary" onClick={run}>{say("x.verifyNow")}</Button>
        </div>
        {result !== null && (
          <p className={x.result} role="status" data-einv="verify"
            data-result={result}>
            {say(result === "match" ? "x.match" : result === "no" ? "x.noMatch"
              : result === "bad" ? "x.badChecksum" : "x.noFile")}</p>)}
      </div>
    </Card>
  );
}

/** `#/einvoice/export`: JSON and XML of the checked invoices. */
export function ExportPage(p: { api: EinvApi }) {
  const { api } = p;
  const { say, checked, today } = api;
  const toast = useToast();
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  const scopeId = useId();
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
      <Card as="section" ariaLabel={say("x.scope")} pad="md">
        <div className={x.stack}>
          <SectionHeader level={2} id={scopeId} title={say("x.scope")} />
          <fieldset className={x.fieldset} aria-labelledby={scopeId}>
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
        </div>
      </Card>
      <Card as="section" ariaLabel={say("x.preview")} pad="md">
        <div className={x.stack}>
          <SectionHeader level={2} title={say("x.preview")} />
          {hidden ? <Notice alert>{say("x.hidden")}</Notice>
            : count === 0 ? <Notice alert>{say("x.empty")}</Notice>
            : json !== null && (
              <div className={x.preview}>
                <StatTile flat label={say("x.invoices")}
                  value={<span data-einv="count">{count}</span>} />
                <StatTile flat label={say("x.name")}
                  value={<span className={x.hash}>{json.name}</span>} />
                <StatTile flat label={say("x.size")}
                  value={say("x.bytes", { n: bytesOf(json.text).length })} />
                <StatTile flat label={say("x.checksum")}
                  value={<span className={x.hash} data-einv="checksum">
                    {json.checksum}</span>} />
              </div>)}
          <p className={x.note}>{say("x.checksumHelp")}</p>
          <div className={x.actions}>
            <Button variant="primary" disabled={hidden || count === 0}
              onClick={() => take("json")}>{say("x.downloadJson")}</Button>
            <Button variant="secondary" disabled={hidden || count === 0}
              onClick={() => take("xml")}>{say("x.downloadXml")}</Button>
          </div>
        </div>
      </Card>
      <Verify api={api} current={json?.checksum ?? ""} />
      <Card as="section" ariaLabel={say("x.schema")} pad="md">
        <div className={x.stack}>
          <SectionHeader level={2} title={say("x.schema")} />
          <p className={x.note}>{say("x.schemaLede")}</p>
          <ul className={x.fieldsList}>
            {SCHEMA_FIELDS.map(([k, v]) => (
              <li key={k}><span className={x.hash}>{k}</span>: {v}</li>))}
          </ul>
        </div>
      </Card>
      <Log api={api} />
    </Frame>
  );
}
