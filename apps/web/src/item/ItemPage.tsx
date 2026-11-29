import { parseItem } from "./href";

/** The item page. The first version names the item; the page proper
 * (summary, why, how to fix, owner, next steps, history) follows. */
export function ItemPage({ rest }: { rest: string[] }) {
  const item = parseItem(rest);
  return (
    <section aria-labelledby="item-h">
      <h1 id="item-h">{item === null ? "Item not found" : item.type}</h1>
    </section>
  );
}
