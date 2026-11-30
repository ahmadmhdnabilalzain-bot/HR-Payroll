import { count, text, type Explanation } from "../components/explain";
import type { MktLink } from "./model";
import type { Mkt } from "./useMarketing";

/** The UTM parameters a link carries, in order, empty ones left out. */
export const paramsOf = (l: MktLink): [string, string][] =>
  ([["utm_source", l.source], ["utm_medium", l.medium],
    ["utm_campaign", l.campaign], ["utm_term", l.term],
    ["utm_content", l.content]] as [string, string][])
    .filter(([, v]) => v !== "");

/** Copy to the clipboard when it is there; otherwise select the text
 * in `el` so the person can copy it. Never throws. True when copied. */
export async function copyText(value: string,
  el: HTMLElement | null): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" &&
      navigator.clipboard?.writeText !== undefined) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through to selecting the text */
  }
  try {
    if (el !== null) {
      const r = document.createRange();
      r.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
  } catch {
    /* nothing more to try */
  }
  return false;
}

/** How a link's address is built: the base, then each parameter. */
export function addressExplain(m: Mkt, l: MktLink): Explanation {
  const { say } = m;
  const params = paramsOf(l);
  return {
    id: `lnk:addr:${l.id}`, title: say("lnk.ex.title"), subject: l.label,
    summary: say("lnk.ex.summary"),
    result: { label: say("lnk.ex.result"), value: text(l.url) },
    inputs: [{ label: say("lnk.ex.base"), value: text(l.base),
      from: say("lnk.ex.from") }],
    rules: [{ text: say("lnk.ex.rule"), status: "convention",
      statusLabel: null, citation: say("lnk.ex.cite") }],
    steps: [{ text: say("lnk.ex.stepBase"), value: text(l.base) },
      ...params.map(([k, v]) => ({ text: say("lnk.ex.stepParam",
        { key: k, value: v }), value: text(`${k}=${v}`) })),
      { text: say("lnk.ex.stepJoin"), value: text(l.url) }],
    notComputed: [say("lnk.ex.left")], scope: say("lnk.ex.scope"),
  };
}

/** Why a link's click figure is what it is (simulated clicks). */
export function clicksExplain(m: Mkt, l: MktLink): Explanation {
  const { say } = m;
  const words = String(l.clicks);
  return {
    id: `lnk:clicks:${l.id}`, title: say("lnk.ex.clicks"),
    subject: l.label, summary: say("lnk.ex.clicksSummary"),
    result: { label: say("lnk.ex.clicks"), value: count(l.clicks, words) },
    inputs: [{ label: say("lnk.ex.clicksStep", { name: l.label }),
      value: count(l.clicks, words), from: say("lnk.ex.clicksFrom") }],
    rules: [{ text: say("lnk.demo"), status: "convention",
      statusLabel: null, citation: say("lnk.ex.cite") }],
    steps: [{ text: say("lnk.ex.clicksStep", { name: l.label }),
      value: count(l.clicks, words) }],
    notComputed: [say("lnk.ex.clicksLeft")], scope: say("lnk.ex.scope"),
  };
}
