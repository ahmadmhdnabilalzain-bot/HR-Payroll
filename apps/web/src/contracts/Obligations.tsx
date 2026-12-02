import { hrefOf } from "../demo/route";
import { Page, Rules, Tabs } from "./Bits";
import { Card } from "../ui/kit";
import { Empty } from "../ui/templates";
import { countExplain } from "./explain";
import { ObRow } from "./ObPanel";
import type { Contracts } from "./useContracts";
import type { WordKey } from "./words";
import { obligationsOf, obStatus } from "./world";
import s from "./contracts.module.css";

const FILTERS = ["all", "open", "overdue", "done"] as const;
type F = (typeof FILTERS)[number];
const isF = (t: string | undefined): t is F =>
  (FILTERS as readonly string[]).includes(t ?? "");

/** `#/contracts/obligations[/<filter>]`: every obligation and milestone
 * on the contracts the seat may read, overdue worked out from today. */
export function ObligationsPage(p: { c: Contracts; filter?: string }) {
  const { c } = p;
  const { say } = c;
  const f: F = isF(p.filter) ? p.filter : "all";
  const all = obligationsOf(c.st, c.list);
  const rows = all.filter((o) => f === "all" ||
    obStatus(o, c.today) === f).sort((a, b) =>
    a.dueOn.localeCompare(b.dueOn));
  return (
    <Page title={say("obs.title")}>
      <Tabs at="obligations" c={c} />
      <p className={s.muted}>{say("obs.intro")}</p>
      <Rules say={say} ex={countExplain({ say, id: "contracts-obligations",
        title: say("obs.title"), subject: say(`obf.${f}` as WordKey),
        summary: say("obs.summary"), items: rows.map((o) =>
          `${o.title} (${c.day(o.dueOn)})`),
        rules: ["x.r.overdue", "x.r.see"], inputs: [{ label:
          say("x.today"), value: c.day(c.today) }] })} />
      <ul className={s.tabs} aria-label={say("obs.filters")}>
        {FILTERS.map((x) => (
          <li key={x}>
            <a href={hrefOf("contracts", "obligations", ...(x === "all"
              ? [] : [x]))} aria-current={x === f ? "page" : undefined}>
              {say(`obf.${x}` as WordKey)}</a>
          </li>))}
      </ul>
      <p className={s.muted} role="status">{say("obs.count",
        { n: c.num(rows.length) })}</p>
      {rows.length === 0 && <Empty compact title={say("obs.none")} />}
      <Card pad="none">
        <ul className={s.list}>
          {rows.map((o) => <ObRow key={o.id} c={c} o={o}
            withContract />)}
        </ul>
      </Card>
    </Page>
  );
}
