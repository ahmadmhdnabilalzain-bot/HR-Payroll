import type { DataKind, Platform } from "./model";
import type { WordKey } from "./words";

/**
 * Insights providers: how an account is connected. Pure; no network,
 * no clock, no module state.
 *
 * THE PLAIN TRUTH (said on the connect screen too): no live platform
 * call exists in this product today. The connect step is a labelled
 * Demo connection that attaches sample data (see demoData.ts). Nothing
 * is sent to or fetched from any platform, and no partnership with any
 * platform is claimed. A connection only ever asks for page insights:
 * followers, posts and their reach and engagement counts, post times
 * (website: visit totals, sources, pages, sign-up counts).
 *
 * HOW A REAL OAUTH PROVIDER IS ADDED LATER (also in
 * docs/specs/insights-providers.md):
 *  1. Implement `InsightsProvider` with mode "oauth" for the platform.
 *  2. Add it to PROVIDERS below (it replaces that platform's demo entry;
 *     `providerFor` returns the first match).
 *  3. The consent screen reads its `reads` and `neverReads` lists, so
 *     the words it shows are the scopes it asks for, no more.
 *  4. Tokens would live on a server and never in the browser store; the
 *     log keeps only the account name and the fact of the connection.
 *  5. The screens, the log and the dashboards do not change.
 * OAuth providers are declared by this interface but none is
 * implemented here.
 */
export interface InsightsProvider {
  id: string;
  platform: Platform | "website";
  kind: DataKind;
  mode: "demo" | "oauth";
  label: string;
  /** Plain-words lists for the consent screen. */
  reads: WordKey[];
  neverReads: WordKey[];
  /** Demo: the labelled sample account name. */
  describe(): { account: string; demo: boolean };
}

export const DEMO_ACCOUNT = "Demo account";

const SOCIAL_READS: WordKey[] = ["cn.read.followers", "cn.read.posts",
  "cn.read.counts", "cn.read.times"];
const SOCIAL_NEVER: WordKey[] = ["cn.never.messages", "cn.never.private",
  "cn.never.names", "cn.never.person"];
const SITE_READS: WordKey[] = ["cn.read.visits", "cn.read.sources",
  "cn.read.pages", "cn.read.signups"];
const SITE_NEVER: WordKey[] = ["cn.never.person", "cn.never.visitors",
  "cn.never.tracking"];

const demo = (platform: Platform | "website", kind: DataKind,
  label: string): InsightsProvider => ({
  id: `demo-${platform}`, platform, kind, mode: "demo", label,
  reads: kind === "social" ? SOCIAL_READS : SITE_READS,
  neverReads: kind === "social" ? SOCIAL_NEVER : SITE_NEVER,
  describe: () => ({ account: DEMO_ACCOUNT, demo: true }) });

/** One demo provider per platform, and one for the website. */
export const PROVIDERS: readonly InsightsProvider[] = [
  demo("instagram", "social", "Instagram"),
  demo("facebook", "social", "Facebook"),
  demo("x", "social", "X"),
  demo("tiktok", "social", "TikTok"),
  demo("snapchat", "social", "Snapchat"),
  demo("youtube", "social", "YouTube"),
  demo("linkedin", "social", "LinkedIn"),
  demo("website", "website", "Website"),
];

/** The provider for a platform id, or null when we do not know it. */
export function providerFor(kind: DataKind, platform: string)
  : InsightsProvider | null {
  return PROVIDERS.find((p) => p.kind === kind &&
    p.platform === platform) ?? null;
}
