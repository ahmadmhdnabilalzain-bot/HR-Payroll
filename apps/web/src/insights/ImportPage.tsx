import { useState } from "react";
import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { downloadText } from "../lib/download";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { LAYOUTS, parseSocial, parseWebsite, rejectionCsv, SAMPLE,
  type Parsed, type Problem } from "./csv";
import { DEMO_OWNER, hasData, type AccountType, type DataKind,
  type InsEvent } from "./model";
import { useInsights } from "./useInsights";
import { wordOf, type WordKey } from "./words";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

const KINDS: readonly DataKind[] = ["website", "social"];

type Result = { kind: DataKind; name: string; src: string;
  skip: boolean; parsed: Parsed<unknown> };

/** The rejection report kept after an import that skipped lines. */
type Kept = { name: string; csv: string };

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
  const [skip, setSkip] = useState(false);
  const [report, setReport] = useState<Kept | null>(null);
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
    const opt = { skipRejected: skip };
    const parsed = kind === "website" ? parseWebsite(text, opt)
      : parseSocial(text, opt);
    setResult({ kind, name: name === "" ? t("swW2G.imPasted") : name,
      src: text, skip, parsed: parsed as Parsed<unknown> });
    setRefused(null);
  };
  const kept = result !== null && result.kind === kind ? result : null;
  const fileType: AccountType = kept?.parsed.accountType === "personal"
    ? "personal" : acct;
  const bad = kept?.parsed.problems ?? [];
  const good = kept !== null && kept.parsed.rows.length > 0 &&
    (kept.skip ? !kept.parsed.refusedFile : bad.length === 0);
  const reportOf = (r: Result): Kept => ({ name: `insights-${r.kind}-` +
    "rejections.csv", csv: rejectionCsv(r.parsed.problems, r.src, lang) });
  const download = (k: Kept): void => downloadText(k.name, k.csv,
    "text/csv;charset=utf-8");
  const doImport = (): void => {
    if (kept === null || !good) return;
    const base = { kind: "import" as const, origin: "csv" as const,
      owner, accountType: fileType, label: kept.name,
      ...(kept.skip ? { rejected: kept.parsed.rejected } : {}) };
    const why = kind === "website"
      ? api.add({ ...base, data: "website",
        rows: kept.parsed.rows as never })
      : api.add({ ...base, data: "social",
        rows: kept.parsed.rows as never });
    if (why !== null) { setRefused(say(`why.${why}` as WordKey)); return; }
    const left = kept.skip ? kept.parsed.rejected : 0;
    toast.show(left > 0 ? say("i.importedSkip", {
      n: kept.parsed.rows.length, owner: owner.trim(), m: left })
      : say("i.imported", { n: kept.parsed.rows.length,
        owner: owner.trim() }));
    setReport(left > 0 ? reportOf(kept) : null);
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
    ? say((e.rejected ?? 0) > 0 ? "i.ev.detail.importSkip"
      : "i.ev.detail.import", { kind: kindWord(e.data),
      source: e.origin === "demo" ? say("r.src.demo") : e.label,
      owner: e.owner, n: e.origin === "demo" ? "-" : e.rows.length,
      m: e.rejected ?? 0 })
    : e.kind === "connect" || e.kind === "disconnect"
      ? say("i.ev.detail.conn", { kind: kindWord(e.data),
        platform: e.platform === "website" ? say("cn.site")
          : say(`p.${e.platform}` as WordKey) })
    : e.kind === "report" ? say("i.ev.detail.report",
      { kind: kindWord(e.data), format: e.format })
      : say("i.ev.detail.clear", { kind: kindWord(e.data) });
  return (
    <div className={l["page"]}>
      <PageHead title={say("cn.file.title")} lede={say("l.import")} />
      <p className={l["note"]}>{say("cn.file.note")}{" "}
        <a href={hrefOf("insights", "social")}>{say("t.social")}</a>
        {", "}
        <a href={hrefOf("insights", "website")}>{say("t.website")}</a></p>
      <p className={l["note"]}>{say("r.rule")}</p>
      {!canAct && <p className={l["note"]}>{say("r.readOnly")}</p>}
      <Card as="section" ariaLabel={say("i.demoH")}>
        <SectionHeader level={2} title={say("i.demoH")} />
        <p className={l["note"]}>{say("i.demoText")}</p>
        <div className={l["acts"]}>
          {KINDS.map((k) => (
            <button key={k} type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!canAct} onClick={() => demo(k)}>
              {say("i.useDemo", { kind: kindWord(k) })}</button>))}
          {KINDS.map((k) => hasData(api.log, k) && (
            <button key={`c-${k}`} type="button"
              className={`${b.btn} ${b.quiet}`} disabled={!canAct}
              onClick={() => clear(k)}>
              {say("i.clear", { kind: kindWord(k) })}</button>))}
        </div>
      </Card>
      <Card as="section" ariaLabel={say("i.csvH")}>
        <SectionHeader level={2} title={say("i.csvH")} />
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
        <label className={s["choice"]}>
          <input type="checkbox" checked={skip}
            onChange={(e) => edit(() => setSkip(e.target.checked))} />
          <span>{say("i.skip")}</span></label>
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
            <p className={l["alert"]}>{bad.length === 0
              ? say("i.dryOk", { n: kept.parsed.rows.length })
              : kept.skip && good ? say("i.dryAccept",
                { n: kept.parsed.accepted, m: kept.parsed.rejected })
                : kept.skip ? say("i.dryRefused")
                  : say("i.dryBad", { n: bad.length })}</p>
            {bad.length > 0 && (
              <div className={l["acts"]}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => download(reportOf(kept))}>
                  {say("i.report")}</button>
              </div>)}
            <ul className={s["problems"]}>
              {kept.parsed.problems.slice(0, 50).map((p, i) => (
                <li key={`${p.row}-${p.code}-${i}`}>{problem(p)}</li>))}
            </ul>
          </div>)}
        {report !== null && kept === null && (
          <div className={l["acts"]}>
            <p className={l["note"]}>{say("i.reportKept")}</p>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => download(report)}>{say("i.report")}</button>
          </div>)}
        {refused !== null && (
          <p className={l["alert"]} role="alert">{refused}</p>)}
      </Card>
      <Card as="section" ariaLabel={say("i.layouts")}>
        <SectionHeader level={2} title={say("i.layouts")} />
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
      </Card>
      <Card as="section" informational ariaLabel={say("i.logH")}>
        <SectionHeader level={2} title={say("i.logH")} />
        {api.log.length === 0 ? <Empty compact art="documents"
          title={say("i.logNone")} /> : (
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
                  <td><span className={s["person"]}>
                    <Avatar id={e.by} name={api.who(e.by)} size={24} />
                    {api.who(e.by)}</span></td>
                  <td>{say(`i.ev.${e.kind}` as WordKey)}</td>
                  <td>{detail(e)}</td></tr>))}</tbody>
            </table>
          </div>)}
      </Card>
      <PageFoot />
    </div>
  );
}
