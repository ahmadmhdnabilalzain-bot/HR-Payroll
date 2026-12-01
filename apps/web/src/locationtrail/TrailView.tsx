import { useEffect } from "react";
import { navigate } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { Consent } from "./Consent";
import { Mine } from "./Mine";
import { mayOpenPage, type TrailPage } from "./model";
import { People, Person } from "./People";
import { Setup } from "./Setup";
import { useTrail } from "./useTrail";

const PAGES: readonly TrailPage[] = ["setup", "consent", "me", "people",
  "person"];
const isPage = (p: string): p is TrailPage =>
  (PAGES as readonly string[]).includes(p);

/**
 * `#/trail/<page>`:
 *
 *   #/trail/setup         company switch, retention, privacy note
 *   #/trail/consent       the person's own agreement and indicator
 *   #/trail/me            the person's own day trail
 *   #/trail/people        HR and the General manager only
 *   #/trail/person/<id>   one person's trail (HR and the GM only)
 *
 * Every page checks the role itself (model.ts `mayOpenPage`, from the
 * area roles); the IT manager and read-only seats open none of them.
 */
export function TrailView(p: ViewProps) {
  const { state, data } = useTrail();
  const [page, id] = p.rest;
  const role = state.role;
  const start: TrailPage = mayOpenPage(role, "people", state.readOnly)
    ? "people" : "me";
  const any = mayOpenPage(role, start, state.readOnly);
  useEffect(() => {
    if (page === undefined && any) navigate("trail", start);
  }, [page, any, start]);
  if (page === undefined) return any ? null : <Outside />;
  if (!isPage(page)) return <Outside missing />;
  if (!mayOpenPage(role, page, state.readOnly)) return <Outside />;
  switch (page) {
    case "setup": return <Setup />;
    case "consent": return <Consent />;
    case "me": return <Mine />;
    case "people": return <People />;
    case "person":
      return id !== undefined && data.employees().some((e) => e.id === id)
        ? <Person id={id} /> : <Outside missing />;
  }
}
