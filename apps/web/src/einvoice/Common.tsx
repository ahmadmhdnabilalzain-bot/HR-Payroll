import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { Page } from "../ledger/bits";
import { PageFoot, PageHead } from "../ui/templates";
import type { EinvApi } from "./useEinv";
import type { Say, WordKey } from "./words";
import x from "./einvoice.module.css";

const TABS: [WordKey, string[]][] = [["tab.readiness", []],
  ["tab.checks", ["checks"]], ["tab.export", ["export"]]];

/** The three pages of the module, one row; the current one is marked. */
export function Tabs(p: { at: string; say: Say }) {
  return (
    <nav aria-label={p.say("tab.label")}>
      <ul className={x.tabs}>
        {TABS.map(([k, rest]) => (
          <li key={k}>
            <a href={hrefOf("einvoice", ...rest)}
              aria-current={(rest[0] ?? "") === p.at ? "page" : undefined}>
              {p.say(k)}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** A page of the module: head, the tabs, the plain statement. */
export function Frame(p: { api: EinvApi; at: string; title: string;
  lede: string; children: ReactNode }) {
  const { say } = p.api;
  return (
    <Page>
      <PageHead title={p.title} lede={p.lede} />
      <Tabs at={p.at} say={say} />
      <p className={x.honest} data-einv="honest">{say("honest")}</p>
      {p.children}
      <PageFoot />
    </Page>
  );
}

export { fixText } from "./fix";
