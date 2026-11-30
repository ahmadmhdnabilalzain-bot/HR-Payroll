import type { ViewProps } from "../views";
import { ResignForm } from "./Form";
import { ResignList } from "./List";
import { ResignRecord } from "./RecordPage";

/**
 * `#/resign`: resignations.
 *
 *   #/resign        the list the viewer may see (and "Resign")
 *   #/resign/new    the form: notice, letter, send
 *   #/resign/<id>   one resignation: letter, who signs, decision
 *   #/resign/<id>/settlement  the same, on the settlement figure
 */
export function ResignView(p: ViewProps) {
  const [page] = p.rest;
  if (page === undefined) return <ResignList />;
  if (page === "new") return <ResignForm />;
  return <ResignRecord key={page} id={page} tab={p.rest[1] ?? ""} />;
}
