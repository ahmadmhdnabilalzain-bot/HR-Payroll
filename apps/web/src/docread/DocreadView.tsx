import { Outside } from "../time/Outside";
import type { ViewProps } from "../views";
import { List } from "./List";
import { Review } from "./Review";

/**
 * `#/docread`: documents read. `#/docread/r/<id>` is one reading's
 * review screen; `#/docread/bundle/<id>` lists the files of one zip.
 * Every page checks who is looking: a reading is opened by its maker and
 * by those who may sign its target off (identity papers: HR only).
 */
export function DocreadView(p: ViewProps) {
  const [page, id] = p.rest;
  switch (page) {
    case undefined: return <List />;
    case "r": return <Review key={id} id={id ?? ""} />;
    case "bundle": return <List key={id} bundle={id ?? ""} />;
    default: return <Outside />;
  }
}
