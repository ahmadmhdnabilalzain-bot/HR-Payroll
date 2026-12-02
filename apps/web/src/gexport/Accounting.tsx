import type { ChartDryRun } from "@payroll/engine";
import { useId, useMemo, useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { parseCsv } from "../lib/csv";
import { accountOf, accountsFor } from "../ledger/accounts";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import {
  asksOf,
  dryRun,
  waitingChanges,
  whyNotAsk,
  whyNotDecide,
  type Ask,
  type Change,
  type Why,
} from "./model";
import { useGex, type GexApi } from "./useGex";
import { useSay, whyWord, type Say, type WordKey } from "./words";
import b from "../ui/button.module.css";
import l from "../ledger/ledger.module.css";
import x from "./gexport.module.css";

/** The accounts journals have touched, by our code. */
const usedCodes = (api: GexApi): Set<string> => new Set(
  api.ledger.journals.flatMap((j) => j.lines.map((n) => n.account)));

const Refused = (p: { why: Why | null; say: Say }) => p.why === null
  ? null : <p className={l.alert} role="alert">{p.say(whyWord(p.why))}</p>;

/** One change in words. */
function describe(a: Ask, say: Say, lang: "en" | "ar"): string {
  const c = a.change;
  if (c.kind === "chart") return say("a.chartAsk",
    { n: c.accounts.length });
  const o = accountOf(c.ours);
  const ours = o === undefined ? c.ours
    : `${c.ours} ${lang === "ar" ? o.nameAr : o.name}`;
  return c.client === null ? say("a.unmapAsk", { ours })
    : say("a.mapAsk", { ours, code: c.client.code, name: c.client.name });
}

/** The ask for one of our accounts, with the client's chart to pick from. */
function ChangeForm(p: { api: GexApi; ours: string; say: Say;
  onDone: () => void }) {
  const { api, ours, say } = p;
  const toast = useToast();
  const now = api.map.get(ours);
  const [code, setCode] = useState(now?.code ?? "");
  const [name, setName] = useState(now?.name ?? "");
  const [reason, setReason] = useState("");
  const change: Change = { kind: "map", ours, client: { code: code.trim(),
    name: name.trim() } };
  const why = whyNotAsk(api.gex, change, reason);
  const id = `gx-${ours}`;
  return (
    <div className={l.field}>
      {api.chart.length > 0 && (
        <>
          <label htmlFor={`${id}-pick`}>{say("a.pickChart")}</label>
          <select id={`${id}-pick`} className={l.select} value=""
            onChange={(e) => {
              const c = api.chart.find((z) => z.code === e.target.value);
              if (c !== undefined) { setCode(c.code); setName(c.name); }
            }}>
            <option value="">{say("a.pickChart")}</option>
            {api.chart.map((c) => (
              <option key={c.code} value={c.code}>
                {`${c.code} ${c.name}`}</option>))}
          </select>
        </>)}
      <label htmlFor={`${id}-code`}>{say("a.fieldCode")}</label>
      <input id={`${id}-code`} className={l.input} value={code}
        onChange={(e) => setCode(e.target.value)} />
      <label htmlFor={`${id}-name`}>{say("a.fieldName")}</label>
      <input id={`${id}-name`} className={l.input} value={name}
        onChange={(e) => setName(e.target.value)} />
      <label htmlFor={`${id}-why`}>{say("a.fieldReason")}</label>
      <textarea id={`${id}-why`} className={l.area} value={reason}
        onChange={(e) => setReason(e.target.value)} />
      <div className={l.acts}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={why !== null} onClick={() => {
            api.add({ kind: "ask", change, reason });
            toast.show(say("a.sent"));
            p.onDone();
          }}>{say("a.send")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onDone}>{say("a.cancel")}</button>
      </div>
      <Refused why={reason === "" && code === "" ? null : why} say={say} />
    </div>
  );
}

/** Our accounts against the client's. */
function MapTable(p: { api: GexApi; say: Say }) {
  const { api, say } = p;
  const { lang } = useLocale();
  const toast = useToast();
  const [open, setOpen] = useState<string | null>(null);
  const used = usedCodes(api);
  const waiting = waitingChanges(api.gex);
  const list = accountsFor(api.mode).filter((a) => a.payroll === true ||
    used.has(a.code) || api.map.has(a.code));
  const [removing, setRemoving] = useState<string | null>(null);
  const [why, setWhy] = useState("");
  // Not named by its title: the table below is the region with that name.
  return (
    <Card as="section" container pad="md">
      <div className={x.stack}>
        <SectionHeader title={say("a.map")} />
        <div className={x.scroll} role="region" tabIndex={0}
          aria-label={say("a.map")}>
          <table className={`${l.table} ${x.mapTable}`}>
            <thead><tr>
              <th scope="col">{say("a.col.ours")}</th>
              <th scope="col">{say("a.col.code")}</th>
              <th scope="col">{say("a.col.state")}</th>
              <th scope="col">{say("a.change")}</th>
            </tr></thead>
            <tbody>
              {list.map((a) => {
                const m = api.map.get(a.code);
                const wait = waiting.some((w) => w.change.kind === "map" &&
                  w.change.ours === a.code);
                const ours = `${a.code} ${lang === "ar" ? a.nameAr
                  : a.name}`;
                return (
                  <tr key={a.code}>
                    <td>{ours}</td>
                    <td>{m === undefined ? "" : `${m.code} ${m.name}`}</td>
                    <td>
                      <StatusChip quiet
                        tone={wait ? "attention"
                          : m === undefined ? "neutral" : "positive"}>
                        {wait ? say("a.waiting") : m === undefined
                          ? say("a.notMapped") : say("a.mapped")}
                      </StatusChip>
                    </td>
                    <td>
                      {api.canAsk && !wait && open !== a.code && (
                        <span className={l.acts}>
                          <button type="button"
                            className={`${b.btn} ${b.secondary}`}
                            aria-label={`${say("a.change")}: ${ours}`}
                            onClick={() => setOpen(a.code)}>
                            {say("a.change")}</button>
                          {m !== undefined && (
                            <button type="button"
                              className={`${b.btn} ${b.quiet}`}
                              aria-label={`${say("a.remove")}: ${ours}`}
                              onClick={() => setRemoving(a.code)}>
                              {say("a.remove")}</button>)}
                        </span>)}
                    </td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
        {open !== null && <ChangeForm key={open} api={api} ours={open}
          say={say} onDone={() => setOpen(null)} />}
        {removing !== null && (
          <div className={l.field}>
            <label htmlFor="gx-remove-why">{say("a.fieldReason")}</label>
            <textarea id="gx-remove-why" className={l.area} value={why}
              onChange={(e) => setWhy(e.target.value)} />
            <div className={l.acts}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={whyNotAsk(api.gex, { kind: "map", ours: removing,
                  client: null }, why) !== null}
                onClick={() => {
                  api.add({ kind: "ask", change: { kind: "map",
                    ours: removing, client: null }, reason: why });
                  toast.show(say("a.sent"));
                  setRemoving(null);
                  setWhy("");
                }}>{say("a.send")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setRemoving(null)}>{say("a.cancel")}</button>
            </div>
          </div>)}
      </div>
    </Card>
  );
}

/** The second person's answer to a waiting change. */
function Answer(p: { api: GexApi; ask: Ask; say: Say }) {
  const { api, ask, say } = p;
  const toast = useToast();
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  const sign = whyNotDecide(api.gex, api.me, ask.seq, "sign", "");
  const no = whyNotDecide(api.gex, api.me, ask.seq, "decline", note);
  if (!api.canDecide || ask.by === api.me) return null;
  if (declining) {
    return (
      <div className={l.field}>
        <label htmlFor={`gx-no-${ask.seq}`}>{say("a.declineWhy")}</label>
        <textarea id={`gx-no-${ask.seq}`} className={l.area} value={note}
          onChange={(e) => setNote(e.target.value)} />
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={no !== null} onClick={() => {
              api.add({ kind: "decide", of: ask.seq, verdict: "decline",
                note });
              toast.show(say("a.declined"));
            }}>{say("a.declineSend")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setDeclining(false)}>
            {say("a.cancel")}</button>
        </div>
        <Refused why={note === "" ? null : no} say={say} />
      </div>
    );
  }
  return (
    <>
      <div className={l.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setDeclining(true)}>{say("a.decline")}</button>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={sign !== null} onClick={() => {
            api.add({ kind: "decide", of: ask.seq, verdict: "sign",
              note: "" });
            toast.show(say("a.signed"));
          }}>{say("a.signOff")}</button>
      </div>
      <Refused why={sign} say={say} />
    </>
  );
}

function Waiting(p: { api: GexApi; say: Say }) {
  const { api, say } = p;
  const { lang } = useLocale();
  const id = useId();
  const list = waitingChanges(api.gex);
  if (list.length === 0) return null;
  return (
    <Card as="section" labelledBy={id} container pad="md">
      <div className={x.stack}>
        <SectionHeader id={id} title={say("a.waitingList")} />
        <ul className={x.list}>
          {list.map((a) => (
            <li key={a.seq} className={x.item}>
              <span className={x.itemMain}>
                <span className={x.itemText}>{describe(a, say, lang)}</span>
                <span className={l.note}>{say("a.asked",
                  { name: api.d.employee(a.by).name[lang],
                    reason: a.reason })}</span>
              </span>
              <Answer api={api} ask={a} say={say} />
            </li>))}
        </ul>
      </div>
    </Card>
  );
}

/** Reads a client's chart: a dry run first, then a request. */
function ChartImport(p: { api: GexApi; say: Say }) {
  const { api, say } = p;
  const id = useId();
  const toast = useToast();
  const [text, setText] = useState("");
  const [reason, setReason] = useState("");
  const [dry, setDry] = useState<ChartDryRun | null>(null);
  const change: Change | null = dry === null || !dry.ok ? null
    : { kind: "chart", accounts: dry.accounts };
  const why = change === null ? null : whyNotAsk(api.gex, change, reason);
  const rows = useMemo(() => dry === null ? [] : dry.problems, [dry]);
  // Read only (no way to ask): information only. Otherwise it holds
  // the file input, the buttons and the request: a container.
  return (
    <Card as="section" labelledBy={id} pad="md" container={api.canAsk}
      informational={!api.canAsk}>
      <div className={x.stack}>
        <SectionHeader id={id} title={say("a.chart")} />
        {api.canAsk && <p className={l.note}>{say("a.chartLede")}</p>}
        {api.chart.length === 0 ? <Empty compact title={say("a.chartNone")} />
          : <p className={l.note}>{say("a.chartHave",
            { n: api.chart.length })}</p>}
        {api.canAsk && (
          <>
            <div className={l.field}>
              <label htmlFor="gx-file">{say("a.file")}</label>
              <input id="gx-file" type="file" accept=".csv,text/csv"
                className={l.input} onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f === undefined) return;
                  void f.text().then((t) => { setText(t); setDry(null); });
                }} />
              <label htmlFor="gx-rows">{say("a.paste")}</label>
              <textarea id="gx-rows" className={l.area} value={text}
                onChange={(e) => { setText(e.target.value); setDry(null); }} />
            </div>
            <div className={l.acts}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={text.trim() === ""}
                onClick={() => setDry(dryRun(parseCsv(text)))}>
                {say("a.dry")}</button>
            </div>
            {dry !== null && (
              <div role="status">
                <p className={l.note}>{dry.ok ? say("a.dryOk",
                  { n: dry.accounts.length })
                  : say("a.dryBad", { n: rows.length })}</p>
                {rows.length > 0 && (
                  <ul className={x.problems}>
                    {rows.slice(0, 20).map((r, i) => (
                      <li key={i}>{say("a.row", { row: r.row })}: {say(
                        `a.problem.${r.code}` as WordKey)}</li>))}
                  </ul>)}
              </div>)}
            {change !== null && (
              <div className={l.field}>
                <label htmlFor="gx-chart-why">{say("a.fieldReason")}</label>
                <textarea id="gx-chart-why" className={l.area} value={reason}
                  onChange={(e) => setReason(e.target.value)} />
                <div className={l.acts}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled={why !== null} onClick={() => {
                      api.add({ kind: "ask", change, reason });
                      toast.show(say("a.sent"));
                      setText("");
                      setDry(null);
                      setReason("");
                    }}>{say("a.send")}</button>
                </div>
                <Refused why={reason === "" ? null : why} say={say} />
              </div>)}
          </>)}
      </div>
    </Card>
  );
}

function History(p: { api: GexApi; say: Say }) {
  const { api, say } = p;
  const { lang } = useLocale();
  const id = useId();
  const done = api.gex.flatMap((e) => e.kind === "decide" ? [e] : [])
    .reverse();
  // A log of decisions and an empty chart: information only.
  return (
    <Card as="section" labelledBy={id} pad="md" informational>
      <div className={x.stack}>
        <SectionHeader id={id} title={say("a.history")} />
        {done.length === 0 ? <Empty compact title={say("a.noHistory")} />
          : (
            <ul className={x.list}>
              {done.map((e) => {
                const a = asksOf(api.gex).find((z) => z.seq === e.of);
                if (a === undefined) return null;
                const who = api.d.employee(e.by).name[lang];
                return (
                  <li key={e.seq} className={x.item}>
                    <span className={x.itemMain}>
                      <span className={x.itemText}>
                        {describe(a, say, lang)}</span>
                      <span className={l.note}>{say("a.asked",
                        { name: api.d.employee(a.by).name[lang],
                          reason: a.reason })}</span>
                    </span>
                    <StatusChip quiet
                      tone={e.verdict === "sign" ? "positive" : "neutral"}>
                      {e.verdict === "sign" ? say("a.signedBy", { name: who })
                        : say("a.declinedBy", { name: who, note: e.note })}
                      {" "}{formatDate(e.on, lang)}</StatusChip>
                  </li>);
              })}
            </ul>)}
      </div>
    </Card>
  );
}

/** Setup, Accounting (`#/setup/erp/gl`): the client's chart and the
 * mapping of our accounts to it, with a second person's sign-off. */
export function Accounting() {
  const api = useGex();
  const say = useSay();
  const used = usedCodes(api);
  const missing = [...used].filter((c) => !api.map.has(c));
  const waiting = waitingChanges(api.gex).length;
  return (
    <div className={t0.page}>
      <PageHead title={say("a.title")} lede={say("a.lede")}
        state={waiting > 0 ? { word: say("a.stWaiting", { n: waiting }),
          tone: "warning" } : missing.length > 0
          ? { word: say("a.stMissing", { n: missing.length }),
            tone: "warning" } : { word: say("a.stOk"), tone: "success" }} />
      <Card container pad="md">
        <div className={x.stack}>
          <p className={l.note} role="status">{missing.length === 0
            ? say("a.statusAll") : say("a.status",
              { total: used.size, n: missing.length })}</p>
          <a className={`${b.btn} ${b.secondary}`}
            href="#/ledger/export">{say("a.exportLink")}</a>
          {!api.canAsk && <p className={l.note}>{say("a.readOnly")}</p>}
        </div>
      </Card>
      <Waiting api={api} say={say} />
      <MapTable api={api} say={say} />
      <ChartImport api={api} say={say} />
      <History api={api} say={say} />
    </div>
  );
}
