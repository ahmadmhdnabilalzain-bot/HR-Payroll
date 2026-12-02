import { Explainable } from "../components/explain";
import type { Explanation } from "../components/explain";
import { PRODUCT_NAME } from "../brand";
import { hrefOf, navigate } from "../demo/route";
import type { Lang } from "../i18n/types";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { connectedOf, type DataKind } from "./model";
import { providerFor, type InsightsProvider } from "./providers";
import { useInsights } from "./useInsights";
import { say as sayIn, type WordKey } from "./words";
import c from "./connect.module.css";
import l from "../ledger/ledger.module.css";

/** The explain drawer's working for what Connect does. Pure. */
export function explainConnect(lang: Lang, kind: DataKind,
  platform: string): Explanation {
  const name = kind === "website" ? sayIn(lang, "cn.site")
    : sayIn(lang, `p.${platform}` as WordKey);
  const t = (k: WordKey, v?: Record<string, string>): string =>
    sayIn(lang, k, v);
  return { id: `connect:${kind}:${platform}`,
    title: t("cn.x.title"), subject: name,
    summary: t("cn.x.summary", { platform: name }),
    result: { label: t("cn.x.title"),
      value: { kind: "text", text: t("cn.x.result") } },
    inputs: [{ label: t("cn.account"), value: { kind: "text",
      text: t("cn.account.demo") }, from: t("cn.x.from") }],
    rules: [{ text: t("cn.x.rule"), status: "convention",
      statusLabel: null, citation: t("x.cite",
        { product: PRODUCT_NAME[lang] }) }],
    steps: [{ text: t("cn.x.step1") }, { text: t("cn.x.step2") },
      { text: t("cn.x.step3") }],
    notComputed: [t("cn.x.not")], scope: t("x.scope") };
}

/** The route to the dashboard of a connection. */
export const dashboardOf = (kind: DataKind, platform: string): string =>
  kind === "website" ? hrefOf("insights", "website")
    : hrefOf("insights", "social", platform);

/** `#/insights/social/connect/<platform>` and
 * `#/insights/website/connect`: a short consent-style screen. The
 * connection is a labelled Demo connection; no platform is called. */
export function ConnectPage(p: { kind: "social" | "website";
  platform: string }) {
  const api = useInsights();
  const { say, lang } = api;
  const toast = useToast();
  const module = say(p.kind === "website" ? "t.website" : "t.social");
  const home = hrefOf("insights", p.kind);
  const prov: InsightsProvider | null = providerFor(p.kind, p.platform);
  if (prov === null) {
    return (
      <div className={l["page"]}>
        <PageHead title={say("cn.unknown")} lede={say("cn.lede")} />
        <p className={l["note"]}>
          <a className={c["go"]} href={home}>
            {say("cn.back", { module })}</a></p>
        <PageFoot />
      </div>);
  }
  const name = p.kind === "website" ? say("cn.site")
    : say(`p.${p.platform}` as WordKey);
  const mine = connectedOf(api.log, p.kind).includes(prov.platform);
  const dash = dashboardOf(p.kind, p.platform);
  const connect = (): void => {
    const why = api.add({ kind: "connect", data: p.kind,
      platform: prov.platform, account: prov.describe().account });
    if (why !== null) {
      toast.show(say(`why.${why}` as WordKey));
      return;
    }
    toast.show(say("cn.done", { platform: name }));
    if (p.kind === "website") navigate("insights", "website");
    else navigate("insights", "social", p.platform);
  };
  const list = (keys: WordKey[], h: WordKey) => (
    <>
      <SectionHeader level={2} title={say(h)} />
      <ul className={c["list"]}>
        {keys.map((k) => <li key={k}>{say(k)}</li>)}</ul>
    </>);
  return (
    <div className={l["page"]}>
      <PageHead title={p.kind === "website" ? say("cn.titleSite")
        : say("cn.title", { platform: name })} lede={say("cn.lede")} />
      <Card variant="tinted" tone="info" informational>
        <p className={c["demo"]} role="note">
          <strong>{say("cn.demo.h")}.</strong> {say("cn.demo.text")}</p>
      </Card>
      <Card as="section" ariaLabel={say("cn.reads.h")}>
        {list(prov.reads, "cn.reads.h")}</Card>
      <Card as="section" ariaLabel={say("cn.never.h")}>
        {list(prov.neverReads, "cn.never.h")}</Card>
      <Card as="section" ariaLabel={say("cn.account")}>
        <SectionHeader level={2} title={say("cn.account")} />
        <p className={c["account"]}>{say("cn.account.demo")}</p>
        {!api.can("import") && (
          <p className={l["note"]}>{say("cn.noSeat")}</p>)}
        {mine && (
          <p className={l["note"]} role="status">
            {say("cn.already", { platform: name })}{" "}
            <a className={c["go"]} href={dash}>{say("cn.openDash")}</a></p>)}
        <div className={l["acts"]}>
          {api.can("import") && !mine && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={connect}>{say("cn.connect")}</button>)}
          <a className={`${b.btn} ${b.secondary}`} href={home}>
            {say("cn.cancel")}</a>
          <Explainable explanation={explainConnect(lang, p.kind,
            p.platform)} className={`${b.btn} ${b.quiet}`}>
            {say("cn.x.btn")}</Explainable>
        </div>
      </Card>
      <PageFoot />
    </div>
  );
}

