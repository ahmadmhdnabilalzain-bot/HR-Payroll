import { PRODUCT_NAME } from "../../brand";

/**
 * Chat action cards (PLT-012). Pure: a pending decision goes in, a
 * Microsoft Teams Adaptive Card and a Slack Block Kit message come
 * out, in English or Arabic. No clock, no network, no amounts.
 *
 * A button is a link (Action.OpenUrl, a Slack button with a url) to the
 * decision's page in the app with `?act=sign-off` or `?act=decline`.
 * It never posts a decision: the person opens the app, signs in and
 * confirms there. The footer of every card says so.
 */
export type Lang = "en" | "ar";
export type Tool = "teams" | "slack";
export type CardKind = "leave" | "expense" | "pay-run" | "hiring" |
  "document";
export type Act = "sign-off" | "decline";

export const KINDS: readonly CardKind[] = ["leave", "expense", "pay-run",
  "hiring", "document"];
export const TOOLS: readonly Tool[] = ["teams", "slack"];

export interface Loc { en: string; ar: string }

export interface PendingDecision {
  id: string;
  kind: CardKind;
  requester: Loc;
  title: Loc;
  /** ISO day. */
  due: string;
  /** The decision's page, a hash path such as `#/item/decision/ap-1`. */
  path: string;
}

/** The app address a card links to: a placeholder, never a real host. */
export const APP_ORIGIN = "https://app.invalid";

export const KIND_LABEL: Record<CardKind, Loc> = {
  leave: { en: "Leave", ar: "إجازة" },
  expense: { en: "Expense", ar: "مصروف" },
  "pay-run": { en: "Pay run", ar: "مسيّر الرواتب" },
  hiring: { en: "Hiring", ar: "توظيف" },
  document: { en: "Document", ar: "مستند" },
};

const WORDS = {
  waiting: { en: "Decision waiting", ar: "قرار بانتظارك" },
  requester: { en: "Requested by", ar: "مقدم الطلب" },
  what: { en: "Decision", ar: "الطلب" },
  due: { en: "Due", ar: "الموعد" },
  signOff: { en: "Sign off", ar: "توقيع" },
  decline: { en: "Decline", ar: "رفض" },
  footer: {
    en: `A click here never signs off. The button opens ${PRODUCT_NAME.en}; ` +
      "you sign in and confirm there. Demo webhook: nothing is posted to a " +
      "real workspace.",
    ar: `النقر هنا لا يوقّع أبدًا. يفتح الزر ${PRODUCT_NAME.ar}؛ تسجّل ` +
      "الدخول وتؤكد هناك. ويب هوك تجريبي: لا يُنشر شيء في مساحة عمل حقيقية.",
  },
  testTitle: { en: "Test card", ar: "بطاقة تجريبية" },
  testBody: { en: "Test card: no decision is attached.",
    ar: "بطاقة تجريبية: لا يوجد قرار مرفق." },
} as const;

export const wordOf = (k: keyof typeof WORDS, l: Lang): string =>
  WORDS[k][l];

/** Strip anything that reads as an amount: money never goes in a chat. */
export function scrub(text: string): string {
  return text
    .replace(/(?:AED|Dhs?\.?|د\.إ|درهم)\s*[\d.,٠-٩]+/gi, "")
    .replace(/[\d.,٠-٩]+\s*(?:AED|Dhs?\b|د\.إ|درهم)/gi, "")
    .replace(/\d{1,3}(?:,\d{3})+(?:\.\d+)?/g, "")
    .replace(/\d+\.\d{2}\b/g, "")
    .replace(/\s{2,}/g, " ").trim();
}

/** The link a button carries (relative to the app origin). */
export function actLink(d: Pick<PendingDecision, "path">, act: Act,
  origin: string = APP_ORIGIN): string {
  const hash = d.path.startsWith("#") ? d.path : `#/${d.path}`;
  return `${origin}/?act=${act}${hash}`;
}

export interface Facts { label: string; value: string }

