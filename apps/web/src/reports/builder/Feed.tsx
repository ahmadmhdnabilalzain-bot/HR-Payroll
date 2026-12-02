import { Labelled } from "../Labelled";
import { useState } from "react";
import { ExplainLink } from "../../components/explain";
import type { Explanation } from "../../components/explain";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { downloadText } from "../../lib/download";
import { useMakerChecker } from "../../demo/makerChecker";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Avatar, Card, SectionHeader } from "../../ui/kit";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { datasetsFor } from "./datasets";
import { viewerOf } from "./engine";
import { feedText, FEED_PAGE_MAX, newFeedSecret, PREVIEW_ROWS }
  from "./feed-preview";
import { digestOf, lastFour } from "../../lib/secrets";
import { BuilderGate } from "./gate";
import type { BuilderDataset, FeedToken } from "./types";
import s from "./feed.module.css";
import { useWF } from "./words-feed";

const BOM = String.fromCharCode(0xfeff);
const RULES = ["rule1", "rule2", "rule3", "rule4", "rule5", "rule6",
  "rule7"] as const;
type Wf = ReturnType<typeof useWF>;

/** The page: the contract in words, tokens, and a demo feed. */
export function FeedPage() {
  const w = useWF();
  return (
    <BuilderGate title={w("title")}>
      <FeedBody />
    </BuilderGate>
  );
}

function FeedBody() {
  const { state } = useDemo();
  const w = useWF();
  const sets = datasetsFor(viewerOf(state));
  return (
    <div className={t.page}>
      <PageHead title={w("title")} lede={w("lede")} />
      <Labelled label={w("ruleHead")}>
        <Card as="section" labelledBy="feed-rules" informational>
        <SectionHeader id="feed-rules" level={2} title={w("ruleHead")} />
        <ul className={s.rules}>
          {RULES.map((k) => (
            <li key={k}>{w(k, { max: FEED_PAGE_MAX })}</li>))}
        </ul>
      </Card></Labelled>
      <Datasets sets={sets} w={w} />
      <Tokens sets={sets} w={w} />
      {sets.length > 0 && <Demo sets={sets} w={w} />}
    </div>
  );
}

