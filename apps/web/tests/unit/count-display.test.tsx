import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider } from "../../src/demo/state";
import { DevicesView } from "../../src/devices/DevicesView";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { InsightsView } from "../../src/insights/InsightsView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 120_000 });

/**
 * Audience counts (visits, followers, reach) read compactly and badge
 * numbers carry no leading zeros, so no figure on these pages looks like
 * an amount: no thousands separator and no run of four digits. Money
 * there (spend) stays behind <Money/>, so it masks with Hide amounts.
 */
const PAGES: [string, string[], "insights" | "devices"][] = [
  ["social", ["social"], "insights"],
  ["website", ["website"], "insights"],
  ["analysis/content", ["analysis", "content"], "insights"],
  ["analysis/acquisition", ["analysis", "acquisition"], "insights"],
  ["analysis/funnel", ["analysis", "funnel"], "insights"],
  ["analysis/compare", ["analysis", "compare"], "insights"],
  ["devices/match", ["match"], "devices"],
];
const SEPARATED = /\d[,٬]\d{3}\b/;
const FOUR = /(?<![\d:.-])\d{4}(?![\d-])/g;
const YEAR = /^(?:19|20)\d\d$/;

const show = (rest: string[], kind: "insights" | "devices", hide: boolean) =>
  act(async () => { render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role="hr" hide={hide}>
            {kind === "insights" ? <InsightsView rest={rest} />
              : <DevicesView rest={rest} />}
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });

/** The page's text nodes, one space apart (textContent runs them
 * together, which would join two separate numbers). */
function pageText(): string {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  for (let n = w.nextNode(); n !== null; n = w.nextNode()) {
    out.push(n.textContent ?? "");
  }
  return out.join(" ");
}

afterEach(cleanup);

describe("counts on the insights and device pages", () => {
  for (const [name, rest, kind] of PAGES) {
    it(`${name}: no separated number, no four-digit run, and no `
      + "figure that reads as an amount while hidden", async () => {
      await show(rest, kind, true);
      await waitFor(() => expect(document.body.textContent?.length)
        .toBeGreaterThan(200), { timeout: 60_000 });
      const text = pageText();
      const at = text.search(SEPARATED);
      expect(at < 0 ? "" : text.slice(Math.max(0, at - 80), at + 40)).toBe("");
      expect((text.match(FOUR) ?? []).filter((m) => !YEAR.test(m)))
        .toEqual([]);
      expect(findMoney(text)).toEqual([]);
    });
  }
});