/** The words of a card in one language. */
export interface CardText {
  header: string;
  facts: Facts[];
  signOff: string;
  decline: string;
  footer: string;
  fallback: string;
}

export function cardText(d: PendingDecision | null, l: Lang): CardText {
  if (d === null) {
    return { header: wordOf("testTitle", l),
      facts: [{ label: wordOf("what", l), value: wordOf("testBody", l) }],
      signOff: wordOf("signOff", l), decline: wordOf("decline", l),
      footer: wordOf("footer", l), fallback: wordOf("testTitle", l) };
  }
  const kind = KIND_LABEL[d.kind][l];
  return {
    header: `${wordOf("waiting", l)}: ${kind}`,
    facts: [
      { label: wordOf("requester", l), value: scrub(d.requester[l]) },
      { label: wordOf("what", l), value: scrub(d.title[l]) },
      { label: wordOf("due", l), value: d.due },
    ],
    signOff: wordOf("signOff", l), decline: wordOf("decline", l),
    footer: wordOf("footer", l),
    fallback: `${wordOf("waiting", l)}: ${kind}, ${scrub(d.title[l])}`,
  };
}

/** A decision-less test card links to the Home page. */
const TEST_DECISION: Pick<PendingDecision, "path"> = { path: "#/" };

export interface AdaptiveCard {
  type: "AdaptiveCard";
  $schema: string;
  version: "1.4";
  lang: Lang;
  body: object[];
  actions: { type: "Action.OpenUrl"; title: string; url: string }[];
}

export function teamsCard(d: PendingDecision | null, l: Lang,
  origin: string = APP_ORIGIN): AdaptiveCard {
  const x = cardText(d, l);
  const to = d ?? TEST_DECISION;
  return {
    type: "AdaptiveCard",
    $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
    version: "1.4",
    lang: l,
    body: [
      { type: "TextBlock", text: x.header, weight: "Bolder", size: "Medium",
        wrap: true },
      { type: "FactSet",
        facts: x.facts.map((f) => ({ title: f.label, value: f.value })) },
      { type: "TextBlock", text: x.footer, isSubtle: true, wrap: true,
        size: "Small" },
    ],
    actions: [
      { type: "Action.OpenUrl", title: x.signOff,
        url: actLink(to, "sign-off", origin) },
      { type: "Action.OpenUrl", title: x.decline,
        url: actLink(to, "decline", origin) },
    ],
  };
}

export interface SlackMessage {
  text: string;
  blocks: object[];
}

export function slackMessage(d: PendingDecision | null, l: Lang,
  origin: string = APP_ORIGIN): SlackMessage {
  const x = cardText(d, l);
  const to = d ?? TEST_DECISION;
  const button = (title: string, act: Act) => ({ type: "button",
    action_id: `open_${act.replace("-", "_")}`,
    text: { type: "plain_text", text: title },
    url: actLink(to, act, origin) });
  return {
    text: x.fallback,
    blocks: [
      { type: "header", text: { type: "plain_text", text: x.header } },
      { type: "section", fields: x.facts.map((f) => ({ type: "mrkdwn",
        text: `*${f.label}*\n${f.value}` })) },
      { type: "actions",
        elements: [button(x.signOff, "sign-off"), button(x.decline,
          "decline")] },
      { type: "context",
        elements: [{ type: "mrkdwn", text: x.footer }] },
    ],
  };
}

export function buildCard(tool: Tool, d: PendingDecision | null, l: Lang,
  origin: string = APP_ORIGIN): AdaptiveCard | SlackMessage {
  return tool === "teams" ? teamsCard(d, l, origin)
    : slackMessage(d, l, origin);
}

/** Size of the card as posted, in bytes. */
export const cardBytes = (c: object): number =>
  new TextEncoder().encode(JSON.stringify(c)).length;

/** Slack allows 50 blocks; a Teams card is about 28 KB at most. */
export const LIMITS = { slackBlocks: 50, teamsBytes: 28 * 1024 } as const;

/** The ISO day `n` days after another (pure). */
export function addDaysIso(iso: string, n: number): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10))) + n * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}
