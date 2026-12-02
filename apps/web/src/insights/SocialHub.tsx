import { fils } from "@payroll/engine";
import { useMemo, useState, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { formatDayMonth, formatCount } from "../i18n/format";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Bars } from "./Bars";
import { hubOf, platformOf, type Hub, type PlatformHub } from "./calc-hub";
import { hourText, socialHubDoc, splitCell } from "./docs-social-hub";
import { explainHub } from "./explain-hub";
import { pct } from "./explain";
import { liveConnections } from "./data";
import type { Platform } from "./model";
import { Cell, Kpi, ReportButtons, SourceLine } from "./parts";
import { platformReading, readingEntries } from "./readings";
import { useInsights, type InsightsApi } from "./useInsights";
import { postNameOf } from "./seed-names";
import type { WordKey } from "./words";
import c from "./social-hub.module.css";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

/** The seven platforms a card is made for, in the owner's order. */
export const CARD_PLATFORMS: Platform[] = ["instagram", "facebook", "x",
  "tiktok", "snapchat", "youtube", "linkedin"];

export type CardStatus = "connected" | "file" | "off";

/** The tone of each platform status (the word says it, not the colour). */
const STATUS_TONE: Record<CardStatus, KitTone> = { connected: "positive",
  file: "info", off: "neutral" };

/** Connected (a Demo connection), data from a file, or not connected. */
export function statusOf(p: Platform, connected: readonly string[],
  hub: Hub): CardStatus {
  if (connected.includes(p)) return "connected";
  return platformOf(hub, p) !== null ? "file" : "off";
}

/** The one primary action of a card: connect, or open the dashboard. */
export const primaryOf = (st: CardStatus, p: Platform)
  : { key: "sh.connect" | "sh.open"; href: string } => st === "off"
  ? { key: "sh.connect", href: hrefOf("insights", "social", "connect", p) }
  : { key: "sh.open", href: hrefOf("insights", "social", p) };

