import { say as sayIn, type Say, type WordKey } from "./words";

/**
 * The names the demo setup stores in English only (seeded alert rules,
 * saved views, the demo account, connection and owner). The stored events
 * keep the English text, so reducers and tests do not move; what a
 * person reads goes through these helpers, which turn a seeded name into
 * the reader's language. A name someone typed is shown as typed.
 */
export const SEED_NAMES: Record<string, WordKey> = {
  "Website visits fall by 20 percent on the week": "sd.rule.1",
  "Social engagement rate below 1 percent": "sd.rule.2",
  "Applications fall by 25 percent on the week": "sd.rule.3",
  "Website, last four weeks": "sd.view.1",
  "Where visitors come from": "sd.view.2",
  "Social, last four weeks against the four before": "sd.view.3",
  "Demo account": "cn.account.demo",
  "Demo connection": "cn.demo.h",
  "Demo setup": "i.seedBy",
  "demo-company-account": "sd.owner",
  "We are hiring in Dubai": "sd.post.1",
  "Our Emiratisation journey": "sd.post.2",
  "Life at the company": "sd.post.3",
  "Meet the finance team": "sd.post.4",
  "Office day in pictures": "sd.post.5",
  "Ramadan working hours": "sd.post.6",
  "Welcome our new colleagues": "sd.post.7",
  "Join our team": "sd.post.8",
  "A note on our new careers page": "sd.post.9",
  "A day in the office": "sd.post.10",
  "Behind the scenes": "sd.post.11",
};

/** The numbered sample posts the demo source writes. */
const NUMBERED: readonly [RegExp, WordKey][] = [
  [/^Weekly update (\d+)$/, "sd.post.week"],
  [/^Office tour part (\d+)$/, "sd.post.tour"]];

/** A seeded name in the reader's language; any other text as typed. */
export function seedNameOf(name: string, say: Say): string {
  const key = Object.hasOwn(SEED_NAMES, name) ? SEED_NAMES[name] : undefined;
  return key === undefined ? name : say(key);
}

/** The same, from a language code (for PDFs and inbox rows). */
export const seedNameIn = (name: string, lang: "en" | "ar"): string =>
  seedNameOf(name, (k, v) => sayIn(lang, k, v));

/** A sample post title in the reader's language. */
export function postNameOf(post: string, say: Say): string {
  for (const [re, key] of NUMBERED) {
    const m = re.exec(post);
    if (m !== null) return say(key, { n: m[1] ?? "" });
  }
  return seedNameOf(post, say);
}
export const postNameIn = (post: string, lang: "en" | "ar"): string =>
  postNameOf(post, (k, v) => sayIn(lang, k, v));

export const ruleNameOf = seedNameOf;
export const viewNameOf = seedNameOf;
