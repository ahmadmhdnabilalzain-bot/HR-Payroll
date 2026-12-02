import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate, formatNumber } from "../i18n/format";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PERSON_COLUMNS } from "./csv";
import { CONNECTION_LABEL, loadSocial, loadWebsite, KINDS } from "./data";
import { connectedOf, hasData, type DataKind,
  type InsEvent } from "./model";
import { CAPS, matrixFor } from "./seats";
import { providerFor } from "./providers";
import { seedNameOf } from "./seed-names";
import { useInsights } from "./useInsights";
import type { WordKey } from "./words";
import x from "./seats.module.css";
import l from "../ledger/ledger.module.css";

/** What is stored for one kind of data, from the active import. */
export interface StoredLine {
  data: DataKind;
  active: { origin: "csv" | "demo"; owner: string; label: string;
    rows: number; from: string; to: string } | null;
}

/** Everything the page says it holds, counted from the real state. */
export interface PrivacySummary {
  lines: StoredLine[];
  /** The accounts connected for each kind (a Demo connection each). */
  connections: { data: DataKind; platforms: string[] }[];
  imports: number;
  clears: number;
  reports: number;
  /** Entries in each append-only log. */
  views: number;
  rules: number;
  schedules: number;
  seatChanges: number;
}

/** The part of the demo state the summary reads (logs may be absent). */
export interface PrivacyState {
  insLog: readonly InsEvent[];
  insSeats?: readonly unknown[] | undefined;
  insViews?: readonly unknown[] | undefined;
  insRules?: readonly unknown[] | undefined;
  insSched?: readonly unknown[] | undefined;
}

const countOf = (log: readonly InsEvent[], kind: InsEvent["kind"])
  : number => log.filter((e) => e.kind === kind).length;

/** Pure: the numbers on the privacy page, equal to the logs. */
export function privacySummary(s: PrivacyState): PrivacySummary {
  const lines = KINDS.map((data): StoredLine => {
    const got = data === "website" ? loadWebsite(s.insLog)
      : loadSocial(s.insLog);
    if (got === null) return { data, active: null };
    const dates = got.rows.map((r) => r.date).sort();
    return { data, active: { origin: got.origin, owner: got.owner,
      label: got.label, rows: got.rows.length, from: dates[0] ?? "",
      to: dates[dates.length - 1] ?? "" } };
  });
  const connections = KINDS.map((data) => ({ data,
    platforms: connectedOf(s.insLog, data) }));
  return { lines, connections, imports: countOf(s.insLog, "import"),
    clears: countOf(s.insLog, "clear"),
    reports: countOf(s.insLog, "report"),
    views: s.insViews?.length ?? 0, rules: s.insRules?.length ?? 0,
    schedules: s.insSched?.length ?? 0,
    seatChanges: s.insSeats?.length ?? 0 };
}

/** `#/insights/privacy`: what is stored, what never is, where it lives,
 * who reads it and how to remove it. No claim beyond what the demo does. */
