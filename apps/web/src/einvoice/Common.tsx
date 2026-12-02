import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { Card, type KitTone } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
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

/** A notice: one line of words on a tinted card. `alert` makes it the
 * alert a screen reader announces. */
export function Notice(p: { children: ReactNode; tone?: KitTone | undefined;
  alert?: boolean | undefined }) {
  return (
    <Card variant="tinted" tone={p.tone ?? "attention"} pad="sm"
      informational>
      <p className={x.alert}
        role={p.alert === true ? "alert" : undefined}>{p.children}</p>
    </Card>
  );
}

/** A page of the module: head, the tabs, the plain statement. */
export function Frame(p: { api: EinvApi; at: string; title: string;
  lede: string; children: ReactNode }) {
  const { say } = p.api;
  return (
    <div className={t.page}>
      <PageHead title={p.title} lede={p.lede} />
      <Tabs at={p.at} say={say} />
      <Card variant="tinted" tone="info" pad="md" informational>
        <p className={x.honest} data-einv="honest">{say("honest")}</p>
      </Card>
      {p.children}
      <PageFoot />
    </div>
  );
}

export { fixText } from "./fix";
