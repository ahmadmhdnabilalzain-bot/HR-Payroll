import type { ViewProps } from "../views";
import { itemOf } from "./link";

/** The shared item page; the full layout lands in the next commits. */
export function ItemPage({ rest }: ViewProps) {
  const item = itemOf(rest);
  return (
    <section aria-labelledby="item-title">
      <h1 id="item-title">{item === null ? "Not found" : item.id}</h1>
    </section>
  );
}