function Datasets(p: { sets: readonly BuilderDataset[]; w: Wf }) {
  const { lang } = useLocale();
  const { w } = p;
  return (
    <Labelled label={w("datasetsHead")}>
      <Card as="section" labelledBy="feed-datasets" informational>
      <SectionHeader id="feed-datasets" level={2}
        title={w("datasetsHead")} />
      {p.sets.length === 0 ? <p className={s.note}>{w("dsNone")}</p> : (
        <div className={s.scroll} tabIndex={0}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{w("dsName")}</th>
              <th scope="col">{w("dsId")}</th>
              <th scope="col">{w("dsCols")}</th>
              <th scope="col">{w("dsPay")}</th>
            </tr></thead>
            <tbody>
              {p.sets.map((d) => (
                <tr key={d.id}>
                  <th scope="row">{d.label[lang]}</th>
                  <td>
                    <span className={`${s.ltr} ${s.noWrap}`}>{d.id}</span>
                  </td>
                  <td>{d.columns.filter((c) => c.pay !== true)
                    .map((c) => c.label[lang]).join(", ")}</td>
                  <td>{d.columns.filter((c) => c.pay === true)
                    .map((c) => c.label[lang]).join(", ") || "-"}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </Card></Labelled>
  );
}

function Tokens(p: { sets: readonly BuilderDataset[]; w: Wf }) {
  const { state, dispatch, data } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const { w } = p;
  const [client, setClient] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [fresh, setFresh] = useState<{ client: string; secret: string }
    | null>(null);
  const tokens = state.rbuilder.tokens;
  const name = (id: string): string =>
    p.sets.find((d) => d.id === id)?.label[lang] ?? id;
  const who = (by: string): string => {
    try { return data.employee(by).name[lang]; } catch { return w("tokSeat"); }
  };
  const known = (by: string): boolean => {
    try { data.employee(by); return true; } catch { return false; }
  };
  const ok = client.trim() !== "" && picked.length > 0 && !state.readOnly;
  const add = (): void => {
    if (!ok) return;
    const nm = client.trim();
    const secret = newFeedSecret();
    dispatch({ type: "rb-token-add", token: { client: nm,
      datasets: picked, hint: lastFour(secret), digest: digestOf(secret),
      by: mc.makerId, on: mc.today, revoked: false } });
    setFresh({ client: nm, secret });
    setClient("");
    setPicked([]);
    toast.show(w("tokenAdded", { client: nm }));
  };
  const revoke = (tok: FeedToken): void => {
    dispatch({ type: "rb-token-revoke", id: tok.id });
    toast.show(w("tokRevokedDone", { client: tok.client }));
  };
  return (
    <Labelled label={w("tokensHead")}>
      <Card as="section" labelledBy="feed-tokens" container>
      <SectionHeader id="feed-tokens" level={2}
        title={w("tokensHead")} />
      <div className={s.form}>
        <div className={s.field}>
          <label htmlFor="feed-client">{w("clientLabel")}</label>
          <input id="feed-client" className={s.input} value={client}
            aria-describedby="feed-client-hint"
            onChange={(e) => setClient(e.target.value)} />
          <span id="feed-client-hint" className={s.note}>
            {w("clientHint")}</span>
        </div>
        <fieldset className={s.checks}>
          <legend className={s.tag}>{w("tokenDatasets")}</legend>
          {p.sets.map((d) => (
            <label key={d.id} className={s.check}>
              <input type="checkbox" checked={picked.includes(d.id)}
                aria-label={w("tokenPick", { name: d.label[lang] })}
                onChange={(e) => setPicked(e.target.checked
                  ? [...picked, d.id] : picked.filter((x) => x !== d.id))} />
              <span>{d.label[lang]}</span>
            </label>))}
        </fieldset>
        {!ok && <p className={s.note}>{w("tokenNeed")}</p>}
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!ok} onClick={add}>{w("tokenAdd")}</button>
        </div>
      </div>
      {fresh !== null && (
        <div className={s.secret} role="group"
          aria-label={w("secretHead", { client: fresh.client })}>
          <strong>{w("secretHead", { client: fresh.client })}</strong>
          <code className={s.ltr}>{fresh.secret}</code>
          <span className={s.tag}>{w("demoToken")}</span>
          <span className={s.note}>{w("secretOnce")}</span>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setFresh(null)}>{w("secretClose")}</button>
          </div>
        </div>)}
      {tokens.length === 0 ? <Empty compact title={w("tokensNone")} /> : (
        <div className={s.scroll} tabIndex={0}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{w("tokClient")}</th>
              <th scope="col">{w("tokEnd")}</th>
              <th scope="col">{w("tokData")}</th>
              <th scope="col">{w("tokBy")}</th>
              <th scope="col">{w("tokOn")}</th>
              <th scope="col">{w("tokState")}</th>
            </tr></thead>
            <tbody>
              {tokens.map((k) => (
                <tr key={k.id}>
                  <th scope="row">{k.client}</th>
                  <td><span className={s.ltr}>…{k.hint}</span></td>
                  <td>{k.datasets.map(name).join(", ")}</td>
                  <td><span className={s.who}>
                    {known(k.by) && (
                      <Avatar id={k.by} name={who(k.by)} size={32} />)}
                    {who(k.by)}</span></td>
                  <td><span className={s.ltr}>{k.on}</span></td>
                  <td>
                    <span>{k.revoked ? w("tokRevoked")
                      : w("tokActive")}</span>{" "}
                    {!k.revoked && (
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        disabled={state.readOnly}
                        aria-label={w("tokRevoke", { client: k.client })}
                        onClick={() => revoke(k)}>
                        {w("tokRevokeBtn")}</button>)}
                  </td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </Card></Labelled>
  );
}

function Demo(p: { sets: readonly BuilderDataset[]; w: Wf }) {
  const { state, data, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const { w } = p;
  const [id, setId] = useState(p.sets[0]?.id ?? "");
  const [fmt, setFmt] = useState<"csv" | "json">("csv");
  const ds = p.sets.find((d) => d.id === id) ?? p.sets[0]!;
  const v = viewerOf(state);
  const ctx = { data, state };
  const asOf = data.workforce.seed.asOf;
  const page = feedText(ds, ctx, v, asOf, PREVIEW_ROWS);
  const label = (c: string): string =>
    ds.columns.find((x) => x.id === c)?.label[lang] ?? c;
  const download = (format: "csv" | "json"): void => {
    const all = feedText(ds, ctx, v, asOf, FEED_PAGE_MAX);
    const file = `${ds.id}.${format}`;
    dispatch({ type: "rb-export", what: `feed:${ds.id}`, format,
      by: state.role, role: state.role, on: asOf } as never);
    if (format === "csv") {
      downloadText(file, BOM + all.csv, "text/csv;charset=utf-8");
    } else downloadText(file, all.json, "application/json");
    toast.show(w("dlDone", { name: file }));
  };
  const curl = [
    "curl -H \"Authorization: Bearer <token>\"",
    "  -H \"X-Company-Id: <company-id>\"",
    `  "https://<your-host>/v1/bi/feed/${ds.id}?format=${fmt}&limit=1000"`,
  ].join("\n");
  return (
    <Labelled label={w("demoHead")}>
      <Card as="section" labelledBy="feed-demo" container>
      <SectionHeader id="feed-demo" level={2} title={w("demoHead")} />
      <p className={s.note}>{w("demoLede", { n: PREVIEW_ROWS })}</p>
      <label className={s.field}>
        <span>{w("demoPick")}</span>
        <select className={s.select} value={ds.id}
          onChange={(e) => setId(e.target.value)}>
          {p.sets.map((d) => (
            <option key={d.id} value={d.id}>{d.label[lang]}</option>))}
        </select>
      </label>
      <div className={[b.seg, b.segWrap, s.segments].join(" ")} role="group"
        aria-label={w("demoFormat")}>
        {(["csv", "json"] as const).map((f) => (
          <button key={f} type="button" className={b.segItem}
            aria-pressed={fmt === f} onClick={() => setFmt(f)}>
            {f === "csv" ? w("demoCsv") : w("demoJson")}</button>))}
      </div>
      {page.masked.length > 0 && <p className={s.note}>{w("demoMasked")}</p>}
      {page.payLeft.length > 0 && (
        <p className={s.note}>{w("demoPayDropped",
          { cols: page.payLeft.map(label).join(", ") })}</p>)}
      <pre className={s.code} tabIndex={0}
        aria-label={fmt === "csv" ? w("demoCsvLabel") : w("demoJsonLabel")}>
        {fmt === "csv" ? page.csv : page.json}</pre>
      <p className={s.note}>{w("demoRows", { n: page.total })}</p>
      <ExplainLink explanation={explain(ds, page, w, lang, label)}>
        {w("howRows")}</ExplainLink>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => download("csv")}>{w("dlCsv")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => download("json")}>{w("dlJson")}</button>
      </div>
      <h3 className={s.h}>{w("curlHead")}</h3>
      <pre className={s.code} tabIndex={0}>{curl}</pre>
      <p className={s.note}>{w("curlNote")}</p>
    </Card></Labelled>
  );
}

function explain(ds: BuilderDataset, f: ReturnType<typeof feedText>, w: Wf,
  lang: "en" | "ar", label: (c: string) => string): Explanation {
  const steps: Explanation["steps"] = [
    { text: w("exStepSource", { from: ds.source[lang] }) }];
  if (f.payLeft.length > 0) {
    steps.push({ text: w("exStepPay",
      { cols: f.payLeft.map(label).join(", ") }) });
  }
  if (f.masked.length > 0) {
    steps.push({ text: w("exStepMask",
      { cols: f.masked.map(label).join(", ") }) });
  }
  if (steps.length === 1) steps.push({ text: w("exStepNone") });
  const n = f.total;
  const name = ds.label[lang];
  return { id: `builder:feed:${ds.id}`, title: w("exTitle", { name }),
    subject: w("exSubject", { name }), summary: w("exSummary"),
    result: { label: w("exRows"),
      value: { kind: "count", n, text: String(n) } },
    inputs: [{ label: w("exInput"), value: { kind: "text", text: name },
      from: ds.source[lang] }],
    rules: [{ text: w("exRule"), status: "convention", statusLabel: null,
      citation: w("exCite") }],
    steps, notComputed: [w("exNone")], scope: w("exScope") };
}