/** "+12%" or "−3%"; the plain none word without a figure. */
export function signedPct(r: number | null, lang: "en" | "ar"): string {
  if (r === null) return pct(null, lang);
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${pct(Math.abs(r), lang)}`;
}

/** Disconnect: a quiet button, then a confirm press. */
export function DisconnectButton(p: { api: InsightsApi;
  platform: Platform; onDone?: () => void }) {
  const { say, add, canAct } = p.api;
  const [ask, setAsk] = useState(false);
  if (!canAct) return null;
  const name = say(`p.${p.platform}` as WordKey);
  return (
    <span className={c["quiet"]}>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => {
          if (!ask) { setAsk(true); return; }
          add({ kind: "disconnect", data: "social",
            platform: p.platform });
          setAsk(false);
          p.onDone?.();
        }}>{say(ask ? "sh.confirm" : "sh.disconnect")}</button>
      {ask && <span className={l["note"]} role="status">
        {say("sh.confirmNote", { platform: name })}</span>}
    </span>
  );
}

type Figs = Omit<PlatformHub, "platform" | "bestPost"> & {
  bestPost: { post: string; date: string; engagements: number;
    reach: number } | null };

/**
 * The dashboard of one set of figures: the whole hub, or one platform
 * (ids then carry a ":<platform>" suffix). Every figure and sentence
 * opens its working.
 */
export function Dashboard(p: { api: InsightsApi; hub: Hub; figs: Figs;
  platform?: Platform; readings: { id: string; text: string }[];
  extra?: ReactNode }) {
  const { api, hub, figs, platform } = p;
  const { say, lang, soc } = api;
  const num = (n: number): string => formatCount(n, lang);
  const sourceText = soc === null ? "" : soc.origin === "demo"
    ? say("r.src.demo") : say("r.src.csv", { label: soc.label });
  const rows = soc?.rows ?? [];
  const why = (id: string) => soc === null ? undefined
    : explainHub(platform === undefined ? id : `${id}:${platform}`, rows,
      { source: sourceText, lang });
  const split = ["likes", "comments", "shares", "saves", "clicks"] as const;
  const cell = (f: Figs, k: (typeof split)[number]): string =>
    splitCell(f, k, lang, true);
  const lines: { key: string; label: string; f: Figs }[] =
    platform !== undefined ? [{ key: platform,
      label: say(`p.${platform}` as WordKey), f: figs }]
      : [...hub.platforms.map((x) => ({ key: x.platform, f: x,
        label: say(`p.${x.platform}` as WordKey) })),
      { key: "total", label: say("sh.total"), f: hub.total }];
  const growth = figs.followerGrowth === null ? ""
    : ` (${signedPct(figs.followerGrowth, lang)})`;
  return (
    <div className={c["dash"]}>
      <div className={s["kpis"]}>
        <Kpi label={say("f.followers")} why={why("followers")}
          value={figs.followers === null ? say("sh.none")
            : `${num(figs.followers)}${growth}`} />
        <Kpi label={say("f.reach")} value={num(figs.reach)}
          why={why("reach")} />
        <Kpi label={say("f.engagements")} value={num(figs.engagements)}
          why={why("engagements")} />
        <Kpi label={say("f.rate")} value={pct(figs.rate, lang)}
          why={why("rate")} />
        {figs.spendFils > 0 && api.can("spend") && (
          <Kpi label={say("f.spend")} why={why("spend")}
            value={<Money value={fils(BigInt(figs.spendFils))}
              tween={false} />} />)}
      </div>
      {platform === undefined && (
        <div className={s["kpis"]}>
          <Kpi label={say("sh.mostActive")} why={why("most-active")}
            value={hub.mostActive === null ? say("sh.none")
              : say(`p.${hub.mostActive}` as WordKey)} />
          <Kpi label={say("sh.mostEngaged")} why={why("most-engaged")}
            value={hub.mostEngaged === null ? say("sh.none")
              : say(`p.${hub.mostEngaged}` as WordKey)} />
        </div>)}
      <Card as="section" ariaLabel={say("sh.split")}>
        <SectionHeader level={2} title={say("sh.split")} />
        <div className={s["scroll"]} role="region" tabIndex={0}
          aria-label={say("sh.split")}>
          <table className={l["table"]}>
            <thead><tr><th scope="col">{say("f.platform")}</th>
              {split.map((k) => (
                <th key={k} scope="col" className={s["num"]}>
                  {say(`sh.${k}` as WordKey)}</th>))}</tr></thead>
            <tbody>{lines.map((x) => (
              <tr key={x.key}><td>{x.label}</td>
                {split.map((k) => (
                  <td key={k} className={s["num"]}>
                    {x.f.breakdown === null ? cell(x.f, k) : (
                      <Cell why={why(k)}>{cell(x.f, k)}</Cell>)}
                  </td>))}</tr>))}</tbody>
          </table>
        </div>
      </Card>
      <div className={s["kpis"]}>
        <Kpi label={say("sh.bestPost")} why={why("best-post")}
          value={figs.bestPost === null ? say("sh.none")
            : say("sh.bestPostLine", {
              post: postNameOf(figs.bestPost.post, say),
              date: figs.bestPost.date,
              n: num(figs.bestPost.engagements) })} />
        <Kpi label={say("sh.bestHour")} why={why("best-hour")}
          value={hourText(figs.bestHour, lang)} />
      </div>
      <Bars label={say("f.reachTrend")} valueHead={say("f.reach")}
        dateHead={say("f.date")}
        points={hub.weeks.map((w, i) => ({ key: w.start,
          label: formatDayMonth(w.start, lang), value: w.reach,
          focus: i === hub.weeks.length - 1 }))} />
      {p.readings.length > 0 && (
        <Card as="section" ariaLabel={say("sh.readings")}>
        <SectionHeader level={2} title={say("sh.readings")} />
          <ul className={c["readList"]}>{p.readings.map((r) => (
            <li key={r.id}>
              <Cell why={soc === null ? undefined : explainHub(
                `reading:${r.id}`, rows, { source: factsOf(api).source,
                  lang })}>{r.text}</Cell></li>))}</ul>
        </Card>)}
      {p.extra}
    </div>
  );
}

/** The facts a report states about its source. */
export function factsOf(api: InsightsApi) {
  const { soc, say, lang } = api;
  return { lang, spend: api.can("spend"),
    source: soc === null ? "" : soc.origin === "demo"
      ? say("r.src.demo") : say("r.src.csv", { label: soc.label }),
    owner: soc === null ? "" : soc.owner,
    demo: soc !== null && soc.origin === "demo" };
}

/** `#/insights/social`: the module. */
export function SocialHub() {
  const api = useInsights();
  const { say, lang, soc, canAct, log } = api;
  const hub = useMemo(() => hubOf(soc?.rows ?? []), [soc]);
  const on = liveConnections(log, "social");
  const num = (n: number): string => formatCount(n, lang);
  const any = !hub.empty && soc !== null;
  const why = (id: string) => soc === null ? undefined
    : explainHub(id, soc.rows, { source: factsOf(api).source, lang });
  return (
    <div className={l["page"]}>
      <PageHead title={say("t.social")} lede={say("sh.lede")}
        actions={any ? <ReportButtons api={api} data="social"
          doc={() => socialHubDoc(hub, factsOf(api))} /> : undefined} />
      <SourceLine api={api} data={any ? soc : null} from={hub.from}
        to={hub.to} />
      {any && <Dashboard api={api} hub={hub} figs={hub.total}
        readings={readingEntries(hub, lang)} />}
      {!canAct && <p className={l["note"]}>{say("sh.readonly")}</p>}
      <ul className={c["cards"]} aria-label={say("sh.cards")}>
        {CARD_PLATFORMS.map((p) => {
          const st = statusOf(p, on, hub);
          const ph = platformOf(hub, p);
          const name = say(`p.${p}` as WordKey);
          const act = primaryOf(st, p);
          return (
            <Card as="li" key={p} className={c["card"]}>
              <SectionHeader level={2} title={name} action={
                <StatusChip tone={STATUS_TONE[st]}>
                  {say(`sh.status.${st}` as WordKey)}
                  {st === "connected" && soc?.origin === "demo"
                    ? ` · ${say("sh.demoConn")}` : ""}</StatusChip>} />
              {st !== "off" && ph !== null && (
                <>
                  <div className={c["figs"]}>
                    <Kpi label={say("f.followers")}
                      why={why(`followers:${p}`)}
                      value={ph.followers === null ? say("sh.none")
                        : `${num(ph.followers)}${ph.followerGrowth === null
                          ? "" : ` (${signedPct(ph.followerGrowth, lang)})`
                        }`} />
                    <Kpi label={say("f.engagements")}
                      why={why(`engagements:${p}`)}
                      value={num(ph.engagements)} />
                    <Kpi label={say("f.rate")} why={why(`rate:${p}`)}
                      value={pct(ph.rate, lang)} />
                  </div>
                  <p className={c["reading"]}>
                    <Cell why={why(`reading:platform:${p}`)}>
                      {platformReading(ph, hub, lang)}</Cell></p>
                </>)}
              {canAct && (
                <div className={l["acts"]}>
                  <a className={`${b.btn} ${b.primary}`} href={act.href}
                    aria-label={say(act.key === "sh.open" ? "sh.openAria"
                      : "sh.connectAria", { platform: name })}>
                    {say(act.key)}</a>
                  {st === "connected" && (
                    <DisconnectButton api={api} platform={p} />)}
                </div>)}
            </Card>);
        })}
      </ul>
      <p className={c["quiet"]}>
        <a className={c["link"]} href={hrefOf("insights", "import")}>
          {say("sh.addFile")}</a>
        <a className={c["link"]}
          href={hrefOf("insights", "social", "detail")}>
          {say("sh.fullReport")}</a>
      </p>
      <PageFoot />
    </div>
  );
}
