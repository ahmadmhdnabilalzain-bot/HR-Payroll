import { useState } from "react";
import { formatDate } from "../i18n/format";
import { downloadText } from "../lib/download";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { LAYOUTS, parseSocial, parseWebsite, SAMPLE, type Parsed,
  type Problem } from "./csv";
import { DEMO_OWNER, activeOf, type AccountType, type DataKind,
  type InsEvent } from "./model";
import { useInsights } from "./useInsights";
import { wordOf, type WordKey } from "./words";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

const KINDS: readonly DataKind[] = ["website", "social"];

type Result = { kind: DataKind; name: string;
  parsed: Parsed<unknown> };

/** `#/insights/import`: the only ways data comes in (a CSV the company
 * brings, or the demo source), what the layouts are, and the log. */
export function ImportPage() {
  const api = useInsights();
  const { say, lang, canAct } = api;
  const toast = useToast();
  const { t } = useLocale();
  const [kind, setKind] = useState<DataKind>("website");
  const [owner, setOwner] = useState("");
  const [acct, setAcct] = useState<AccountType>("company");
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const kindWord = (k: DataKind): string => say(`i.kind.${k}` as WordKey);
  const problem = (p: Problem): string => {
    const k = wordOf("e.", p.code);
    return `${say("i.row", { row: p.row })}: ${k === null ? p.code
      : say(k, { column: p.column ?? "" })}`;
  };
  const edit = (f: () => void): void => {
    f();
    setResult(null);
    setRefused(null);
  };
  const check = (): void => {
    const parsed = kind === "website" ? parseWebsite(text)
      : parseSocial(text);
    setResult({ kind, name: name === "" ? t("swW2G.imPasted") : name,
      parsed: parsed as Parsed<unknown> });
    setRefused(null);
  };
  const kept = result !== null && result.kind === kind ? result : null;
  const fileType: AccountType = kept?.parsed.accountType === "personal"
    ? "personal" : acct;
  const good = kept !== null && kept.parsed.problems.length === 0 &&
    kept.parsed.rows.length > 0;
  const doImport = (): void => {
    if (kept === null || !good) return;
    const base = { kind: "import" as const, origin: "csv" as const,
      owner, accountType: fileType, label: kept.name };
    const why = kind === "website"
      ? api.add({ ...base, data: "website",
        rows: kept.parsed.rows as never })
      : api.add({ ...base, data: "social",
        rows: kept.parsed.rows as never });
    if (why !== null) { setRefused(say(`why.${why}` as WordKey)); return; }
    toast.show(say("i.imported", { n: kept.parsed.rows.length,
      owner: owner.trim() }));
    setResult(null);
    setText("");
    setName("");
  };
  const demo = (k: DataKind): void => {
    api.add({ kind: "import", data: k, origin: "demo", owner: DEMO_OWNER,
      accountType: "company", label: "demo", rows: [] });
    toast.show(say("i.demoUsed", { kind: kindWord(k) }));
  };
  const clear = (k: DataKind): void => {
    if (api.add({ kind: "clear", data: k }) === null) {
      toast.show(say("i.cleared", { kind: kindWord(k) }));
    }
  };
  const read = async (f: File | undefined): Promise<void> => {
    if (f === undefined) return;
    setText(await f.text());
    setName(f.name);
    setResult(null);
  };
  const detail = (e: InsEvent): string => e.kind === "import"
    ? say("i.ev.detail.import", { kind: kindWord(e.data),
      source: e.origin === "demo" ? say("r.src.demo") : e.label,
      owner: e.owner, n: e.origin === "demo" ? "-" : e.rows.length })
    : e.kind === "report" ? say("i.ev.detail.report",
      { kind: kindWord(e.data), format: e.format })
      : say("i.ev.detail.clear", { kind: kindWord(e.data) });
  return (
    <div className={l["page"]}>
      <PageHead title={say("t.import")} lede={say("l.import")} />
      <p className={l["note"]}>{say("r.rule")}</p>
      {!canAct && <p className={l["note"]}>{say("r.readOnly")}</p>}
      <section className={l["card"]} aria-label={say("i.demoH")}>
        <h2 className={l["h2"]}>{say("i.demoH")}</h2>
        <p className={l["note"]}>{say("i.demoText")}</p>
        <div className={l["acts"]}>
          {KINDS.map((k) => (
            <button key={k} type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!canAct} onClick={() => demo(k)}>
              {say("i.useDemo", { kind: kindWord(k) })}</button>))}
          {KINDS.map((k) => activeOf(api.log, k) !== null && (
            <button key={`c-${k}`} type="button"
              className={`${b.btn} ${b.quiet}`} disabled={!canAct}
              onClick={() => clear(k)}>
              {say("i.clear", { kind: kindWord(k) })}</button>))}
        </div>
      </section>
      <section className={l["card"]} aria-label={say("i.csvH")}>
        <h2 className={l["h2"]}>{say("i.csvH")}</h2>
        <fieldset className={s["fieldset"]}>
          <legend className={l["label"]}>{say("i.kind")}</legend>
          {KINDS.map((k) => (
            <label key={k} className={s["choice"]}>
              <input type="radio" name="ins-kind" checked={kind === k}
                onChange={() => edit(() => setKind(k))} />
              <span>{kindWord(k)}</span></label>))}
        </fieldset>
        <div className={l["field"]}>
          <label htmlFor="ins-owner">{say("i.owner")}</label>
          <input id="ins-owner" className={l["input"]} value={owner}
            onChange={(e) => edit(() => setOwner(e.target.value))} />
          <span className={l["note"]}>{say("i.ownerHelp")}</span>
        </div>
        <fieldset className={s["fieldset"]}>
          <legend className={l["label"]}>{say("i.accountType")}</legend>
          {(["company", "personal"] as const).map((k) => (
            <label key={k} className={s["choice"]}>
              <input type="radio" name="ins-acct" checked={acct === k}
                onChange={() => edit(() => setAcct(k))} />
              <span>{say(`i.acct.${k}` as WordKey)}</span></label>))}
        </fieldset>
        {acct === "personal" && (
          <p className={l["alert"]} role="alert">
            {say("why.INS_PERSONAL_ACCOUNT")}</p>)}
        <div className={l["field"]}>
          <label htmlFor="ins-file">{say("i.file")}</label>
          <input id="ins-file" type="file" accept=".csv,text/csv"
            onChange={(e) => { void read(e.target.files?.[0]); }} />
        </div>
        <div className={l["field"]}>
          <label htmlFor="ins-text">{say("i.paste")}</label>
          <textarea id="ins-text" className={s["paste"]} value={text}
            spellCheck={false}
            onChange={(e) => edit(() => setText(e.target.value))} />
        </div>
        <div className={l["acts"]}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={text.trim() === ""} onClick={check}>
            {say("i.check")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!canAct || !good || acct === "personal" ||
              owner.trim() === ""} onClick={doImport}>
            {say("i.import", { n: kept?.parsed.rows.length ?? 0 })}</button>
        </div>
        {kept !== null && (
          <div role="status">
            <p className={l["alert"]}>{kept.parsed.problems.length === 0
              ? say("i.dryOk", { n: kept.parsed.rows.length })
              : say("i.dryBad", { n: kept.parsed.problems.length })}</p>
            <ul className={s["problems"]}>
              {kept.parsed.problems.slice(0, 50).map((p, i) => (
                <li key={`${p.row}-${p.code}-${i}`}>{problem(p)}</li>))}
            </ul>
          </div>)}
        {refused !== null && (
          <p className={l["alert"]} role="alert">{refused}</p>)}
      </section>
      <section className={l["card"]} aria-label={say("i.layouts")}>
        <h2 className={l["h2"]}>{say("i.layouts")}</h2>
        <p className={l["note"]}>{say("i.layoutText")}</p>
        {KINDS.map((k) => (
          <div key={k} className={s["fieldset"]}>
            <h3 className={l["label"]}>{kindWord(k)}</h3>
            <p className={l["note"]}>{say("i.required")}:{" "}
              <span className={s["mono"]}>{LAYOUTS[k].required.join(", ")}
              </span></p>
            <p className={l["note"]}>{say("i.optional")}:{" "}
              <span className={s["mono"]}>{LAYOUTS[k].optional
                .filter((c) => c !== "account_type").join(", ")}</span></p>
            <p className={l["note"]}>{say(`i.colNote.${k}` as WordKey)}</p>
            <div className={l["acts"]}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => downloadText(`insights-${k}-sample.csv`,
                  SAMPLE[k], "text/csv;charset=utf-8")}>
                {say("i.sample", { kind: kindWord(k) })}</button>
            </div>
          </div>))}
      </section>
      <section className={l["card"]} aria-label={say("i.logH")}>
        <h2 className={l["h2"]}>{say("i.logH")}</h2>
        {api.log.length === 0 ? <p className={l["note"]}>
          {say("i.logNone")}</p> : (
          <div className={s["scroll"]} role="region" tabIndex={0}
            aria-label={say("i.logH")}>
            <table className={l["table"]}>
              <thead><tr>
                {(["when", "by", "what", "detail"] as const).map((k) => (
                  <th key={k} scope="col">
                    {say(`i.col.${k}` as WordKey)}</th>))}
              </tr></thead>
              <tbody>{[...api.log].reverse().map((e) => (
                <tr key={e.seq}><td>{formatDate(e.on, lang)}</td>
                  <td>{api.who(e.by)}</td>
                  <td>{say(`i.ev.${e.kind}` as WordKey)}</td>
                  <td>{detail(e)}</td></tr>))}</tbody>
            </table>
          </div>)}
      </section>
      <PageFoot />
    </div>
  );
}