export function PrivacyPage() {
  const api = useInsights();
  const { say, lang, canAct } = api;
  const { state } = useDemo();
  const toast = useToast();
  const sum = privacySummary(state);
  const num = (n: number): string => formatNumber(n, lang);
  const word = (k: string): string => say(k as WordKey);
  const clear = (data: DataKind): void => {
    if (api.add({ kind: "clear", data }) === null) {
      toast.show(say("pv.cleared", { kind: word(`pv.kind.word.${data}`) }));
    }
  };
  const conns = sum.connections.flatMap((c) => c.platforms.map((p) => ({
    data: c.data, platform: p,
    name: c.data === "website" ? say("cn.site")
      : word(`p.${p}`),
    account: seedNameOf(
      providerFor(c.data, p)?.describe().account ?? "", say) })));
  const roles = (["gm", "hr", "manager", "it", "employee"] as const)
    .map((r) => {
      const m = matrixFor(r, state.insSeats);
      const on = CAPS.filter((c) => m[c]);
      return say("pv.who.line", { seat: word(`se.role.${r}`),
        caps: on.length === 0 ? say("pv.who.none")
          : on.length === CAPS.length ? say("pv.who.all")
            : on.map((c) => word(`se.cap.${c}`)).join(", ") });
    });
  return (
    <div className={l["page"]}>
      <PageHead title={say("pv.title")} lede={say("pv.lede")} />
      <Card as="section" ariaLabel={say("pv.stored.h")}>
        <SectionHeader level={2} title={say("pv.stored.h")} />
        <div className={x["wrap"]} role="region" tabIndex={0}
          aria-label={say("pv.stored.h")}>
          <table className={l["table"]}>
            <thead><tr>
              {(["kind", "source", "owner", "rows", "period"] as const)
                .map((k) => (<th key={k} scope="col">
                  {say(`pv.col.${k}`)}</th>))}
            </tr></thead>
            <tbody>{sum.lines.map((r) => (
              <tr key={r.data}>
                <th scope="row">{word(`pv.kind.${r.data}`)}</th>
                {r.active === null ? (
                  <td colSpan={4}>{say("pv.nothing")}</td>) : (<>
                  <td>{r.active.label === CONNECTION_LABEL ? say("cn.demo.h")
                    : r.active.origin === "demo" ? say("pv.src.demo")
                    : say("pv.src.csv", { label: r.active.label })}</td>
                  <td>{seedNameOf(r.active.owner, say)}</td>
                  <td>{num(r.active.rows)}</td>
                  <td>{r.active.from === "" ? "-"
                    : `${formatDate(r.active.from, lang)} - ` +
                      formatDate(r.active.to, lang)}</td></>)}
              </tr>))}</tbody>
          </table>
        </div>
        <h3 className={l["label"]}>{say("pv.logs.h")}</h3>
        <ul className={x["lines"]}>
          <li>{say("pv.log.views", { n: num(sum.views) })}</li>
          <li>{say("pv.log.rules", { n: num(sum.rules) })}</li>
          <li>{say("pv.log.sched", { n: num(sum.schedules) })}</li>
          <li>{say("pv.log.imports", { a: num(sum.imports),
            b: num(sum.clears), c: num(sum.reports) })}</li>
          <li>{say("pv.log.seats", { n: num(sum.seatChanges) })}</li>
        </ul>
      </Card>
      <Card as="section" ariaLabel={say("cn.pv.h")}>
        <SectionHeader level={2} title={say("cn.pv.h")} />
        {conns.length === 0 ? (
          <Empty compact art="people" title={say("cn.pv.none")} />) : (
          <ul className={x["lines"]}>
            {conns.map((c) => (
              <li key={`${c.data}-${c.platform}`}>{say("cn.pv.line", {
                name: c.name, account: c.account })}</li>))}</ul>)}
        {(["social", "website"] as const).map((k) => {
          const p = providerFor(k, k === "website" ? "website"
            : "instagram");
          return p === null ? null : (
            <div key={k}>
              <p className={l["note"]}>{say("cn.pv.reads", {
                list: p.reads.map((w) => say(w)).join("; ") })}</p>
              <p className={l["note"]}>{say("cn.pv.never", {
                list: p.neverReads.map((w) => say(w)).join("; ") })}</p>
            </div>);
        })}
        <p className={l["note"]}>{say("cn.pv.how")}</p>
        <div className={l["acts"]}>
          {(["social", "website"] as const).map((k) => (
            <a key={k} className={`${b.btn} ${b.secondary}`}
              href={hrefOf("insights", k)}>{say("cn.pv.go", {
                module: say(k === "website" ? "t.website"
                  : "t.social") })}</a>))}
        </div>
      </Card>
      <Card as="section" ariaLabel={say("pv.never.h")}>
        <SectionHeader level={2} title={say("pv.never.h")} />
        <p className={l["note"]}>{say("pv.never.text")}</p>
        <p className={l["note"]}>{say("pv.never.cols")}</p>
        <ul className={x["cols"]}>
          {PERSON_COLUMNS.map((c) => <li key={c}>{c}</li>)}</ul>
        <h3 className={l["label"]}>{say("pv.rule.h")}</h3>
        <p className={l["note"]}>{say("pv.rule")}</p>
      </Card>
      <Card as="section" ariaLabel={say("pv.where.h")}>
        <SectionHeader level={2} title={say("pv.where.h")} />
        <p className={l["note"]}>{say("pv.where")}</p>
        <h3 className={l["label"]}>{say("pv.who.h")}</h3>
        <ul className={x["lines"]}>
          {roles.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className={l["note"]}>{say("pv.who.note")}</p>
        <h3 className={l["label"]}>{say("pv.keep.h")}</h3>
        <p className={l["note"]}>{say("pv.keep")}</p>
      </Card>
      <Card as="section" ariaLabel={say("pv.remove.h")}>
        <SectionHeader level={2} title={say("pv.remove.h")} />
        <p className={l["note"]}>{say("pv.remove.note")}</p>
        {!canAct && <p className={l["note"]}>{say("pv.remove.cant")}</p>}
        <div className={l["acts"]}>
          {KINDS.map((k) => (
            <button key={k} type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!canAct || !hasData(state.insLog, k)}
              onClick={() => clear(k)}>{word(`pv.clear.${k}`)}</button>))}
        </div>
        {sum.lines.every((r) => r.active === null) && (
          <Empty compact title={say("pv.remove.empty")} />)}
      </Card>
      <PageFoot />
    </div>
  );
}
